import { useId, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, Flag, LayoutDashboard, Sparkles, X } from 'lucide-react';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import { Columns, Gauge, Spline, type ChartColor } from './OverviewCharts';
import {
  DEFINITIONS, REPORTS, breakdownValue, comparison, count, dayLabel, duration, metricSubtitle, metricValue, periodLabel,
  type Metric, type MetricKey, type Snapshot,
} from './metrics';

export type MetricSelection = { keys: MetricKey[]; title: string; rowLabel?: string };
type Open = (keys: MetricKey[], title?: string, rowLabel?: string) => void;
type Surface = ChartColor | 'neutral';

const surface = {
  blue: 'bg-[var(--bento-blue-bg)] hover:bg-[var(--bento-blue-hover)] ring-[var(--bento-blue-border)]',
  purple: 'bg-[var(--bento-purple-bg)] hover:bg-[var(--bento-purple-hover)] ring-[var(--bento-purple-border)]',
  green: 'bg-[var(--bento-green-bg)] ring-[var(--bento-green-border)]',
  neutral: 'bg-[var(--bento-neutral-bg)] hover:bg-[var(--bento-neutral-hover)] ring-[var(--bento-neutral-border)]',
};
const headingClass = 'text-[13px] font-medium text-[var(--fg-primary-90)] leading-snug';
const secondaryClass = 'text-[12px] text-[var(--fg-secondary)]';
const muted = 'text-[var(--overview-muted,var(--fg-muted-alt))]';
const amount = 'tabular-nums font-normal tracking-tight leading-none text-[var(--overview-value,var(--fg-primary))]';
const metricButton = 'absolute inset-0 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2';

function typography(color: ChartColor, on: Surface, neutralInk?: string): CSSProperties {
  return {
    '--overview-value': neutralInk ?? (on === 'neutral' ? 'var(--fg-primary)' : `var(--bento-${color}-val)`),
    '--overview-muted': on === 'neutral' ? 'var(--fg-muted-alt)' : `var(--bento-${color}-muted)`,
    '--overview-delta': `var(--bento-${color}-delta)`,
  } as CSSProperties;
}

function MetricTitle({ metric }: { metric: MetricKey }) {
  return <h4 className={headingClass}>{DEFINITIONS[metric][0]}</h4>;
}

function EmptyMetric({ inline = false }: { inline?: boolean }) {
  return <span className={`text-[11.5px] ${muted} ${inline ? '' : 'block py-2'}`}>Not enough data</span>;
}

function Card({ id, color, on = color, ink, className = '', open, children }: {
  id: MetricKey;
  color: ChartColor;
  on?: Surface;
  ink?: string;
  className?: string;
  open: Open;
  children: ReactNode;
}) {
  const description = useId();
  return (
    <article data-overview-card={id} style={typography(color, on, ink)}
      className={`relative min-w-0 rounded-2xl ring-1 ring-inset transition-colors p-4 sm:p-5 ${surface[on]} ${className}`}>
      <button type="button" aria-label={`View ${DEFINITIONS[id][0]} details`} aria-describedby={description}
        title={DEFINITIONS[id][1]} onClick={() => open([id])} className={metricButton} />
      <span id={description} className="sr-only">{DEFINITIONS[id][1]}</span>
      <div className="pointer-events-none relative flex flex-col h-full">
        {children}
      </div>
    </article>
  );
}

function Caption({ children }: { children: ReactNode }) {
  return <p className={`mt-0.5 text-[11.5px] leading-snug ${muted}`}>{children}</p>;
}

function ShowMetric({ id, metric, size = 'text-[26px]', align, inline = false, showSubtitle = true }: {
  id: MetricKey; metric?: Metric; size?: string; align?: string; inline?: boolean; showSubtitle?: boolean;
}) {
  if (!metric) return <EmptyMetric />;
  const detail = showSubtitle ? metricSubtitle(id, metric) : undefined;
  const change = comparison(metric.value, metric.previous);
  return (
    <div className={`${align ?? ''} ${inline ? 'flex sm:block items-end justify-between gap-2' : ''}`}>
      <div className={`${amount} ${size}`}>
        {metricValue(id, metric.value)}
      </div>
      {(detail || change) && (
        <div className="text-[11px] leading-snug sm:mt-1.5">
          {detail && <p className={id === 'handoffs' || id === 'webhookEvents' || id === 'replyLatency' ? 'text-[var(--overview-delta,var(--fg-secondary))]' : muted}>{detail}</p>}
          {change && (
            <p className={muted}>
              <span className="text-[var(--overview-delta,var(--fg-primary))]">{change}</span> vs prior period
            </p>
          )}
        </div>
      )}
    </div>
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

const countryCount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
function rankedValues(rows: Metric['rows'], kind: 'country' | 'sources' | 'topics') {
  if (!rows) return <EmptyMetric />;
  if (!rows.length) return <Caption>No matching records</Caption>;
  const inThousands = kind === 'country' && rows.every(({ value }) => value >= 100) && rows.some(({ value }) => value >= 1000);
  return (
    <dl className="divide-y divide-[var(--bento-blue-divider)] text-[12px] flex-1 flex flex-col justify-center">
      {(kind === 'topics' ? rows.slice(0, 3) : rows).map((row, index) => (
        <div key={`${row.label}-${index}`} className={`flex items-center justify-between gap-2 ${kind === 'topics' ? 'py-1.5' : 'py-2'}`}>
          <dt className={`min-w-0 truncate ${kind === 'country' ? 'text-[var(--bento-blue-code)]' : 'text-[var(--bento-purple-source)]'}`} title={row.label}>{row.label}</dt>
          <dd className="text-[var(--overview-value)] tabular-nums shrink-0">
            {inThousands ? `${countryCount.format(row.value / 1000)}K` : breakdownValue(row)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function VolumeCard({ id, color, metric, open }: {
  id: 'inbound' | 'knowledgeReplies'; color: 'blue' | 'purple'; metric?: Metric; open: Open;
}) {
  const inbound = id === 'inbound';
  const countryDefinition = useId();
  return (
    <Card id={id} color={color} open={open} className="lg:col-span-8">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 flex-1">
        <div className={`md:col-span-7 flex flex-col justify-between min-h-[185px] ${inbound ? 'sm:min-h-[210px]' : 'sm:min-h-[205px]'}`}>
          <div className="flex items-start justify-between gap-3">
            <MetricTitle metric={id} />
            <ShowMetric id={id} metric={metric} size="text-[24px] sm:text-[26px]" align="text-right shrink-0" />
          </div>
          {metric?.series?.length ? <div className="pt-4 sm:pt-6"><Columns color={color} series={metric.series} /></div> : null}
        </div>
        <div className="md:col-span-5 flex flex-col pt-4 border-t border-[var(--bento-blue-divider)] md:pt-0 md:border-t-0">
          <h5 className={`${headingClass} mb-2 sm:mb-3`}>
            {inbound ? (
              <span className="group/country relative inline-flex">
                <button type="button" aria-describedby={countryDefinition} onClick={() => open(['inbound'])}
                  className="pointer-events-auto rounded-sm cursor-pointer focus-visible:outline-2">
                  Country
                </button>
                <span id={countryDefinition} role="tooltip"
                  className="absolute left-0 top-full z-20 mt-1 w-52 rounded-md border border-[var(--edge-card)] bg-[var(--app-sheet)] p-2 text-[11px] font-normal text-[var(--fg-primary)] shadow-md opacity-0 group-hover/country:opacity-100 group-focus-within/country:opacity-100">
                  Based on the sender’s phone numbering region. The sender may be elsewhere.
                </span>
              </span>
            ) : 'Top Sources'}
          </h5>
          {rankedValues(metric?.rows, inbound ? 'country' : 'sources')}
        </div>
      </div>
    </Card>
  );
}

function GaugeCard({ id, color, metric, open }: {
  id: 'resolution' | 'delivery'; color: 'blue' | 'green'; metric?: Metric; open: Open;
}) {
  const small = id === 'delivery';
  return (
    <Card id={id} color={color} on="neutral" ink={small ? 'var(--bento-green-val)' : undefined} open={open}
      className={`lg:col-span-4 ${small ? 'min-h-[200px] lg:min-h-[205px]' : 'min-h-[200px] lg:min-h-[210px]'}`}>
      <div>
        <MetricTitle metric={id} />
        <Caption>{small ? 'Delivered or read' : 'Eligible completed chats'}</Caption>
      </div>
      <div className="flex-1 grid place-items-center">
        {metric ? (
          <div className={`relative mx-auto my-2 flex items-center justify-center ${small ? 'size-[124px]' : 'size-[132px]'}`}>
            <Gauge value={metric.value} color={color} />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className={`${amount} text-[20px]`}>{metricValue(id, metric.value)}</span>
              <span className={`mt-1 text-[10.5px] leading-none ${muted}`}>{metricSubtitle(id, metric)}</span>
            </div>
          </div>
        ) : <EmptyMetric />}
      </div>
    </Card>
  );
}

function BigCard({ id, metric, snapshot, color, on, open, className, size, ink }: {
  id: MetricKey; metric?: Metric; snapshot?: Snapshot; color: ChartColor; on?: Surface; open: Open;
  className: string; size: string; ink?: string;
}) {
  return (
    <Card id={id} color={color} on={on} ink={ink} open={open} className={className}>
      <MetricTitle metric={id} />
      {snapshot && <Caption>{periodLabel(snapshot.from, snapshot.to)}</Caption>}
      <div className="my-auto text-center py-3">
        <ShowMetric id={id} metric={metric} size={size} showSubtitle={id !== 'resolved'} />
      </div>
    </Card>
  );
}

function WideChartCard({ id, metric, color, on, open, className }: {
  id: 'handoffs' | 'webhookEvents' | 'webhookLatency'; metric?: Metric; color: ChartColor;
  on?: Surface; open: Open; className: string;
}) {
  return (
    <Card id={id} color={color} on={on} ink={id === 'webhookLatency' ? 'var(--bento-green-val)' : undefined}
      open={open} className={className}>
      <MetricTitle metric={id} />
      <div className="grid grid-cols-1 sm:grid-cols-12 items-end gap-3 sm:gap-3 mt-auto pt-3">
        <div className="sm:col-span-3 min-w-0 pb-1">
          <ShowMetric id={id} metric={metric} inline />
        </div>
        {metric?.series?.length ? (
          <div className="sm:col-span-9 min-w-0">
            {id === 'webhookEvents' ? <Columns series={metric.series} color={color} /> : <Spline series={metric.series} color={color} />}
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function SectionTitle({ title, color, initial }: { title: string; color: ChartColor; initial: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden="true"
        style={{ background: `var(--bento-${color}-badge-bg, var(--bento-${color}-bg))`, color: `var(--bento-${color}-badge-fg, var(--bento-${color}-bar))` }}
        className="w-5 h-5 rounded-[5px] font-bold text-[11px] flex items-center justify-center">{initial}</span>
      <h3 className="text-[15.5px] font-semibold text-[var(--fg-primary)] tracking-tight">{title}</h3>
    </div>
  );
}

export function NeedsAttention({ metric, open }: { metric?: Metric; open: Open }) {
  const statuses = [
    { label: 'SLA breached', tone: 'text-[var(--status-danger-fg)] bg-[var(--status-danger-bg)]' },
    { label: 'Failed messages', tone: 'text-[var(--badge-warn-fg)] bg-[var(--badge-warn-bg)]' },
    { label: 'Awaiting reply', tone: 'text-[var(--bento-blue-code)] bg-[var(--bento-blue-bg)]' },
  ];
  const missing = statuses.some(({ label }) => !metric?.rows?.some((entry) => entry.label === label));
  return (
    <section data-overview-card="attention"
      className="relative rounded-2xl bg-[var(--reports-bg)] border border-[var(--reports-border)] px-3 sm:px-4 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
      <button type="button" aria-label="View Needs Attention details" title={DEFINITIONS.attention[1]}
        onClick={() => open(['attention'])}
        className="text-left min-h-[27px] sm:min-h-[32px] text-[12px] font-medium rounded-md hover:text-[var(--reports-hover)] focus-visible:outline-2 cursor-pointer flex items-center gap-1.5">
        Needs Attention <ArrowRight size={13} aria-hidden="true" className="text-[var(--fg-muted)]" />
      </button>
      <div className="grid w-full grid-cols-3 items-center gap-1 sm:w-auto sm:flex sm:flex-wrap sm:gap-2">
        {statuses.map(({ label, tone }) => {
          const row = metric?.rows?.find((entry) => entry.label === label);
          return (
            <button key={label} type="button" aria-label={row ? `${label}, ${row.value}` : `${label}, not enough data`}
              onClick={() => open(['attention'], label, label)}
              className="inline-flex items-center justify-start gap-1 min-h-[34px] px-0.5 sm:px-2 rounded-lg hover:bg-[var(--app-recent-hover)] focus-visible:outline-2 cursor-pointer">
              {row && (
                <span className={`rounded px-[5px] py-0.5 font-medium text-[11px] tabular-nums ${row.value > 0 ? tone : 'text-[var(--fg-secondary)] bg-[var(--bento-neutral-bg)]'}`}>
                  {count(row.value)}
                </span>
              )}
              <span className="text-[11.5px] leading-tight text-left text-[var(--fg-primary-90)]">{label}</span>
              {!row && <span title="Not enough data" className="text-[var(--fg-secondary)]">–<span className="sr-only"> Not enough data</span></span>}
            </button>
          );
        })}
      </div>
      {missing && <span className="text-[10.5px] text-[var(--fg-muted-alt)]">– Not enough data</span>}
    </section>
  );
}

function FirstResponse({ metric, open }: { metric?: Metric; open: Open }) {
  const onlyHuman = metric?.primaryLabel === 'Human';
  const ai = onlyHuman ? undefined : metric?.value;
  const human = onlyHuman ? metric?.value : metric?.secondary;
  return (
    <Card id="firstResponse" color="blue" on="neutral" open={open} className="md:col-span-4 !px-3 !py-3.5 sm:!px-4">
      <MetricTitle metric="firstResponse" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 pt-2 mt-auto">
        <div className="flex items-center gap-2 min-w-0">
          <div>
            <div className="mb-0.5 text-[10.5px] leading-tight font-medium text-[var(--bento-blue-code)]">AI</div>
            {ai === undefined ? <EmptyMetric inline /> : <div className="text-[19px] tabular-nums leading-tight tracking-tight text-[var(--fg-primary)] whitespace-nowrap">{duration(ai)}</div>}
          </div>
          {ai !== undefined && metric?.series?.length ? <div className="flex-1 min-w-0"><Spline series={metric.series} color="blue" small /></div> : null}
        </div>
        <div className="min-w-0 border-l border-[var(--edge-control-subtle)] pl-3 sm:pl-4 flex items-center gap-2">
          <div>
            <div className="mb-0.5 text-[10.5px] leading-tight font-medium text-[var(--fg-secondary)]">Human</div>
            {human === undefined ? <EmptyMetric inline /> : <div className="text-[19px] tabular-nums leading-tight tracking-tight text-[var(--fg-primary)] whitespace-nowrap">{duration(human)}</div>}
          </div>
          {onlyHuman && metric?.series?.length ? <div className="flex-1 min-w-0"><Spline series={metric.series} color="blue" small /></div> : null}
        </div>
      </div>
    </Card>
  );
}

function Reports({ snapshot, open }: { snapshot: Snapshot; open: Open }) {
  return (
    <div className="md:col-span-8 relative rounded-2xl bg-[var(--reports-bg)] border border-[var(--reports-border)] px-4 sm:px-5 py-3">
      <h4 className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--fg-primary)] mb-1.5">
        Reports <ArrowRight className="w-3.5 h-3.5 text-[var(--fg-muted)]" aria-hidden="true" />
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-1 md:gap-3">
        {REPORTS.map(({ title, metrics }, index) => (
          <button key={title} type="button" onClick={() => open(metrics, title)}
            className="min-h-[40px] md:min-h-0 py-1 md:py-0 min-w-0 flex items-center gap-2 lg:gap-3 text-left group cursor-pointer rounded-md focus-visible:outline-2">
            {index === 0 ? <span className="text-[15px] shrink-0" aria-hidden="true">🎉</span>
              : index === 1 ? <Flag className="w-4 h-4 text-[var(--reports-flag)] shrink-0" aria-hidden="true" />
              : <LayoutDashboard className="w-4 h-4 text-[var(--reports-dash)] shrink-0" aria-hidden="true" />}
            <span className="min-w-0">
              <span className="block truncate text-[13px] md:text-[12.5px] font-medium text-[var(--fg-primary)] group-hover:text-[var(--reports-hover)] transition-colors" title={title}>{title}</span>
              <span className="block text-[11px] text-[var(--fg-muted-alt)]">{periodLabel(snapshot.from, snapshot.to)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function OverviewBento({ snapshot, open }: { snapshot: Snapshot; open: Open }) {
  const m = snapshot.metrics;
  return (
    <>
      <section aria-label="Support Overview" className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <VolumeCard id="inbound" metric={m.inbound} color="blue" open={open} />
          <GaugeCard id="resolution" color="blue" metric={m.resolution} open={open} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <BigCard id="resolved" metric={m.resolved} color="blue" open={open}
            className="md:col-span-5 min-h-[180px] md:min-h-[215px]" size="text-[34px]" />
          <WideChartCard id="handoffs" metric={m.handoffs} color="blue" on="neutral" open={open}
            className="md:col-span-7 min-h-[196px] md:min-h-[215px]" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <FirstResponse metric={m.firstResponse} open={open} />
          <Reports snapshot={snapshot} open={open} />
        </div>
      </section>

      <section className="space-y-4">
        <SectionTitle title="AI Automation" initial="A" color="purple" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <VolumeCard id="knowledgeReplies" metric={m.knowledgeReplies} color="purple" open={open} />
          <BigCard id="voice" metric={m.voice} snapshot={snapshot} color="purple" open={open}
            className="lg:col-span-4 min-h-[175px] lg:min-h-[205px]" size="text-[32px]" ink="var(--bento-purple-val-alt)" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <BigCard id="groundedness" metric={m.groundedness} snapshot={snapshot} color="purple" on="neutral" open={open}
            className="min-h-[164px] lg:min-h-[185px]" size="text-[30px]" ink="var(--bento-purple-neutral-val)" />
          <Card id="replyLatency" color="purple" on="neutral" open={open} className="min-h-[164px] lg:min-h-[185px]">
            <MetricTitle metric="replyLatency" />
            <div className="mt-1"><ShowMetric id="replyLatency" metric={m.replyLatency} size="text-[22px]" /></div>
            {m.replyLatency?.series?.length ? <div className="mt-auto pt-3"><Spline series={m.replyLatency.series} color="purple" /></div> : null}
          </Card>
          <BigCard id="gapRate" metric={m.gapRate} snapshot={snapshot} color="purple" on="neutral" open={open}
            className="sm:col-span-2 lg:col-span-1 min-h-[164px] lg:min-h-[185px]" size="text-[30px]" ink="var(--bento-purple-neutral-val)" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <Card id="gaps" color="purple" open={open} className="md:col-span-8 !p-3 sm:!px-5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <MetricTitle metric="gaps" />
              <span className={`text-[11px] ${muted}`}>Unanswered queries</span>
            </div>
            {rankedValues(m.gaps?.rows, 'topics')}
          </Card>
          <BigCard id="cost" metric={m.cost} color="purple" open={open}
            className="md:col-span-4 !p-3 sm:!px-5" size="text-[25px]" />
        </div>
      </section>

      <section className="space-y-4">
        <SectionTitle title="WABA Operations" initial="W" color="green" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <WideChartCard id="webhookEvents" metric={m.webhookEvents} color="green" open={open}
            className="lg:col-span-8 min-h-[205px]" />
          <BigCard id="contacts" metric={m.contacts} snapshot={snapshot} color="green" open={open}
            className="lg:col-span-4 min-h-[175px] lg:min-h-[205px]" size="text-[32px]" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <GaugeCard id="delivery" color="green" metric={m.delivery} open={open} />
          <WideChartCard id="webhookLatency" metric={m.webhookLatency} color="green" on="neutral" open={open}
            className="lg:col-span-8 min-h-[200px] lg:min-h-[205px]" />
        </div>
      </section>
    </>
  );
}
export function MetricDetail({ selection, snapshot, close, analyze }: {
  selection: MetricSelection | null;
  snapshot: Snapshot;
  close: () => void;
  analyze: (keys: MetricKey[], rowLabel?: string) => void;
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
                {key !== 'attention' && key !== 'gaps' && (key === 'firstResponse' && metric
                  ? <div className="text-[16px]"><strong>{metric.primaryLabel ?? 'AI'} {duration(metric.value)}</strong>
                      {metric.secondary !== undefined && <span className="ml-3">Human {duration(metric.secondary)}</span>}
                      {comparison(metric.value, metric.previous) && <p className={secondaryClass}>{comparison(metric.value, metric.previous)} vs prior period</p>}
                    </div>
                  : <ShowMetric id={key} metric={metric} />)}
                {!selection.rowLabel && !metric && (key === 'attention' || key === 'gaps') && <EmptyMetric />}
                {selection.rowLabel ? (metric?.rows?.some(({ label }) => label === selection.rowLabel)
                  ? <Breakdown rows={metric.rows.filter(({ label }) => label === selection.rowLabel)} />
                  : <EmptyMetric />) : metric?.rows && <Breakdown rows={metric.rows} />}
                {metric?.series?.length ? <Breakdown rows={metric.series.flatMap(({ at, value }) => value === null ? [] : [{
                  label: dayLabel(at), value,
                  unit: key === 'replyLatency' || key === 'firstResponse' || key === 'webhookLatency' ? 'ms' : 'count',
                }])} /> : null}
              </section>;
            })}
          </div>
          <div className="border-t border-[var(--edge-control-subtle)] p-5">
            <button type="button" onClick={() => analyze(selection.keys, selection.rowLabel)}
              className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-lg bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] px-3 text-sm font-medium cursor-pointer">
              <Sparkles size={16} aria-hidden="true" /> Analyze with AI
            </button>
          </div>
        </div>
      )}
    </ResponsiveSheet>
  );
}
