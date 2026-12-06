// SELLA API client.
//
// Every ML-backed feature calls the FastAPI boundary first. When the backend
// (or a given model) is not yet connected it returns `model_not_connected`, and
// we fall back to a transparent on-device heuristic so the UI stays usable. The
// `source` field ("model" | "heuristic") lets the UI show exactly which result
// the shopper is seeing — so the day the backend serves a real prediction, it
// lights up here with no further UI work.

import {
  PRODUCTS,
  getAllProducts,
  getCustomProducts,
  getProduct,
  type Product,
  type Size,
} from '../data/products';
import { classify, sellThrough } from '../data/rules';

// Resolution order: runtime localStorage override → Vite env → default :8000.
// The localStorage override lets you repoint the API without restarting Vite.
function resolveApiBase(): string {
  let override: string | null = null;
  try {
    override = typeof window !== 'undefined' ? window.localStorage.getItem('sella.apiBase') : null;
  } catch {
    override = null;
  }
  const base =
    override || (import.meta.env.VITE_API_BASE as string | undefined) || 'http://localhost:8000';
  return base.replace(/\/$/, '');
}

const API_BASE = resolveApiBase();

export type Source = 'model' | 'heuristic';

async function postJson<T>(path: string, body: unknown, timeoutMs = 2500): Promise<T | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const data = (await res.json()) as { status?: string } & T;
    // The backend intentionally reports this until real artifacts are trained.
    if (data && (data as { status?: string }).status === 'model_not_connected') return null;
    return data as T;
  } catch {
    return null;
  }
}

/* ----------------------------------------------------------------------- */
/* Backend health                                                          */
/* ----------------------------------------------------------------------- */

export async function getHealth(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch(`${API_BASE}/health`, { signal: ctrl.signal });
    clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}

/* ----------------------------------------------------------------------- */
/* 1 · Size & fit  (Logistic Regression / SVM / Decision Tree)             */
/* ----------------------------------------------------------------------- */

export interface Measurements {
  chest: number;
  waist: number;
  hips: number;
}

export type FitStatus = 'tight' | 'perfect' | 'loose';

export interface FitLine {
  label: 'Chest' | 'Waist' | 'Hips';
  recommended: [number, number];
  yours: number;
  status: FitStatus;
}

export interface SizeRecommendation {
  source: Source;
  recommendedSize: Size;
  alternativeSize: Size | null;
  confidence: number; // 0..1
  lines: FitLine[];
}

function statusFor(value: number, range: [number, number]): FitStatus {
  if (value < range[0]) return 'tight';
  if (value > range[1]) return 'loose';
  return 'perfect';
}

function heuristicSize(product: Product, m: Measurements): SizeRecommendation {
  const chart = product.sizeChart;
  // Score each size by how centred the three measurements sit inside its range.
  const scored = chart.map((row) => {
    const parts: Array<[number, [number, number]]> = [
      [m.chest, row.chest],
      [m.waist, row.waist],
      [m.hips, row.hips],
    ];
    let penalty = 0;
    for (const [v, [lo, hi]] of parts) {
      const mid = (lo + hi) / 2;
      const half = (hi - lo) / 2 || 1;
      penalty += Math.abs(v - mid) / half; // 0 = centre, 1 = edge, >1 = outside
    }
    return { row, penalty };
  });
  scored.sort((a, b) => a.penalty - b.penalty);
  const best = scored.find((s) => s.row.inStock) ?? scored[0];
  const alt = scored.find((s) => s.row.size !== best.row.size && s.row.inStock) ?? null;

  const lines: FitLine[] = [
    { label: 'Chest', recommended: best.row.chest, yours: m.chest, status: statusFor(m.chest, best.row.chest) },
    { label: 'Waist', recommended: best.row.waist, yours: m.waist, status: statusFor(m.waist, best.row.waist) },
    { label: 'Hips', recommended: best.row.hips, yours: m.hips, status: statusFor(m.hips, best.row.hips) },
  ];
  // Confidence: closer to range centres → higher. Map penalty (0..~3) to 0.55..0.96.
  const confidence = Math.max(0.55, Math.min(0.96, 1 - best.penalty / 6));

  return {
    source: 'heuristic',
    recommendedSize: best.row.size,
    alternativeSize: alt ? alt.row.size : null,
    confidence,
    lines,
  };
}

export async function recommendSize(
  productId: string,
  m: Measurements,
): Promise<SizeRecommendation> {
  const product = getProduct(productId);
  if (!product) throw new Error(`Unknown product ${productId}`);

  const remote = await postJson<SizeRecommendation>('/api/ai/size-recommendation', {
    product_id: productId,
    measurements: m,
  });
  if (remote && remote.recommendedSize) return { ...remote, source: 'model' };

  return heuristicSize(product, m);
}

/* 1b · Trained fit classifier (Logistic Regression on RentTheRunway) ------ */

export interface FitPrediction {
  fit: 'small' | 'fit' | 'large';
  probabilities: { small: number; fit: number; large: number };
  confidence: number;
  trained: boolean;
  method: string;
  model: string;
  model_metrics: {
    accuracy: number;
    balanced_accuracy: number;
    macro_f1: number;
    trained_on_rows: number;
    dataset: string;
  };
}

type MetricRow = { accuracy: number; balanced_accuracy: number; macro_f1: number };

export interface ModelComparison {
  dataset: string;
  test_rows: number;
  baseline: MetricRow;
  logistic_regression: MetricRow;
  svm?: MetricRow;
  knn?: MetricRow;
  decision_tree: MetricRow;
  random_forest?: MetricRow;
  gradient_boosting?: MetricRow;
  active_model?: string;
  winner_by: Record<string, string>;
}

export interface DemandModel {
  task: string;
  dataset: string;
  dataset_note?: string;
  weeks: number;
  metrics: { mae: number; rmse: number; r2: number; mae_pct: number };
  history: { year: number; week: number; actual: number; fitted: number }[];
  forecast: { week_ahead: number; predicted_units: number; lower: number; upper: number }[];
  resid_std: number;
}

/** Trained Linear Regression demand model (H&M), or null until it's trained. */
export async function getDemandModel(): Promise<DemandModel | null> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/demand-model`);
    if (!res.ok) return null;
    const data = (await res.json()) as DemandModel & { status?: string };
    return data && !data.status && Array.isArray(data.history) ? data : null;
  } catch {
    return null;
  }
}

export async function getModelComparison(): Promise<ModelComparison | null> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/model-comparison`);
    if (!res.ok) return null;
    const data = (await res.json()) as ModelComparison & { status?: string };
    return data && !data.status && data.decision_tree ? data : null;
  } catch {
    return null;
  }
}

export interface FitProfileInput {
  weight_lbs?: number;
  height_in?: number;
  age?: number;
  bust_band?: number;
  bust_cup?: string;
  body_type?: string;
  category?: string;
  size: number;
}

/** Returns a trained-model fit prediction, or null if the model isn't served. */
export async function predictFit(input: FitProfileInput): Promise<FitPrediction | null> {
  const remote = await postJson<FitPrediction & { status?: string }>('/api/ai/fit-predict', input);
  if (remote && (remote as { status?: string }).status === 'ok' && remote.trained) {
    return remote;
  }
  return null;
}

/* ----------------------------------------------------------------------- */
/* 2 · Colour / outfit matching  (KNN over colour + category features)      */
/* ----------------------------------------------------------------------- */

export type ColorMode = 'contrast' | 'matching' | 'best';

export interface ColorMatchResult {
  source: Source;
  mode: ColorMode;
  items: Product[]; // inventory-filtered recommended companions
  note: string;
}

const FAMILY_DISTANCE: Record<string, Record<string, number>> = {
  // 0 = same family (matching), higher = more contrast
  neutral: { neutral: 0, warm: 1, cool: 1, dark: 2, bright: 3 },
  warm: { warm: 0, neutral: 1, bright: 2, dark: 2, cool: 3 },
  cool: { cool: 0, neutral: 1, dark: 1, bright: 2, warm: 3 },
  dark: { dark: 0, neutral: 1, cool: 1, warm: 2, bright: 3 },
  bright: { bright: 0, dark: 1, neutral: 2, cool: 2, warm: 3 },
};

// Garment roles so a bottom is completed by tops/layers, not another bottom.
const CATEGORY_ROLE: Record<string, string> = {
  trousers: 'bottom', trouser: 'bottom', jeans: 'bottom', shalwar: 'bottom', lehenga: 'bottom',
  shirts: 'top', shirt: 'top', knitwear: 'top', kurta: 'top', tops: 'top',
  'shalwar kameez': 'top', dresses: 'top', sherwani: 'top',
  outerwear: 'layer', tailoring: 'layer', waistcoat: 'layer',
  accessories: 'accessory', accessory: 'accessory',
};
const COMPLEMENT: Record<string, Set<string>> = {
  bottom: new Set(['top', 'layer', 'accessory']),
  top: new Set(['bottom', 'layer', 'accessory']),
  layer: new Set(['bottom', 'top', 'accessory']),
  accessory: new Set(['bottom', 'top', 'layer']),
};
const roleOf = (category: string) => CATEGORY_ROLE[(category ?? '').toLowerCase()] ?? 'accessory';

function heuristicColors(product: Product, mode: ColorMode): ColorMatchResult {
  const baseFamily = product.colors[0]?.family ?? 'neutral';
  const baseRole = roleOf(product.category);
  // Merged catalogue so admin-added garments both receive and appear as matches.
  const candidates = getAllProducts().filter((p) => p.id !== product.id && p.onHand > 0);

  const ranked = candidates
    .map((p) => {
      const fam = p.colors[0]?.family ?? 'neutral';
      const dist = FAMILY_DISTANCE[baseFamily]?.[fam] ?? 2;
      // matching → smallest distance; contrast → largest; best → balanced (dist 1)
      const color =
        mode === 'matching' ? dist : mode === 'contrast' ? -dist : Math.abs(dist - 1);
      // Outfit pairing: prefer a complementary garment role.
      const rolePenalty = COMPLEMENT[baseRole]?.has(roleOf(p.category)) ? 0 : 4;
      return { p, score: color + rolePenalty };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, 4)
    .map((r) => r.p);

  const note =
    mode === 'matching'
      ? `Tonal companions in the ${baseFamily} family to complete the look, in stock now.`
      : mode === 'contrast'
        ? `High-contrast pieces to pair with ${product.colors[0]?.name ?? 'the base tone'}, in stock now.`
        : `Balanced outfit pairing for ${product.name}, ranked by colour + garment role.`;

  return { source: 'heuristic', mode, items: ranked, note };
}

export async function matchColors(
  productId: string,
  mode: ColorMode,
): Promise<ColorMatchResult> {
  const product = getProduct(productId);
  if (!product) throw new Error(`Unknown product ${productId}`);

  // Once the merchant has added products, match over the merged catalogue so the
  // new garments participate (the API only knows the static backend catalogue).
  if (getCustomProducts().length > 0) return heuristicColors(product, mode);

  const remote = await postJson<{ item_ids: string[]; note?: string }>('/api/ai/color-match', {
    product_id: productId,
    mode,
  });
  if (remote && Array.isArray(remote.item_ids) && remote.item_ids.length > 0) {
    const items = remote.item_ids
      .map((id) => getProduct(id))
      .filter((p): p is Product => Boolean(p));
    if (items.length > 0) {
      return { source: 'model', mode, items, note: remote.note ?? 'Model-ranked colour match.' };
    }
  }

  // Empty/unknown from the API (e.g. a product only in the frontend catalogue) → heuristic.
  return heuristicColors(product, mode);
}

/* ----------------------------------------------------------------------- */
/* 3 · Similar-product recommendation  (KNN)                                */
/* ----------------------------------------------------------------------- */

export interface RecommendResult {
  source: Source;
  items: Product[];
}

export async function recommend(productId: string): Promise<RecommendResult> {
  const product = getProduct(productId);
  if (!product) return { source: 'heuristic', items: [] };

  // Skip the API (static catalogue only) once there are admin-added products.
  if (getCustomProducts().length === 0) {
    const remote = await postJson<{ item_ids: string[] }>('/api/ai/recommendations', {
      product_id: productId,
    });
    if (remote && Array.isArray(remote.item_ids) && remote.item_ids.length > 0) {
      const items = remote.item_ids
        .map((id) => getProduct(id))
        .filter((p): p is Product => Boolean(p));
      if (items.length > 0) return { source: 'model', items };
    }
  }

  // Heuristic: same category first, then shared colour family, in stock.
  const items = getAllProducts().filter((p) => p.id !== productId && p.onHand > 0)
    .map((p) => {
      let s = 0;
      if (p.category === product.category) s += 2;
      if (p.gender === product.gender) s += 1;
      if (p.colors[0]?.family === product.colors[0]?.family) s += 1;
      return { p, s };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, 4)
    .map((r) => r.p);
  return { source: 'heuristic', items };
}

/* ----------------------------------------------------------------------- */
/* 4 · Demand forecasting + inventory alerts (Linear Regression / Boosting) */
/* ----------------------------------------------------------------------- */

export type AlertAction = 'Reorder' | 'Markdown' | 'Hold';

export interface StyleSignal {
  product: Product;
  sellThrough: number; // 0..1
  action: AlertAction;
  nextMonthUnits: number;
}

export interface ForecastResult {
  source: Source;
  totalSalesUsd: number;
  totalUnits: number;
  totalCostUsd: number;
  upliftUsd: number;
  /** Trained demand model: actual vs fitted weekly units (`model` = fitted). */
  series: { month: string; plan: number; model: number; actual: number }[];
  signals: StyleSignal[];
  /** True when the series comes from the trained Linear Regression artifact. */
  trained?: boolean;
  /** Caption for the series chart, e.g. the dataset it was trained on. */
  seriesLabel?: string;
  /** Unit of the series values, e.g. "weekly units". */
  seriesUnits?: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function heuristicForecast(): ForecastResult {
  const totalUnits = PRODUCTS.reduce((s, p) => s + p.unitsSold, 0);
  const totalSalesUsd = PRODUCTS.reduce((s, p) => s + p.unitsSold * p.priceUsd, 0);
  const totalCostUsd = Math.round(totalSalesUsd * 0.38);

  const signals: StyleSignal[] = PRODUCTS.map((p) => {
    const st = sellThrough(p);
    const action = classify(st);
    // Simple seasonal-ish projection from current velocity.
    const nextMonthUnits = Math.round((p.unitsSold / 12) * (0.8 + st * 0.6));
    return { product: p, sellThrough: st, action, nextMonthUnits };
  }).sort((a, b) => b.sellThrough - a.sellThrough);

  const series = MONTHS.map((month, i) => {
    const wave = 50 + 24 * Math.sin((i / 11) * Math.PI * 1.6) + (i % 3) * 4;
    const actual = Math.round(wave);
    const model = Math.round(actual * (0.95 + 0.06 * Math.cos(i)));
    const plan = Math.round(actual * (0.78 + 0.1 * Math.sin(i * 1.3)));
    return { month, plan, model, actual };
  });

  const upliftUsd = Math.round(totalSalesUsd * 0.11);

  return {
    source: 'heuristic',
    totalSalesUsd,
    totalUnits,
    totalCostUsd,
    upliftUsd,
    series,
    signals,
  };
}

interface RemoteForecast {
  totalSalesUsd: number;
  totalUnits: number;
  totalCostUsd: number;
  upliftUsd: number;
  series: ForecastResult['series'];
  signals: { productId: string; sellThrough: number; action: AlertAction; nextMonthUnits: number }[];
  trained?: boolean;
  seriesLabel?: string;
  seriesUnits?: string;
}

export async function forecast(): Promise<ForecastResult> {
  const remote = await postJson<RemoteForecast>('/api/ai/forecast', {});
  if (remote && Array.isArray(remote.series) && Array.isArray(remote.signals)) {
    const signals: StyleSignal[] = remote.signals
      .map((s) => {
        const product = getProduct(s.productId);
        return product
          ? { product, sellThrough: s.sellThrough, action: s.action, nextMonthUnits: s.nextMonthUnits }
          : null;
      })
      .filter((s): s is StyleSignal => Boolean(s));
    return {
      // Only the trained artifact counts as "model"; the seasonal baseline is a heuristic.
      source: remote.trained ? 'model' : 'heuristic',
      totalSalesUsd: remote.totalSalesUsd,
      totalUnits: remote.totalUnits,
      totalCostUsd: remote.totalCostUsd,
      upliftUsd: remote.upliftUsd,
      series: remote.series,
      signals,
      trained: remote.trained,
      seriesLabel: remote.seriesLabel,
      seriesUnits: remote.seriesUnits,
    };
  }
  return heuristicForecast();
}

/* ----------------------------------------------------------------------- */
/* 4b · Future prediction (forward demand)  (Linear Regression / Boosting)  */
/*                                                                          */
/* Projects sales AHEAD of today with a confidence band, plus per-style     */
/* reorder quantities. This is the output the trained demand models will    */
/* serve; until then it is projected on-device from catalogue velocity.     */
/* ----------------------------------------------------------------------- */

export type Trend = 'up' | 'flat' | 'down';

export interface FuturePoint {
  month: string;
  /** Historical actual (null for future months). */
  actual: number | null;
  /** Point forecast (null for pure history, set from the join onward). */
  forecast: number | null;
  /** Confidence band (future months only). */
  lower: number | null;
  upper: number | null;
  isFuture: boolean;
}

export interface StyleProjection {
  product: Product;
  nextMonthUnits: number;
  nextQuarterUnits: number;
  trend: Trend;
  /** Weeks of stock cover at the projected rate. */
  weeksOfCover: number;
  /** Suggested reorder quantity to cover the next quarter. */
  recommendedReorder: number;
}

export interface FutureForecast {
  source: Source;
  horizonWeeks: number;
  projectedUnits: number;
  projectedSalesUsd: number;
  /** Mean confidence across the horizon (0..1). */
  confidence: number;
  /** Test R² of the trained model (null for the heuristic fallback). */
  r2: number | null;
  series: FuturePoint[];
  byStyle: StyleProjection[];
  /** ML method that produces this forecast. */
  method: string;
  /** Dataset the trained model was fit on (empty for the heuristic). */
  dataset: string;
  /** Unit of the forecast values, e.g. "weekly units". */
  seriesUnits: string;
}

function rollingMonth(offset: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return d.toLocaleString('en-US', { month: 'short' });
}

function heuristicFuture(horizon: number): FutureForecast {
  const pastN = 6;
  const totalUnits = PRODUCTS.reduce((s, p) => s + p.unitsSold, 0);
  const base = totalUnits / 12; // average monthly units
  const avgPrice =
    PRODUCTS.reduce((s, p) => s + p.priceUsd * p.unitsSold, 0) / (totalUnits || 1);

  const series: FuturePoint[] = [];

  // Past actuals
  for (let i = -pastN; i < 0; i++) {
    const seasonal = 1 + 0.18 * Math.sin((i / 6) * Math.PI);
    const noise = 1 + ((((i * 37) % 7) + 7) % 7 - 3) / 60;
    const units = Math.round(base * seasonal * noise);
    series.push({ month: rollingMonth(i), actual: units, forecast: null, lower: null, upper: null, isFuture: false });
  }
  // Join point: last actual seeds the forecast line
  const lastActual = series[series.length - 1];

  // Future forecast with a widening band
  let bandAccum = 0;
  for (let i = 0; i < horizon; i++) {
    const seasonal = 1 + 0.18 * Math.sin((i / 6) * Math.PI);
    const growth = 1 + 0.015 * i; // gentle upward trend
    const f = Math.round(base * seasonal * growth);
    const band = 0.06 + 0.022 * i; // uncertainty grows with horizon
    bandAccum += band;
    series.push({
      month: rollingMonth(i),
      actual: null,
      forecast: f,
      lower: Math.round(f * (1 - band)),
      upper: Math.round(f * (1 + band)),
      isFuture: true,
    });
  }
  if (lastActual) lastActual.forecast = lastActual.actual;

  const futurePts = series.filter((p) => p.isFuture);
  const projectedUnits = futurePts.reduce((s, p) => s + (p.forecast ?? 0), 0);
  const projectedSalesUsd = Math.round(projectedUnits * avgPrice);
  const confidence = Math.max(0.5, 1 - bandAccum / (horizon || 1) - 0.04);

  const byStyle: StyleProjection[] = PRODUCTS.map((p) => {
    const st = sellThrough(p);
    const monthly = p.unitsSold / 12;
    const nextMonthUnits = Math.max(1, Math.round(monthly * (0.85 + st * 0.5)));
    const nextQuarterUnits = Math.round(nextMonthUnits * 3 * 1.03);
    const trend: Trend = st >= 0.8 ? 'up' : st <= 0.4 ? 'down' : 'flat';
    const weeksOfCover = Math.min(99, Math.round(p.onHand / (nextMonthUnits / 4.3)));
    const recommendedReorder = Math.max(0, Math.round(nextQuarterUnits - p.onHand));
    return { product: p, nextMonthUnits, nextQuarterUnits, trend, weeksOfCover, recommendedReorder };
  }).sort((a, b) => b.nextQuarterUnits - a.nextQuarterUnits);

  return {
    source: 'heuristic',
    horizonWeeks: horizon,
    projectedUnits,
    projectedSalesUsd,
    confidence,
    r2: null,
    series,
    byStyle,
    method: 'Catalogue velocity (no trained model)',
    dataset: '',
    seriesUnits: 'index',
  };
}

interface RemoteFuture {
  horizonWeeks: number;
  projectedUnits: number;
  projectedSalesUsd: number;
  confidence: number;
  r2: number | null;
  series: FuturePoint[];
  byStyle: {
    productId: string;
    nextMonthUnits: number;
    nextQuarterUnits: number;
    trend: Trend;
    weeksOfCover: number;
    recommendedReorder: number;
  }[];
  method: string;
  dataset?: string;
  seriesUnits?: string;
  trained?: boolean;
}

export async function predictFuture(horizon = 6): Promise<FutureForecast> {
  const remote = await postJson<RemoteFuture>('/api/ai/forecast-future', { horizon });
  if (remote && Array.isArray(remote.series) && Array.isArray(remote.byStyle)) {
    const byStyle: StyleProjection[] = remote.byStyle
      .map((s) => {
        const product = getProduct(s.productId);
        return product
          ? {
              product,
              nextMonthUnits: s.nextMonthUnits,
              nextQuarterUnits: s.nextQuarterUnits,
              trend: s.trend,
              weeksOfCover: s.weeksOfCover,
              recommendedReorder: s.recommendedReorder,
            }
          : null;
      })
      .filter((s): s is StyleProjection => Boolean(s));
    return {
      source: remote.trained ? 'model' : 'heuristic',
      horizonWeeks: remote.horizonWeeks,
      projectedUnits: remote.projectedUnits,
      projectedSalesUsd: remote.projectedSalesUsd,
      confidence: remote.confidence,
      r2: remote.r2 ?? null,
      series: remote.series,
      byStyle,
      method: remote.method,
      dataset: remote.dataset ?? '',
      seriesUnits: remote.seriesUnits ?? 'weekly units',
    };
  }
  return heuristicFuture(horizon);
}

/* ----------------------------------------------------------------------- */
/* 5 · Virtual try-on  (Phase 2 — computer vision / generative)             */
/* ----------------------------------------------------------------------- */

export interface TryOnRequest {
  productId: string;
  colorName: string;
  size: Size;
  /** 'upload' = shopper photo (data URL), 'model' = preset model id. */
  subjectType: 'upload' | 'model';
  subjectRef: string;
}

export interface TryOnResult {
  source: Source;
  status: 'rendered' | 'model_not_connected';
  imageUrl: string | null;
  message: string;
}

export async function tryOn(req: TryOnRequest): Promise<TryOnResult> {
  const remote = await postJson<TryOnResult>('/api/ai/try-on', {
    product_id: req.productId,
    color: req.colorName,
    size: req.size,
    subject_type: req.subjectType,
    subject_ref: req.subjectRef,
  });
  if (remote && remote.status === 'rendered' && remote.imageUrl) {
    return { ...remote, source: 'model' };
  }
  return {
    source: 'heuristic',
    status: 'model_not_connected',
    imageUrl: null,
    message:
      'Virtual try-on renders here once the Phase 2 vision model is connected to the FastAPI boundary.',
  };
}

/* ----------------------------------------------------------------------- */
/* 6 · Admin analytics  (sentiment · segments · sales)                       */
/* ----------------------------------------------------------------------- */

export interface SentimentSummary {
  dataset: string;
  reviews: number;
  metrics: { accuracy: number; macro_f1: number };
  distribution: { negative: number; neutral: number; positive: number };
  top_issues: { theme: string; reviews: number; pct_of_negative: number }[];
  top_negative_words: string[];
  negative_reviews: number;
  note: string;
}

export async function getSentiment(): Promise<SentimentSummary | null> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/sentiment`);
    if (!res.ok) return null;
    const d = await res.json();
    return d && d.status === 'ok' ? (d as SentimentSummary) : null;
  } catch {
    return null;
  }
}

export interface SentimentPrediction {
  label: 'negative' | 'neutral' | 'positive';
  probabilities: { negative: number; neutral: number; positive: number };
}

export async function predictSentiment(text: string): Promise<SentimentPrediction | null> {
  const remote = await postJson<{ status?: string } & SentimentPrediction>('/api/ai/sentiment-predict', { text });
  return remote && remote.status === 'ok' ? remote : null;
}

export interface CustomerSegment {
  id: number;
  label: string;
  size: number;
  pct: number;
  avg_age: number;
  active_pct: number;
  news_pct: number;
  club_pct: number;
}

export interface SegmentsResult {
  k: number;
  customers: number;
  dataset: string;
  segments: CustomerSegment[];
}

export async function getSegments(): Promise<SegmentsResult | null> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/segments`);
    if (!res.ok) return null;
    const d = await res.json();
    return d && d.status === 'ok' ? (d as SegmentsResult) : null;
  } catch {
    return null;
  }
}

export interface Seller {
  article_id: string;
  name: string;
  type: string;
  units: number;
  revenue: number;
}

export interface SalesResult {
  dataset: string;
  total_transactions: number;
  distinct_articles_sold: number;
  monthly: { month: string; units: number; revenue: number }[];
  best_month: { month: string; units: number; revenue: number } | null;
  top_sellers: Seller[];
  least_sellers: Seller[];
  top_types: { type: string; units: number }[];
}

export async function getSales(): Promise<SalesResult | null> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/sales`);
    if (!res.ok) return null;
    const d = await res.json();
    return d && d.status === 'ok' ? (d as SalesResult) : null;
  } catch {
    return null;
  }
}

export interface CountryRow {
  country: string;
  customers: number;
  invoices: number;
  units: number;
  revenue: number;
  revenue_pct: number;
  customer_pct: number;
}

export interface GeographyResult {
  dataset: string;
  method: string;
  total_rows: number;
  total_customers: number;
  total_revenue: number;
  countries: number;
  top_by_customers: CountryRow[];
  top_by_revenue: CountryRow[];
}

export async function getGeography(): Promise<GeographyResult | null> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/geography`);
    if (!res.ok) return null;
    const d = await res.json();
    return d && d.status === 'ok' ? (d as GeographyResult) : null;
  } catch {
    return null;
  }
}

export { API_BASE };
