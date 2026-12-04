import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, LineChart } from 'lucide-react';
import {
  forecast,
  getModelComparison,
  predictFuture,
  type AlertAction,
  type ForecastResult,
  type FutureForecast,
  type ModelComparison,
} from '../api/sella';
import { compactNum, compactUsd } from '../lib/format';
import { ProductMedia } from '../components/ProductMedia';
import { Link } from '../lib/router';

const ACTION_STYLE: Record<AlertAction, { text: string; bg: string; fg: string }> = {
  Reorder: { text: 'Reorder', bg: '#e4efe7', fg: '#43765a' },
  Markdown: { text: 'Markdown', bg: '#f3e2e2', fg: '#a4524a' },
  Hold: { text: 'Hold', bg: '#efeae0', fg: '#8a8075' },
};

export function AdminOverview() {
  const [data, setData] = useState<ForecastResult | null>(null);
  const [future, setFuture] = useState<FutureForecast | null>(null);
  const [models, setModels] = useState<ModelComparison | null>(null);

  useEffect(() => {
    let active = true;
    forecast().then((r) => active && setData(r));
    predictFuture(6).then((r) => active && setFuture(r));
    getModelComparison().then((r) => active && setModels(r));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="rise mx-auto max-w-[1200px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-4xl text-[#1a1714] sm:text-5xl">Dashboard</h1>
          <p className="mt-1 text-sm text-stone-500">Season · 2024</p>
        </div>
        {data && (
          <div className="flex gap-8 sm:gap-10">
            <Stat label="Total Sales" value={compactUsd(data.totalSalesUsd)} />
            <Stat label="Total Units" value={compactNum(data.totalUnits)} />
            <Stat label="Total Cost" value={compactUsd(data.totalCostUsd)} />
          </div>
        )}
      </div>

      {data && (
        <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#43765a]">
          <ArrowUpRight className="h-4 w-4" />
          {compactUsd(data.upliftUsd)} uplift with SELLA forecasting
          <SourceBadge source={data.source} />
        </p>
      )}

      {/* Forward-looking forecast strip */}
      <Link
        to="/admin/forecast"
        className="group mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#6c9a7f]/40 bg-[#e4efe7]/50 px-5 py-4 transition-colors hover:border-[#6c9a7f] sm:px-6"
      >
        <div className="flex items-center gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1a1714] text-[#f4f1ea]">
            <LineChart className="h-4 w-4" />
          </span>
          <div>
            <p className="eyebrow text-[#43765a]">
              Projected demand · next {future ? future.horizonWeeks : 6} weeks
            </p>
            <p className="mt-0.5 flex items-baseline gap-2">
              <span className="display text-2xl text-[#1a1714] sm:text-3xl">
                {future ? `${compactNum(future.projectedUnits)}` : '—'}
              </span>
              {future && (
                <span className="text-xs text-stone-500 tabular-nums">
                  {future.seriesUnits} · {Math.round(future.confidence * 100)}% confidence
                </span>
              )}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1.5 text-sm font-medium text-[#1a1714]">
          See full forecast
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </Link>

      {/* Chart */}
      <div className="mt-6 overflow-hidden rounded-sm bg-[#1d1b18] p-6 text-[#f4f1ea] sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5 text-xs">
            <span className="border-b border-[#f4f1ea] pb-1 font-medium">
              Trained demand model — weekly units
            </span>
            {data?.seriesLabel && <span className="pt-1 text-[0.68rem] text-stone-400">{data.seriesLabel}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[0.7rem] text-stone-300">
            <Legend color="#e8e1d5" label="Actual" area />
            <Legend color="#6c9a7f" label="Model (fitted)" />
          </div>
        </div>
        {data ? <ForecastChart series={data.series} /> : <div className="h-64 animate-pulse rounded bg-white/5" />}
      </div>

      {/* Alerts */}
      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#1a1714]">
          Alerts {data ? `(${data.signals.length})` : ''}
        </h2>
        <Link to="/admin/inventory" className="text-xs font-medium text-stone-500 hover:text-[#1a1714]">
          View all inventory →
        </Link>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {data?.signals.map((s) => {
          const style = ACTION_STYLE[s.action];
          return (
            <div key={s.product.id} className="border bg-white p-3 hairline">
              <div className="aspect-square overflow-hidden bg-[#e8e1d5]">
                <ProductMedia product={s.product} />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500 tabular-nums">
                  {Math.round(s.sellThrough * 100)}% sold
                </span>
                <Sparkbars value={s.sellThrough} />
              </div>
              <p className="mt-1 truncate text-sm font-medium text-[#1a1714]">{s.product.name}</p>
              <div className="mt-2 flex items-center justify-between">
                <span
                  className="px-2 py-0.5 text-[0.68rem] font-semibold"
                  style={{ backgroundColor: style.bg, color: style.fg }}
                >
                  {style.text}
                </span>
                <span className="text-[0.68rem] text-stone-400 tabular-nums">
                  ~{compactNum(s.nextMonthUnits)}/mo
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {models && <ModelComparisonCard data={models} />}

      <p className="mt-8 text-xs text-stone-400">
        The demand chart is the trained Linear Regression model (weekly units, actual vs fitted).
        Sales/units/cost totals and the sell-through alerts are computed from the live SELLA
        catalogue. The fit-model table below reports the six classifiers trained from scratch.
      </p>
    </div>
  );
}

const METRIC_ROWS: { key: 'accuracy' | 'balanced_accuracy' | 'macro_f1'; label: string }[] = [
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'balanced_accuracy', label: 'Balanced accuracy' },
  { key: 'macro_f1', label: 'Macro-F1' },
];

type ColKey =
  | 'baseline'
  | 'logistic_regression'
  | 'svm'
  | 'knn'
  | 'decision_tree'
  | 'random_forest'
  | 'gradient_boosting';

const ALL_COLS: { key: ColKey; label: string }[] = [
  { key: 'baseline', label: 'Baseline' },
  { key: 'logistic_regression', label: 'Logistic Reg.' },
  { key: 'svm', label: 'SVM' },
  { key: 'knn', label: 'KNN' },
  { key: 'decision_tree', label: 'Decision Tree' },
  { key: 'random_forest', label: 'Random Forest' },
  { key: 'gradient_boosting', label: 'Boosting' },
];

function ModelComparisonCard({ data }: { data: ModelComparison }) {
  const active = data.active_model ?? 'gradient_boosting';
  const activeLabel = ALL_COLS.find((c) => c.key === active)?.label ?? 'the top model';
  // Baseline + whichever models are present in the comparison, in canonical order.
  const cols = ALL_COLS.filter((c) => c.key === 'baseline' || Boolean(data[c.key]));
  const winnerKey: Record<string, string> = data.winner_by ?? {};

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#1a1714]">
          Fit model performance
        </h2>
        <span className="text-xs text-stone-500">
          RentTheRunway · {data.test_rows.toLocaleString()} test rentals
        </span>
      </div>

      <div className="mt-4 overflow-x-auto border bg-white hairline">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b bg-[#efeae0] text-left text-xs uppercase tracking-wider text-stone-500 hairline">
              <th className="px-4 py-3 font-medium">Metric</th>
              {cols.map((c) => (
                <th key={c.key} className="px-4 py-3 text-right font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    {c.label}
                    {c.key === active && (
                      <span className="rounded-sm bg-[#e4efe7] px-1.5 py-0.5 text-[0.6rem] font-semibold text-[#43765a]">
                        ACTIVE
                      </span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METRIC_ROWS.map((row) => (
              <tr key={row.key} className="border-b last:border-b-0 hairline">
                <td className="px-4 py-3 text-stone-600">{row.label}</td>
                {cols.map((c) => {
                  const val = data[c.key]?.[row.key];
                  const isWin = winnerKey[row.key] === c.key;
                  return (
                    <td key={c.key} className="px-4 py-3 text-right tabular-nums">
                      <span className={isWin ? 'font-semibold text-[#43765a]' : 'text-[#1a1714]'}>
                        {typeof val === 'number' ? val.toFixed(3) : '—'}
                        {isWin && ' ✓'}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-stone-400">
        Six classifiers trained from scratch (numpy) on the clothing-fit dataset, each with
        full-balanced training weights and validation-tuned per-class decision thresholds. The active
        model ({activeLabel}) is chosen by macro-F1 — the metric that rewards catching misfits, not
        the raw accuracy the majority-class baseline inflates by always predicting “fits”. Every
        model beats that baseline on macro-F1 (0.28 → up to 0.44); none dominates, because fit from
        coarse body data is a genuinely hard problem.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="eyebrow text-stone-400">{label}</p>
      <p className="display mt-1 text-3xl text-[#1a1714]">{value}</p>
    </div>
  );
}

function Legend({ color, label, dash, area }: { color: string; label: string; dash?: boolean; area?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{
          backgroundColor: area ? color : 'transparent',
          border: area ? 'none' : `2px ${dash ? 'dashed' : 'solid'} ${color}`,
        }}
      />
      {label}
    </span>
  );
}

function SourceBadge({ source }: { source: 'model' | 'heuristic' }) {
  return (
    <span
      className="ml-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wide text-stone-500 hairline"
      title={source === 'model' ? 'Served by the demand model' : 'On-device estimate — connect backend for the ML model'}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: source === 'model' ? '#6c9a7f' : '#c08a4a' }}
      />
      {source === 'model' ? 'Live · API' : 'Estimate'}
    </span>
  );
}

function ForecastChart({ series }: { series: ForecastResult['series'] }) {
  const W = 1000;
  const H = 300;
  const padX = 40;
  const padY = 24;
  const n = series.length;

  // Dynamic y-scale: the trained model's weekly units are far larger than the
  // old 0..100 index, so derive the ceiling from the data.
  const maxRaw = Math.max(1, ...series.flatMap((s) => [s.actual, s.model]));
  const step = Math.pow(10, Math.floor(Math.log10(maxRaw)) - 1) || 1;
  const maxY = Math.ceil((maxRaw * 1.1) / step) * step;

  const x = (i: number) => padX + (i / Math.max(1, n - 1)) * (W - padX * 2);
  const y = (v: number) => padY + (1 - v / maxY) * (H - padY * 2);

  const actualArea =
    `M ${x(0)} ${H - padY} ` +
    series.map((s, i) => `L ${x(i)} ${y(s.actual)}`).join(' ') +
    ` L ${x(n - 1)} ${H - padY} Z`;
  const modelLine = series.map((s, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(s.model)}`).join(' ');

  const gridVals = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxY * f));
  const compact = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`);

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full" role="img" aria-label="Trained demand model: actual vs fitted weekly units">
        {gridVals.map((g) => (
          <g key={g}>
            <line x1={padX} x2={W - padX} y1={y(g)} y2={y(g)} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
            <text x={0} y={y(g) + 4} fontSize="11" fill="rgba(244,241,234,0.4)">{compact(g)}</text>
          </g>
        ))}
        <path d={actualArea} fill="rgba(232,225,213,0.18)" />
        <path d={modelLine} fill="none" stroke="#6c9a7f" strokeWidth="2.5" />
        {series.map((s, i) => (
          <circle key={i} cx={x(i)} cy={y(s.model)} r="3" fill="#6c9a7f" />
        ))}
        {series.map((s, i) => (
          <text key={s.month} x={x(i)} y={H - 2} textAnchor="middle" fontSize="11" fill="rgba(244,241,234,0.6)">
            {s.month}
          </text>
        ))}
      </svg>
    </div>
  );
}

function Sparkbars({ value }: { value: number }) {
  const bars = [0.4, 0.7, 0.55, 0.9, 0.65];
  const accent = value >= 0.8 ? '#43765a' : value <= 0.4 ? '#a4524a' : '#8a8075';
  return (
    <span className="flex items-end gap-0.5" aria-hidden>
      {bars.map((b, i) => (
        <span key={i} className="w-0.5 rounded-sm" style={{ height: `${6 + b * 10}px`, backgroundColor: accent }} />
      ))}
    </span>
  );
}
