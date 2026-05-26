import { useId, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, ChartNoAxesCombined, Info, LayoutDashboard, Sparkles, X } from 'lucide-react';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import {
  DEFINITIONS, REPORTS, breakdownValue, comparison, count, dayLabel, metricSubtitle, metricValue, periodLabel,
  type Metric, type MetricKey, type Point, type Snapshot,
} from './metrics';

type Hue = 'blue' | 'purple' | 'green' | 'neutral';
type Open = (keys: MetricKey[], title?: string) => void;
const panel = 'relative min-w-0 rounded-2xl p-4 sm:p-5 ring-1 ring-inset ring-[var(--metric-border)] bg-[var(--metric-bg)] transition-colors hover:bg-[var(--metric-hover)]';
const valueClass = 'tabular-nums tracking-tight leading-none text-[var(--metric-value)]';
const secondaryClass = 'text-[12px] text-[var(--fg-secondary)]';

function palette(hue: Hue, accent: Hue = hue): CSSProperties {
  return {
    '--metric-bg': `var(--bento-${hue}-bg)`,
    '--metric-border': `var(--bento-${hue}-border)`,
    '--metric-hover': `var(--bento-${hue}-hover, var(--bento-${hue}-bg))`,
    '--metric-value': `var(--bento-${accent}-val, var(--fg-primary))`,
    '--metric-ink': `var(--bento-${accent}-bar)`,
  } as CSSProperties;
}

function MetricTitle({ id }: { id: MetricKey }) {
  const [title, definition] = DEFINITIONS[id];
  const descriptionId = useId();
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <h4 className="font-medium text-[13px] text-[var(--fg-primary)]">{title}</h4>
      <span className="group/definition relative inline-flex">
        <button type="button" aria-label={`Definition of ${title}`} aria-describedby={descriptionId}
          className="pointer-events-auto relative z-10 inline-flex rounded-md p-1 text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] focus-visible:outline-2">
          <Info size={13} aria-hidden="true" />
        </button>
        <span id={descriptionId} role="tooltip"
          className="pointer-events-none invisible absolute right-0 top-full z-20 w-40 rounded-md border border-[var(--edge-control)] bg-[var(--app-sheet)] p-2 text-[11px] text-[var(--fg-primary)] shadow-lg group-hover/definition:visible group-focus-within/definition:visible sm:w-48">
          {definition}
        </span>
      </span>
    </div>
  );
}

function EmptyMetric() {
  return <p className={`${secondaryClass} py-3`}>Not enough data</p>;
}

function Card({ id, hue, accent, className, open, children }: {
  id: MetricKey; hue: Hue; accent?: Hue; className?: string; open: Open; children: ReactNode;
}) {
  return (
    <article className={`${panel} ${className ?? ''}`} style={palette(hue, accent)} data-overview-card={id}>
      <button type="button" aria-label={`View ${DEFINITIONS[id][0]} details`} onClick={() => open([id])}
        className="absolute inset-0 z-0 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2" />
      <div className="pointer-events-none relative h-full flex flex-col">
        <MetricTitle id={id} />
        {children}
      </div>
    </article>
  );
}

function Summary({ id, metric, size = 'text-[28px]', align }: {
  id: MetricKey; metric?: Metric; size?: string; align?: string;
}) {
  if (!metric) return <EmptyMetric />;
  const detail = metricSubtitle(id, metric);
  const change = comparison(metric.value, metric.previous);
  return (
    <div className={align}>
      <div className={`${valueClass} ${size}`}>
        {id === 'firstResponse' ? <span className={secondaryClass}>{metric.primaryLabel ?? 'AI'} </span> : null}
        {metricValue(id, metric.value)}
      </div>
      {detail && <p className={`${secondaryClass} mt-1.5`}>{detail}</p>}
      {change && <p className={`${secondaryClass} mt-1`}><span className="text-[var(--metric-value)]">{change}</span> vs previous period</p>}
    </div>
  );
}

function Ring({ id, metric }: { id: 'resolution' | 'delivery'; metric?: Metric }) {
  if (!metric) return <div className="my-auto text-center"><EmptyMetric /></div>;
  const circumference = 2 * Math.PI * 46;
  return (
    <div className="relative w-[142px] h-[142px] mx-auto mt-2 grid place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="46" fill="none" stroke="var(--bento-neutral-track)" strokeWidth="7" />
        <circle cx="60" cy="60" r="46" fill="none" stroke="var(--metric-ink)" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - Math.min(metric.value, 100) / 100)} />
      </svg>
      <Summary id={id} metric={metric} size="text-[22px]" align="text-center max-w-[96px]" />
    </div>
  );
}

function Bars({ series, id }: { series: Point[]; id: MetricKey }) {
  const max = Math.max(1, ...series.map((point) => point.value ?? 0));
  return (
    <div data-chart-bar-group={id === 'inbound' ? 'inbound-months' : id === 'knowledgeReplies' ? 'rag-months' : 'webhook-months'}
      className="mt-3 h-[106px] flex items-end justify-between gap-1 sm:gap-2" aria-hidden="true">
      {series.map(({ at, value }, index) => (
        <div key={at} className="h-full min-w-0 flex-1 flex flex-col items-center justify-end gap-2">
          <div className="h-[82px] w-full flex items-end justify-center">
            <div className="w-[10px] sm:w-[14px] rounded-t-[3px] bg-[var(--metric-ink)]" style={{ height: `${(value ?? 0) / max * 100}%` }} />
          </div>
          <span data-chart-tick-label className="text-[9px] text-[var(--fg-secondary)] whitespace-nowrap">
            {(index === 0 || index === series.length - 1 || (series.length <= 7 && index % 2 === 0)) ? dayLabel(at) : '·'}
          </span>
        </div>
      ))}
    </div>
  );
}

function Trend({ series, area = false }: { series: Point[]; area?: boolean }) {
  const gradient = useId();
  const values = series.flatMap((point) => point.value === null ? [] : [point.value]);
  if (!values.length) return null;
  const max = Math.max(1, ...values);
  const min = Math.min(...values);
  const range = max - min || max;
  const span = series[series.length - 1].at - series[0].at || 1;
  const lines: string[][] = [];
  let current: string[] = [];
  for (const { at, value } of series) {
    if (value === null) {
      current = [];
      continue;
    }
    if (!current.length) lines.push(current);
    current.push(`${6 + (at - series[0].at) / span * 348},${74 - (value - min) / range * 66}`);
  }
  return (
    <svg viewBox="0 0 360 80" preserveAspectRatio="none" className="h-[80px] min-w-0 w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--metric-ink)" stopOpacity=".24" />
          <stop offset="1" stopColor="var(--metric-ink)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {lines.map((line) => (
        <g key={line[0]}>
          {line.length === 1
            ? <circle cx={line[0].split(',')[0]} cy={line[0].split(',')[1]} r="2.5" fill="var(--metric-ink)" />
            : <>
                {area && <polygon points={`${line.join(' ')} ${line.at(-1)?.split(',')[0]},80 ${line[0].split(',')[0]},80`} fill={`url(#${gradient})`} />}
                <polyline points={line.join(' ')} fill="none" stroke="var(--metric-ink)" strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
              </>}
        </g>
      ))}
    </svg>
  );
}

function BarsCard({ id, metric, hue, open, breakdown, className }: {
  id: MetricKey; metric?: Metric; hue: Hue; open: Open; breakdown?: string; className: string;
}) {
  return (
    <Card id={id} hue={hue} open={open} className={`min-h-[210px] ${className}`}>
      <div className={breakdown ? 'grid md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-4 pt-1' : 'pt-1'}>
        <div className="min-w-0">
          <Summary id={id} metric={metric} size="text-[26px]" align="text-right" />
          {metric?.series?.length ? <Bars id={id} series={metric.series} /> : null}
        </div>
        {breakdown && (
          <div className="border-t md:border-t-0 border-[var(--edge-control-subtle)] pt-3 md:pt-0">
            <h5 className="text-[13px] font-medium mb-2">{breakdown}</h5>
            {metric?.rows ? <Breakdown rows={metric.rows} /> : <EmptyMetric />}
          </div>
        )}
      </div>
    </Card>
  );
}

function TrendCard({ id, metric, hue, accent, open, className }: {
  id: MetricKey; metric?: Metric; hue: Hue; accent?: Hue; open: Open; className?: string;
}) {
  return (
    <Card id={id} hue={hue} accent={accent} className={`min-h-[185px] ${className ?? ''}`} open={open}>
      <div className="grid min-w-0 gap-3 mt-auto pt-3">
        <Summary id={id} metric={metric} size="text-[25px]" />
        {metric?.series?.length ? <Trend series={metric.series} area /> : null}
      </div>
    </Card>
  );
}

function BigCard({ id, metric, hue, open, className }: {
  id: MetricKey; metric?: Metric; hue: Hue; open: Open; className?: string;
}) {
  return (
    <Card id={id} hue={hue} open={open} className={`min-h-[185px] ${className ?? ''}`}>
      <div className="my-auto text-center py-3"><Summary id={id} metric={metric} size="text-[32px]" /></div>
    </Card>
  );
}

function SectionTitle({ title, hue, initial }: { title: string; hue: Hue; initial: string }) {
  return (
    <h3 className="flex items-center gap-2.5 font-semibold text-[15.5px]">
      <span aria-hidden="true" style={{ background: `var(--bento-${hue}-badge-bg, var(--bento-${hue}-bg))`, color: `var(--bento-${hue}-badge-fg, var(--bento-${hue}-bar))` }}
        className="size-5 grid place-items-center rounded-[5px] text-[11px] font-bold">{initial}</span>
      {title}
    </h3>
  );
}

function Breakdown({ rows }: { rows: NonNullable<Metric['rows']> }) {
  if (!rows.length) return <p className={secondaryClass}>No matching records</p>;
  return (
    <dl className="divide-y divide-[var(--edge-control-subtle)]">
      {rows.map((row, index) => (
        <div key={`${row.label}-${index}`} className="flex items-baseline justify-between gap-3 py-2 text-[12px]">
          <dt className="min-w-0 text-[var(--fg-secondary)] break-words">{row.label}</dt>
          <dd className="font-medium tabular-nums shrink-0">{breakdownValue(row)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function OverviewBento({ snapshot, open }: { snapshot: Snapshot; open: Open }) {
  const m = snapshot.metrics;
  const reportIcons = [ChartNoAxesCombined, Sparkles, LayoutDashboard];
  return (
    <>
      <Card id="attention" hue="neutral" open={open}>
        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-3 sm:gap-5 pt-3">
          {['Awaiting reply', 'SLA breached', 'Failed messages'].map((label) => {
            const row = m.attention?.rows?.find((item) => item.label === label);
            return <div key={label} className="min-w-0">
              <div className={secondaryClass}>{label}</div>
              <div className="mt-1 tabular-nums text-[17px] font-medium">{row ? count(row.value) : <span className={secondaryClass}>Not enough data</span>}</div>
            </div>;
          })}
        </div>
      </Card>

      <section className="space-y-4">
        <SectionTitle title="Support Overview" initial="S" hue="blue" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <BarsCard id="inbound" metric={m.inbound} hue="blue" open={open} breakdown="Country" className="lg:col-span-8" />
          <Card id="resolution" hue="neutral" accent="blue" open={open} className="lg:col-span-4 min-h-[210px]">
            <Ring id="resolution" metric={m.resolution} />
          </Card>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <BigCard id="resolved" metric={m.resolved} hue="blue" open={open} className="md:col-span-5" />
          <TrendCard id="handoffs" metric={m.handoffs} hue="neutral" accent="blue" open={open} className="md:col-span-7" />
        </div>
        <TrendCard id="firstResponse" metric={m.firstResponse} hue="neutral" accent="blue" open={open} />
        <div className="rounded-2xl bg-[var(--reports-bg)] border border-[var(--reports-border)] px-4 sm:px-5 py-4">
          <h4 className="flex items-center gap-1.5 text-[13px] font-medium mb-3">Reports <ArrowRight size={14} aria-hidden="true" /></h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-1 md:gap-4">
            {REPORTS.map(({ title, metrics }, i) => {
              const Icon = reportIcons[i];
              return <button key={title} type="button" onClick={() => open(metrics, title)}
                className="min-h-[44px] flex items-center gap-3 text-left hover:text-[var(--reports-hover)] cursor-pointer rounded-sm focus-visible:outline-2">
                <Icon size={16} className="shrink-0" aria-hidden="true" />
                <span className="text-[12.5px] font-medium">{title}<small className={`block ${secondaryClass}`}>{periodLabel(snapshot.from, snapshot.to)}</small></span>
              </button>;
            })}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <SectionTitle title="AI Automation" initial="A" hue="purple" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <BarsCard id="knowledgeReplies" metric={m.knowledgeReplies} hue="purple" open={open} breakdown="Top Sources" className="lg:col-span-8" />
          <BigCard id="voice" metric={m.voice} hue="purple" open={open} className="lg:col-span-4" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <BigCard id="groundedness" metric={m.groundedness} hue="neutral" open={open} />
          <TrendCard id="replyLatency" metric={m.replyLatency} hue="neutral" accent="purple" open={open} />
          <BigCard id="gapRate" metric={m.gapRate} hue="neutral" open={open} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card id="gaps" hue="purple" open={open} className="lg:col-span-8 min-h-[185px]">
            <div className="pt-2"><div className={secondaryClass}>Topic <span className="float-right">Unanswered queries</span></div>
              {m.gaps?.rows ? <Breakdown rows={m.gaps.rows} /> : <EmptyMetric />}
            </div>
          </Card>
          <BigCard id="cost" metric={m.cost} hue="purple" open={open} className="lg:col-span-4" />
        </div>
      </section>

      <section className="space-y-4">
        <SectionTitle title="WABA Operations" initial="W" hue="green" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <BarsCard id="webhookEvents" metric={m.webhookEvents} hue="green" open={open} className="lg:col-span-8" />
          <BigCard id="contacts" metric={m.contacts} hue="green" open={open} className="lg:col-span-4" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card id="delivery" hue="neutral" accent="green" open={open} className="lg:col-span-4 min-h-[210px]">
            <Ring id="delivery" metric={m.delivery} />
          </Card>
          <TrendCard id="webhookLatency" metric={m.webhookLatency} hue="neutral" accent="green" open={open} className="lg:col-span-8" />
        </div>
      </section>
    </>
  );
}

export function MetricDetail({ selection, snapshot, close, analyze }: {
  selection: { keys: MetricKey[]; title: string } | null;
  snapshot: Snapshot;
  close: () => void;
  analyze: (keys: MetricKey[]) => void;
}) {
  return (
    <ResponsiveSheet variant="drawer" isOpen={selection !== null} onClose={close} ariaLabel={selection?.title ?? 'Metric details'}>
      {selection && (
        <div className="flex flex-col h-full">
          <div className="border-b border-[var(--edge-control-subtle)] p-5 flex gap-3 items-start justify-between">
            <div><h2 className="text-[17px] font-semibold">{selection.title}</h2><p className={secondaryClass}>{periodLabel(snapshot.from, snapshot.to)}</p></div>
            <button type="button" aria-label="Close details" className="rounded-md p-2 hover:bg-[var(--app-header-hover)]" onClick={close}><X size={18} /></button>
          </div>
          <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">
            {selection.keys.map((key) => {
              const metric = snapshot.metrics[key];
              return <section key={key} className="space-y-2">
                {selection.keys.length > 1 && <h3 className="text-[14px] font-medium">{DEFINITIONS[key][0]}</h3>}
                <p className={secondaryClass}>{DEFINITIONS[key][1]}</p>
                {key !== 'attention' && key !== 'gaps' && <Summary id={key} metric={metric} />}
                {!metric && (key === 'attention' || key === 'gaps') && <EmptyMetric />}
                {metric?.rows && <Breakdown rows={metric.rows} />}
                {metric?.series?.length ? <Breakdown rows={metric.series.flatMap(({ at, value }) => value === null ? [] : [{
                  label: dayLabel(at), value,
                  unit: key === 'replyLatency' || key === 'firstResponse' || key === 'webhookLatency' ? 'ms' : 'count',
                }])} /> : null}
              </section>;
            })}
          </div>
          <div className="border-t border-[var(--edge-control-subtle)] p-5">
            <button type="button" onClick={() => analyze(selection.keys)}
              className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-lg bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] px-3 text-sm font-medium cursor-pointer">
              <Sparkles size={16} aria-hidden="true" /> Analyze with AI
            </button>
          </div>
        </div>
      )}
    </ResponsiveSheet>
  );
}
