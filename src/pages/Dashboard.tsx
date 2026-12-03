import { useEffect, useState } from 'react';
import { ArrowUpRight, Plus, Search } from 'lucide-react';
import { forecast, type AlertAction, type ForecastResult } from '../api/sella';
import { compactNum, compactUsd } from '../lib/format';
import { ProductMedia } from '../components/ProductMedia';

const ACTION_STYLE: Record<AlertAction, { text: string; bg: string; fg: string }> = {
  Reorder: { text: 'Reorder', bg: '#e4efe7', fg: '#43765a' },
  Markdown: { text: 'Markdown', bg: '#f3e2e2', fg: '#a4524a' },
  Hold: { text: 'Hold', bg: '#efeae0', fg: '#8a8075' },
};

export function Dashboard() {
  const [data, setData] = useState<ForecastResult | null>(null);

  useEffect(() => {
    let active = true;
    forecast().then((r) => active && setData(r));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="rise mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b pb-5 hairline">
        <div className="flex items-center gap-6">
          <span className="display text-xl tracking-[0.25em]">SELLA</span>
          <nav className="hidden items-center gap-5 text-xs uppercase tracking-[0.12em] text-stone-400 sm:flex">
            <span className="text-[#1a1714]">Overview</span>
            <span>Performance</span>
            <span>Customers</span>
            <span>Competitors</span>
          </nav>
        </div>
        <div className="flex items-center gap-3 text-stone-500">
          <Search className="h-4 w-4" />
          <button className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a1714] text-[#f4f1ea]">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-5xl text-[#1a1714]">Dashboard</h1>
          <p className="mt-1 text-sm text-stone-500">Season · 2024</p>
        </div>
        {data && (
          <div className="flex gap-10">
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

      {/* Chart */}
      <div className="mt-6 overflow-hidden rounded-sm bg-[#1d1b18] p-6 text-[#f4f1ea] sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-5 text-xs">
            <span className="border-b border-[#f4f1ea] pb-1">Overview</span>
            <span className="pb-1 text-stone-400">Mis-sales / Overstock</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[0.7rem] text-stone-300">
            <Legend color="#8c8ff0" label="Your plan" dash />
            <Legend color="#6c9a7f" label="SELLA prediction" />
            <Legend color="#e8e1d5" label="Actual sales" area />
          </div>
        </div>
        {data ? <ForecastChart series={data.series} /> : <div className="h-64 animate-pulse rounded bg-white/5" />}
      </div>

      {/* Alerts */}
      <div className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#1a1714]">
          Alerts {data ? `(${data.signals.length})` : ''}
        </h2>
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
      </div>

      <p className="mt-8 text-xs text-stone-400">
        Forecasts and sell-through are computed by the demand model (Linear Regression / Boosting).
        Until the trained artifacts are connected, figures are derived on-device from catalogue
        velocity — the panel upgrades automatically when the backend serves live predictions.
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
      {source === 'model' ? 'Live model' : 'Estimate'}
    </span>
  );
}

const MONTH_SEASONS: { at: number; label: string }[] = [
  { at: 0.5, label: 'Winter' },
  { at: 3.5, label: 'Spring' },
  { at: 6.0, label: 'Summer' },
  { at: 9.0, label: 'Fall' },
];

function ForecastChart({ series }: { series: ForecastResult['series'] }) {
  const W = 1000;
  const H = 300;
  const padX = 20;
  const padY = 24;
  const n = series.length;
  const x = (i: number) => padX + (i / (n - 1)) * (W - padX * 2);
  const y = (v: number) => padY + (1 - v / 100) * (H - padY * 2);

  const actualArea =
    `M ${x(0)} ${H - padY} ` +
    series.map((s, i) => `L ${x(i)} ${y(s.actual)}`).join(' ') +
    ` L ${x(n - 1)} ${H - padY} Z`;
  const modelLine = series.map((s, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(s.model)}`).join(' ');
  const planLine = series.map((s, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(s.plan)}`).join(' ');

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H + 42}`} className="w-full" role="img" aria-label="Demand forecast chart">
        {/* gridlines */}
        {[0, 25, 50, 75, 100].map((g) => (
          <line key={g} x1={padX} x2={W - padX} y1={y(g)} y2={y(g)} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        ))}

        {/* actual area */}
        <path d={actualArea} fill="rgba(232,225,213,0.18)" />
        {/* plan (dashed) */}
        <path d={planLine} fill="none" stroke="#8c8ff0" strokeWidth="2" strokeDasharray="5 5" opacity="0.9" />
        {/* model */}
        <path d={modelLine} fill="none" stroke="#6c9a7f" strokeWidth="2.5" />
        {/* model points */}
        {series.map((s, i) => (
          <circle key={i} cx={x(i)} cy={y(s.model)} r="3" fill="#6c9a7f" />
        ))}

        {/* month labels */}
        {series.map((s, i) => (
          <text key={s.month} x={x(i)} y={H - 2} textAnchor="middle" fontSize="12" fill="rgba(244,241,234,0.6)">
            {s.month}
          </text>
        ))}

        {/* season markers */}
        {MONTH_SEASONS.map((m) => (
          <g key={m.label}>
            <circle cx={x(m.at)} cy={H + 22} r="2.5" fill="rgba(244,241,234,0.5)" />
            <text x={x(m.at) + 8} y={H + 26} fontSize="11" fill="rgba(244,241,234,0.45)">
              {m.label} 2024
            </text>
          </g>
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
