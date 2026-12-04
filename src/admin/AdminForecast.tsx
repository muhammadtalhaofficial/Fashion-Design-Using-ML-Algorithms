import { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, LineChart, Minus } from 'lucide-react';
import {
  getDemandModel,
  predictFuture,
  type DemandModel,
  type FutureForecast,
  type FuturePoint,
  type Trend,
} from '../api/sella';
import { compactNum } from '../lib/format';
import { ProductMedia } from '../components/ProductMedia';

const HORIZONS = [3, 6, 12];

export function AdminForecast() {
  const [horizon, setHorizon] = useState(6);
  const [data, setData] = useState<FutureForecast | null>(null);
  const [demand, setDemand] = useState<DemandModel | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    predictFuture(horizon).then((r) => {
      if (active) {
        setData(r);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [horizon]);

  useEffect(() => {
    let active = true;
    getDemandModel().then((r) => active && setDemand(r));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="rise mx-auto max-w-[1200px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-4xl text-[#1a1714] sm:text-5xl">Future Forecast</h1>
          <p className="mt-1 text-sm text-stone-500">
            Trained demand model: the next {horizon} weeks of weekly units, with a 95% confidence
            band. The reorder plan below is derived from catalogue velocity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-stone-500">Horizon</span>
          {HORIZONS.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizon(h)}
              className={`border px-3 py-1.5 text-xs font-medium transition-colors hairline ${
                horizon === h ? 'border-[#1a1714] bg-[#1a1714] text-[#f4f1ea]' : 'bg-white text-[#1a1714] hover:border-[#1a1714]'
              }`}
            >
              {h}W
            </button>
          ))}
        </div>
      </div>

      {/* KPIs — real metrics from the trained demand model */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi
          label={`Projected units · next ${horizon}W`}
          value={data ? compactNum(data.projectedUnits) : '—'}
          accent
        />
        <Kpi label="R² (test)" value={data && data.r2 != null ? data.r2.toFixed(3) : '—'} />
        <Kpi label="Forecast confidence" value={data ? `${Math.round(data.confidence * 100)}%` : '—'} />
        <Kpi label="Method" value={data ? data.method : '—'} small badge={data?.source} />
      </div>

      {/* Chart */}
      <div className="mt-5 border bg-white p-6 hairline sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[#1a1714]">
            Weekly units — history &amp; forecast
          </p>
          <div className="flex flex-wrap items-center gap-4 text-[0.7rem] text-stone-500">
            <Legend color="#1a1714" label="Actual" />
            <Legend color="#6c9a7f" label="Forecast" dash />
            <Legend color="#6c9a7f" label="Confidence band" area />
          </div>
        </div>
        {loading || !data ? (
          <div className="h-64 animate-pulse rounded bg-[#efeae0]" />
        ) : (
          <ForecastBandChart series={data.series} />
        )}
      </div>

      {/* Per-style projections */}
      <h2 className="mt-10 text-sm font-semibold uppercase tracking-[0.12em] text-[#1a1714]">
        Per-style projection &amp; reorder plan
      </h2>
      <div className="mt-4 overflow-x-auto border bg-white hairline">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b bg-[#efeae0] text-left text-xs uppercase tracking-wider text-stone-500 hairline">
              <th className="px-4 py-3 font-medium">Style</th>
              <th className="px-4 py-3 font-medium">Trend</th>
              <th className="px-4 py-3 text-right font-medium">Next month</th>
              <th className="px-4 py-3 text-right font-medium">Next quarter</th>
              <th className="px-4 py-3 text-right font-medium">Weeks of cover</th>
              <th className="px-4 py-3 text-right font-medium">Suggested reorder</th>
            </tr>
          </thead>
          <tbody>
            {data?.byStyle.map((s) => (
              <tr key={s.product.id} className="border-b last:border-b-0 hairline">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-9 shrink-0 overflow-hidden bg-[#e8e1d5]">
                      <ProductMedia product={s.product} />
                    </div>
                    <span className="font-medium text-[#1a1714]">{s.product.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3"><TrendTag trend={s.trend} /></td>
                <td className="px-4 py-3 text-right tabular-nums">{compactNum(s.nextMonthUnits)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{compactNum(s.nextQuarterUnits)}</td>
                <td className="px-4 py-3 text-right">
                  <span
                    className={`tabular-nums ${s.weeksOfCover <= 4 ? 'font-semibold text-[#a4524a]' : 'text-stone-600'}`}
                  >
                    {s.weeksOfCover >= 99 ? '99+' : s.weeksOfCover}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {s.recommendedReorder > 0 ? (
                    <span className="font-semibold text-[#43765a] tabular-nums">
                      +{compactNum(s.recommendedReorder)}
                    </span>
                  ) : (
                    <span className="text-stone-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Trained Linear Regression demand model (H&M) */}
      <DemandModelCard demand={demand} />

      <p className="mt-6 text-xs text-stone-400">
        The forecast chart above is the trained Linear Regression demand model (real weekly units +
        95% band, time-aware validation). The per-style reorder table is derived from catalogue
        velocity — real inventory maths, not the model. Model details below.
      </p>
    </div>
  );
}

function DemandModelCard({ demand }: { demand: DemandModel | null }) {
  if (!demand) {
    // Awaiting the H&M download + training run — self-documenting slot.
    return (
      <div className="mt-10 rounded-sm border border-dashed bg-[#efeae0] p-5 hairline">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#1a1714]">
          <LineChart className="h-4 w-4 text-stone-500" /> Trained demand model · Linear Regression
          <span className="rounded-sm bg-[#f3e8d8] px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-[#c08a4a]">
            Not trained
          </span>
        </p>
        <p className="mt-2 text-xs leading-relaxed text-stone-500">
          Download H&M <span className="font-mono">transactions_train.csv</span> into{' '}
          <span className="font-mono">ml/datasets/raw/</span>, then run{' '}
          <span className="font-mono">ml/02_linear_regression/train.py</span>. This panel then shows
          a weekly demand forecast trained with time-aware validation (MAE / RMSE / R²).
        </p>
      </div>
    );
  }

  const next = demand.forecast.reduce((s, f) => s + f.predicted_units, 0) / demand.forecast.length;
  const recent =
    demand.history.slice(-demand.forecast.length).reduce((s, h) => s + h.actual, 0) /
    demand.forecast.length;
  const dir = next >= recent ? 'up' : 'down';
  const source = demand.dataset.split('(')[0].split('—')[0].trim();

  return (
    <div className="mt-10 border bg-white p-5 hairline sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#1a1714]">
          <LineChart className="h-4 w-4 text-[#6c9a7f]" /> Trained demand model · Linear Regression
          <span className="flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[0.62rem] font-medium uppercase tracking-wide hairline">
            <span className="h-1.5 w-1.5 rounded-full bg-[#6c9a7f]" /> Live · trained LR
          </span>
        </p>
        <span className="text-xs text-stone-500">{source} · {demand.weeks} weeks of history</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Kpi label="R² (test)" value={demand.metrics.r2.toFixed(3)} />
        <Kpi label="MAE" value={`±${demand.metrics.mae_pct}%`} />
        <Kpi label="Horizon" value={`${demand.forecast.length} wks`} />
        <Kpi
          label="Next-12wk trend"
          value={dir === 'up' ? '▲ rising' : '▼ easing'}
          small
        />
      </div>
      <p className="mt-3 text-[0.68rem] text-stone-400">
        Trend + yearly seasonality, trained on {source} weekly units with time-aware
        (chronological) validation — no leakage from future weeks into the fit.
        {demand.dataset_note ? ` ${demand.dataset_note}` : ''}
      </p>
    </div>
  );
}

function Kpi({
  label,
  value,
  accent,
  small,
  badge,
}: {
  label: string;
  value: string;
  accent?: boolean;
  small?: boolean;
  badge?: 'model' | 'heuristic';
}) {
  return (
    <div className={`border p-4 hairline ${accent ? 'bg-[#1d1b18] text-[#f4f1ea]' : 'bg-white'}`}>
      <p className={`eyebrow ${accent ? 'text-stone-400' : 'text-stone-500'}`}>{label}</p>
      <p className={`mt-2 ${small ? 'text-sm font-medium leading-snug' : 'display text-3xl'} ${accent ? '' : 'text-[#1a1714]'}`}>
        {value}
      </p>
      {badge && (
        <span className="mt-1.5 inline-flex items-center gap-1 text-[0.65rem] font-medium uppercase tracking-wide text-stone-500">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: badge === 'model' ? '#6c9a7f' : '#c08a4a' }} />
          {badge === 'model' ? 'Live · API' : 'On-device estimate'}
        </span>
      )}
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
          opacity: area ? 0.25 : 1,
          border: area ? 'none' : `2px ${dash ? 'dashed' : 'solid'} ${color}`,
        }}
      />
      {label}
    </span>
  );
}

function TrendTag({ trend }: { trend: Trend }) {
  const map = {
    up: { icon: ArrowUpRight, fg: '#43765a', bg: '#e4efe7', label: 'Rising' },
    flat: { icon: Minus, fg: '#8a8075', bg: '#efeae0', label: 'Steady' },
    down: { icon: ArrowDownRight, fg: '#a4524a', bg: '#f3e2e2', label: 'Falling' },
  }[trend];
  const Icon = map.icon;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 text-[0.68rem] font-semibold"
      style={{ backgroundColor: map.bg, color: map.fg }}
    >
      <Icon className="h-3 w-3" /> {map.label}
    </span>
  );
}

function ForecastBandChart({ series }: { series: FuturePoint[] }) {
  const W = 1000;
  const H = 300;
  const padX = 24;
  const padY = 24;
  const n = series.length;

  const joinIndex = useMemo(() => {
    let last = 0;
    series.forEach((p, i) => {
      if (!p.isFuture) last = i;
    });
    return last;
  }, [series]);

  const maxY = useMemo(() => {
    const vals = series.flatMap((p) => [p.actual ?? 0, p.forecast ?? 0, p.upper ?? 0]);
    return Math.max(10, Math.ceil((Math.max(...vals) * 1.1) / 50) * 50);
  }, [series]);

  const x = (i: number) => padX + (i / (n - 1)) * (W - padX * 2);
  const y = (v: number) => padY + (1 - v / maxY) * (H - padY * 2);

  // Actual line (history up to join)
  const actualLine = series
    .filter((p) => !p.isFuture)
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p.actual ?? 0)}`)
    .join(' ');

  // Forecast line (from join through the future, using forecast)
  const forecastPts = series.filter((p, i) => i >= joinIndex && p.forecast != null);
  const forecastLine = forecastPts
    .map((p, k) => {
      const idx = joinIndex + k;
      return `${k === 0 ? 'M' : 'L'} ${x(idx)} ${y(p.forecast ?? 0)}`;
    })
    .join(' ');

  // Band polygon (join → future), upper out then lower back
  const upperAt = (i: number) => (i === joinIndex ? series[i].forecast ?? 0 : series[i].upper ?? 0);
  const lowerAt = (i: number) => (i === joinIndex ? series[i].forecast ?? 0 : series[i].lower ?? 0);
  const bandUp = [];
  const bandDown = [];
  for (let i = joinIndex; i < n; i++) {
    bandUp.push(`${i === joinIndex ? 'M' : 'L'} ${x(i)} ${y(upperAt(i))}`);
    bandDown.unshift(`L ${x(i)} ${y(lowerAt(i))}`);
  }
  const bandPath = `${bandUp.join(' ')} ${bandDown.join(' ')} Z`;

  const gridVals = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxY * f));

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H + 28}`} className="w-full" role="img" aria-label="Future demand forecast chart">
        {/* gridlines + y labels */}
        {gridVals.map((g) => (
          <g key={g}>
            <line x1={padX} x2={W - padX} y1={y(g)} y2={y(g)} stroke="rgba(26,23,20,0.07)" strokeWidth="1" />
            <text x={0} y={y(g) + 4} fontSize="11" fill="rgba(26,23,20,0.4)">{g}</text>
          </g>
        ))}

        {/* confidence band */}
        <path d={bandPath} fill="#6c9a7f" opacity="0.14" />

        {/* now divider */}
        <line x1={x(joinIndex)} x2={x(joinIndex)} y1={padY} y2={H - padY} stroke="rgba(26,23,20,0.25)" strokeWidth="1" strokeDasharray="3 3" />
        <text x={x(joinIndex) + 5} y={padY + 10} fontSize="10" fill="rgba(26,23,20,0.5)">now</text>

        {/* lines */}
        <path d={actualLine} fill="none" stroke="#1a1714" strokeWidth="2.5" />
        <path d={forecastLine} fill="none" stroke="#6c9a7f" strokeWidth="2.5" strokeDasharray="6 5" />

        {/* forecast points */}
        {series.map((p, i) =>
          p.isFuture ? <circle key={i} cx={x(i)} cy={y(p.forecast ?? 0)} r="3" fill="#6c9a7f" /> : null,
        )}
        {series.map((p, i) =>
          !p.isFuture ? <circle key={`a${i}`} cx={x(i)} cy={y(p.actual ?? 0)} r="2.5" fill="#1a1714" /> : null,
        )}

        {/* month labels */}
        {series.map((p, i) => (
          <text key={`m${i}`} x={x(i)} y={H + 18} textAnchor="middle" fontSize="11" fill="rgba(26,23,20,0.5)">
            {p.month}
          </text>
        ))}
      </svg>
    </div>
  );
}
