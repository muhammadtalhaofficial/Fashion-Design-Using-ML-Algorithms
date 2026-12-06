import { useEffect, useMemo, useState } from 'react';
import { BrainCircuit, MessageSquareText, PieChart, Users, MapPin, Sparkles } from 'lucide-react';
import {
  getGeography,
  getSales,
  getSegments,
  getSentiment,
  predictSentiment,
  type GeographyResult,
  type SalesResult,
  type SegmentsResult,
  type SentimentPrediction,
  type SentimentSummary,
} from '../api/sella';
import { compactNum } from '../lib/format';

const SENT_COLOR: Record<string, string> = { negative: '#a4524a', neutral: '#c08a4a', positive: '#6c9a7f' };

export function AdminAnalytics() {
  const [sentiment, setSentiment] = useState<SentimentSummary | null>(null);
  const [segments, setSegments] = useState<SegmentsResult | null>(null);
  const [sales, setSales] = useState<SalesResult | null>(null);
  const [geography, setGeography] = useState<GeographyResult | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getSentiment(), getSegments(), getSales(), getGeography()]).then(
      ([se, sg, sa, ge]) => {
        if (!active) return;
        setSentiment(se);
        setSegments(sg);
        setSales(sa);
        setGeography(ge);
        setLoaded(true);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="rise mx-auto max-w-[1200px]">
      <div>
        <h1 className="display text-4xl text-[#1a1714] sm:text-5xl">ML Analytics</h1>
        <p className="mt-1 text-sm text-stone-500">
          From-scratch models over real data — review sentiment (Naive Bayes), customer segments
          (K-Means) and sales (H&amp;M transactions). Each panel names its dataset.
        </p>
      </div>

      <SentimentPanel data={sentiment} loaded={loaded} />
      <SalesPanel data={sales} loaded={loaded} />
      <SegmentsPanel data={segments} loaded={loaded} />
      <GeographyPanel data={geography} loaded={loaded} />
    </div>
  );
}

/* ----------------------------- Sentiment ----------------------------- */
function SentimentPanel({ data, loaded }: { data: SentimentSummary | null; loaded: boolean }) {
  const [text, setText] = useState('The dress ran small and the fabric felt cheap.');
  const [pred, setPred] = useState<SentimentPrediction | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setPred(await predictSentiment(text));
    setBusy(false);
  };

  return (
    <Section icon={MessageSquareText} title="Feedback sentiment" subtitle={data?.dataset}>
      {!loaded ? (
        <Skeleton />
      ) : !data ? (
        <Unavailable what="sentiment model" cmd="ml/10_sentiment/train.py" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="flex flex-wrap gap-4">
              <Kpi label="Reviews analysed" value={compactNum(data.reviews)} />
              <Kpi label="Model accuracy" value={`${Math.round(data.metrics.accuracy * 100)}%`} />
              <Kpi label="Negative reviews" value={compactNum(data.negative_reviews)} />
            </div>

            {/* Distribution */}
            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-stone-500">Sentiment mix</p>
            <div className="mt-2 flex h-5 overflow-hidden rounded-sm">
              {(['positive', 'neutral', 'negative'] as const).map((c) => (
                <div
                  key={c}
                  style={{ width: `${data.distribution[c]}%`, backgroundColor: SENT_COLOR[c] }}
                  title={`${c} ${data.distribution[c]}%`}
                />
              ))}
            </div>
            <div className="mt-2 flex gap-4 text-xs text-stone-500">
              {(['positive', 'neutral', 'negative'] as const).map((c) => (
                <span key={c} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: SENT_COLOR[c] }} />
                  {c} {data.distribution[c]}%
                </span>
              ))}
            </div>

            {/* Top issues */}
            <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-stone-500">
              Top issues in negative reviews
            </p>
            <div className="mt-2 space-y-1.5">
              {data.top_issues.map((it) => (
                <div key={it.theme} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 text-sm text-[#1a1714]">{it.theme}</span>
                  <div className="h-4 flex-1 overflow-hidden rounded-sm bg-[#efeae0]">
                    <div className="h-full rounded-sm bg-[#a4524a]" style={{ width: `${Math.min(100, it.pct_of_negative)}%` }} />
                  </div>
                  <span className="w-28 text-right text-xs tabular-nums text-stone-500">
                    {compactNum(it.reviews)} · {it.pct_of_negative}%
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[0.68rem] text-stone-400">{data.note}</p>
          </div>

          {/* Try it */}
          <div className="border bg-[#efeae0] p-4 hairline">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#1a1714]">
              <BrainCircuit className="h-4 w-4 text-[#6c9a7f]" /> Classify feedback
            </p>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              className="mt-3 w-full resize-none border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
            />
            <button
              type="button"
              onClick={run}
              disabled={busy}
              className="mt-3 flex w-full items-center justify-center gap-2 bg-[#1a1714] py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#f4f1ea] hover:opacity-90 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" /> {busy ? 'Classifying…' : 'Classify'}
            </button>
            {pred && (
              <div className="mt-4">
                <p className="text-sm">
                  Predicted: <span className="font-semibold capitalize" style={{ color: SENT_COLOR[pred.label] }}>{pred.label}</span>
                </p>
                <div className="mt-2 space-y-1.5">
                  {(['negative', 'neutral', 'positive'] as const).map((c) => (
                    <div key={c} className="flex items-center gap-2">
                      <span className="w-16 text-xs capitalize text-stone-600">{c}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white">
                        <div className="h-full rounded-full" style={{ width: `${Math.round(pred.probabilities[c] * 100)}%`, backgroundColor: SENT_COLOR[c] }} />
                      </div>
                      <span className="w-9 text-right text-xs tabular-nums">{Math.round(pred.probabilities[c] * 100)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Section>
  );
}

/* ------------------------------- Sales ------------------------------- */
function SalesPanel({ data, loaded }: { data: SalesResult | null; loaded: boolean }) {
  const maxUnits = useMemo(() => (data ? Math.max(...data.monthly.map((m) => m.units), 1) : 1), [data]);
  return (
    <Section icon={PieChart} title="Sales — monthly, best month & movers" subtitle={data?.dataset}>
      {!loaded ? (
        <Skeleton />
      ) : !data ? (
        <Unavailable what="sales aggregate (streaming the 3.5 GB transactions)" cmd="ml/12_sales/aggregate.py" />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-4">
            <Kpi label="Transactions" value={compactNum(data.total_transactions)} />
            <Kpi label="Articles sold" value={compactNum(data.distinct_articles_sold)} />
            {data.best_month && (
              <Kpi label={`Sale of the month · ${data.best_month.month}`} value={compactNum(data.best_month.units) + ' units'} accent />
            )}
          </div>

          {/* Monthly bars */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Monthly units</p>
            <div className="mt-2 flex items-end gap-1" style={{ height: 120 }}>
              {data.monthly.map((m) => (
                <div
                  key={m.month}
                  title={`${m.month}: ${m.units.toLocaleString()} units`}
                  className="flex-1 rounded-t-sm bg-[#6c9a7f]"
                  style={{ height: `${(m.units / maxUnits) * 100}%` }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[0.6rem] text-stone-400">
              <span>{data.monthly[0]?.month}</span>
              <span>{data.monthly[data.monthly.length - 1]?.month}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SellerTable title="Top sellers" rows={data.top_sellers} accent="#43765a" />
            <SellerTable title="Least sold" rows={data.least_sellers} accent="#a4524a" />
          </div>
        </div>
      )}
    </Section>
  );
}

function SellerTable({ title, rows, accent }: { title: string; rows: SalesResult['top_sellers']; accent: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{title}</p>
      <div className="mt-2 overflow-hidden border bg-white hairline">
        {rows.map((s, i) => (
          <div key={s.article_id} className="flex items-center gap-3 border-b px-3 py-2 last:border-b-0 hairline">
            <span className="w-5 text-xs tabular-nums text-stone-400">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-[#1a1714]">{s.name}</p>
              <p className="truncate text-[0.66rem] text-stone-400">{s.type}</p>
            </div>
            <span className="text-xs font-semibold tabular-nums" style={{ color: accent }}>
              {compactNum(s.units)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------- Segments ----------------------------- */
function SegmentsPanel({ data, loaded }: { data: SegmentsResult | null; loaded: boolean }) {
  return (
    <Section icon={Users} title="Customer segments · K-Means" subtitle={data?.dataset}>
      {!loaded ? (
        <Skeleton />
      ) : !data ? (
        <Unavailable what="segments model" cmd="ml/11_segments/train.py" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.segments.map((s) => (
            <div key={s.id} className="border bg-white p-4 hairline">
              <p className="text-sm font-semibold text-[#1a1714]">{s.label}</p>
              <p className="display mt-1 text-3xl text-[#1a1714]">{s.pct}%</p>
              <p className="text-xs text-stone-500">{compactNum(s.size)} customers</p>
              <dl className="mt-3 space-y-1 text-xs text-stone-600">
                <Row k="Avg age" v={`${s.avg_age}`} />
                <Row k="Fashion-news" v={`${s.news_pct}%`} />
                <Row k="Club active" v={`${s.club_pct}%`} />
              </dl>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function GeographyPanel({ data, loaded }: { data: GeographyResult | null; loaded: boolean }) {
  const maxCust = useMemo(
    () => (data ? Math.max(...data.top_by_customers.map((r) => r.customers), 1) : 1),
    [data],
  );
  return (
    <Section icon={MapPin} title="Where customers come from" subtitle={data?.dataset}>
      {!loaded ? (
        <Skeleton />
      ) : !data ? (
        <Unavailable
          what="country aggregate (streaming the Online Retail II workbook)"
          cmd="ml/13_geography/aggregate.py"
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-4">
            <Kpi label="Countries" value={String(data.countries)} />
            <Kpi label="Identified customers" value={compactNum(data.total_customers)} />
            <Kpi label="Total revenue" value={`£${compactNum(data.total_revenue)}`} accent />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_1fr]">
            {/* Customers by country — ranked bars */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Customers by country
              </p>
              <div className="mt-3 space-y-1.5">
                {data.top_by_customers.map((r) => (
                  <div key={r.country} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 truncate text-sm text-[#1a1714]">{r.country}</span>
                    <div className="h-4 flex-1 overflow-hidden rounded-sm bg-[#efeae0]">
                      <div
                        className="h-full rounded-sm bg-[#6c9a7f]"
                        style={{ width: `${Math.max(2, (r.customers / maxCust) * 100)}%` }}
                      />
                    </div>
                    <span className="w-24 text-right text-xs tabular-nums text-stone-500">
                      {compactNum(r.customers)} · {r.customer_pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Revenue by country — table */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Revenue by country
              </p>
              <div className="mt-3 overflow-hidden border bg-white hairline">
                {data.top_by_revenue.slice(0, 8).map((r, i) => (
                  <div
                    key={r.country}
                    className="flex items-center gap-3 border-b px-3 py-2 last:border-b-0 hairline"
                  >
                    <span className="w-5 text-xs tabular-nums text-stone-400">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-[#1a1714]">{r.country}</p>
                      <p className="truncate text-[0.66rem] text-stone-400">
                        {compactNum(r.invoices)} orders
                      </p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#43765a]">
                      £{compactNum(r.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="text-[0.68rem] text-stone-400">{data.method}</p>
        </div>
      )}
    </Section>
  );
}

/* ------------------------------ Shared ------------------------------ */
function Section({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: typeof Users;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8 border bg-white p-6 hairline sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-[#1a1714]">
          <Icon className="h-4 w-4 text-[#6c9a7f]" /> {title}
        </p>
        {subtitle && <span className="text-xs text-stone-400">{subtitle}</span>}
      </div>
      {children}
    </section>
  );
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`border p-3 hairline ${accent ? 'bg-[#1d1b18] text-[#f4f1ea]' : 'bg-[#f4f1ea]'}`}>
      <p className={`eyebrow ${accent ? 'text-stone-400' : 'text-stone-500'}`}>{label}</p>
      <p className={`mt-1 display text-2xl ${accent ? '' : 'text-[#1a1714]'}`}>{value}</p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt>{k}</dt>
      <dd className="tabular-nums text-[#1a1714]">{v}</dd>
    </div>
  );
}

function Skeleton() {
  return <div className="h-40 animate-pulse rounded bg-[#efeae0]" />;
}

function Unavailable({ what, cmd }: { what: string; cmd: string }) {
  return (
    <div className="rounded-sm border border-dashed bg-[#efeae0] p-5 text-sm text-stone-500 hairline">
      The {what} isn’t available yet. Run <span className="font-mono text-xs">{cmd}</span> and reload.
    </div>
  );
}
