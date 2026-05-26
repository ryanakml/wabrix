export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];
export const DAY_MS = 86_400_000;

export const DEFINITIONS = {
  attention: ['Needs Attention', 'Open chats awaiting a reply, overdue first replies under workspace SLA rules, and failed outbound messages.'],
  inbound: ['Inbound Messages', 'Unique incoming WhatsApp message IDs. Country uses the numbering region of the sender’s phone number.'],
  resolution: ['AI Resolution Rate', 'Verified AI-only resolutions divided by eligible completed conversations. Inactivity never counts as a resolution.'],
  resolved: ['AI Resolved Chats', 'Eligible conversations with a recorded, verified AI-only resolution.'],
  handoffs: ['Human Handoffs', 'Unique eligible conversations escalated to a human. A conversation with multiple escalations counts once.'],
  firstResponse: ['First Response Time', 'Time from the first customer message to the first sent reply, grouped by whether AI or a human sent it.'],
  knowledgeReplies: ['Knowledge-Assisted Replies', 'Unique AI replies that used retrieved sources. Each source counts once per reply.'],
  voice: ['Voice Notes Transcribed', 'Unique incoming audio messages with a successful transcription.'],
  groundedness: ['Groundedness Score', 'Share of evaluated replies that pass an evidence check against their sources.'],
  replyLatency: ['AI Reply Latency', 'Mean and 95th percentile of measured AI request-to-response durations.'],
  gapRate: ['Knowledge Gap Rate', 'Evaluated questions left unanswered because the knowledge base lacked the needed information.'],
  gaps: ['Knowledge Gaps', 'Questions grouped by topic after an evaluation finds insufficient knowledge.'],
  cost: ['AI Operating Cost', 'Recorded model, transcription and retrieval costs. Cost per resolution uses verified AI-only resolutions.'],
  webhookEvents: ['Webhook Events Processed', 'Unique persisted webhook events successfully processed out of unique events received.'],
  contacts: ['WhatsApp Contacts', 'Unique contacts known to the workspace at the end of the period. Growth compares with the previous snapshot.'],
  delivery: ['Message Delivery Rate', 'Unique outbound messages with delivered or read status divided by outbound messages attempted in the period.'],
  webhookLatency: ['P95 Webhook Processing Latency', '95th percentile time from webhook receipt to completed internal processing.'],
} as const;

export type MetricKey = keyof typeof DEFINITIONS;
export type MetricRow = { label: string; value: number; unit?: 'count' | 'percent' | 'ms' | 'usd' };
export type Point = { at: number; value: number | null };
export type Metric = {
  value: number;
  previous?: number;
  numerator?: number;
  denominator?: number;
  secondary?: number;
  primaryLabel?: string;
  rows?: MetricRow[];
  series?: Point[];
};
export type Snapshot = {
  from: number;
  to: number;
  metrics: Partial<Record<MetricKey, Metric>>;
};
export type AnalysisSession = { id: string; question: string; answer: string; createdAt: number; from: number; to: number };

type Report = { title: string; metrics: MetricKey[] };
export const REPORTS: Report[] = [
  { title: 'WABA operations digest', metrics: ['webhookEvents', 'delivery', 'webhookLatency'] },
  { title: 'AI resolutions & handoffs', metrics: ['resolution', 'handoffs', 'firstResponse'] },
  { title: 'Knowledge performance', metrics: ['knowledgeReplies', 'groundedness', 'gaps'] },
];

const numbers = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export const count = (value: number) => numbers.format(value);
export const dayLabel = (timestamp: number) => shortDate.format(timestamp);
export const percent = (value: number, digits = 1) => `${Number(value.toFixed(digits))}%`;
export function duration(ms: number) {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) return `${Number((ms / 1000).toFixed(1))}s`;
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}
export const periodLabel = (from: number, to: number) => `${dayLabel(from)} – ${dayLabel(to - DAY_MS)} · UTC`;
export const emptySnapshot = (days: Period, now = Date.now()): Snapshot => {
  const to = Math.floor(now / DAY_MS) * DAY_MS;
  return { from: to - days * DAY_MS, to, metrics: {} };
};
export function metricValue(key: MetricKey, value: number, detailed = false) {
  switch (key) {
    case 'resolution':
    case 'groundedness':
    case 'gapRate':
    case 'delivery':
      return percent(value);
    case 'replyLatency':
    case 'firstResponse':
    case 'webhookLatency':
      return duration(value);
    case 'cost':
      return usd.format(value);
    case 'inbound':
    case 'resolved':
    case 'webhookEvents':
      return detailed ? count(value) : compact.format(value);
    default:
      return count(value);
  }
}

export function breakdownValue(row: MetricRow) {
  if (row.unit === 'ms') return duration(row.value);
  if (row.unit === 'percent') return percent(row.value, 2);
  if (row.unit === 'usd') return `$${row.value.toFixed(row.value < 0.01 ? 3 : 2)}`;
  return count(row.value);
}

export function comparison(current: number, previous: number | undefined) {
  if (previous === undefined || previous === 0) return undefined;
  const change = (current - previous) / previous * 100;
  if (Math.abs(change) < 0.05) return '0%';
  return `${change > 0 ? '↑' : '↓'} ${percent(Math.abs(change))}`;
}

export function metricSubtitle(key: MetricKey, metric: Metric) {
  const fraction = metric.numerator !== undefined && metric.denominator !== undefined
    ? `${count(metric.numerator)} / ${count(metric.denominator)}` : undefined;
  switch (key) {
    case 'resolved':
      return metric.denominator !== undefined ? `${count(metric.denominator)} eligible completions` : undefined;
    case 'handoffs':
      return metric.denominator ? `${percent(metric.value / metric.denominator * 100)} of eligible chats` : undefined;
    case 'groundedness':
      return fraction && `${fraction} evaluated`;
    case 'replyLatency':
      return metric.secondary !== undefined ? `P95 ${duration(metric.secondary)}` : undefined;
    case 'firstResponse':
      return metric.secondary !== undefined ? `Human ${duration(metric.secondary)}` : undefined;
    case 'webhookEvents':
      return metric.denominator ? `${percent(metric.value / metric.denominator * 100, 2)} success` : undefined;
    case 'cost':
      return metric.secondary !== undefined ? `$${metric.secondary.toFixed(3)} per AI resolution` : undefined;
    default:
      return fraction;
  }
}
