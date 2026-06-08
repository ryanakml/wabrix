import { DAY_MS, type Metric, type MetricKey, type MetricRow } from '@wabrix/backend/overview';
export * from '@wabrix/backend/overview';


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
