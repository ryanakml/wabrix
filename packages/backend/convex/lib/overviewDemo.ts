import { DAY_MS, emptySnapshot, type Metric, type MetricKey, type Period } from './overviewContract.js';

export const OVERVIEW_PREVIEW_END = Date.UTC(2026, 10, 24);
const WINDOW = 30;
const INBOUND_SHAPE = [54, 60, 65, 71, 80, 86, 92, 100, 83];
const RAG_SHAPE = [66, 69, 64, 74, 84, 86, 89, 96, 72];
const WEBHOOK_SHAPE = [56, 62, 66, 73, 80, 86, 88, 97, 79];
const HANDOFF_SHAPE = [16, 22, 10, 17, 11, 25, 18, 21, 9];
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const mean = (values: number[]) => sum(values) / values.length;
const p95 = (values: number[]) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1]!;

function allocate(total: number, weights: number[]) {
  const weight = sum(weights);
  const raw = weights.map((value) => total * value / weight);
  const rounded = raw.map(Math.floor);
  const remaining = total - sum(rounded);
  raw.map((value, index) => ({ index, fraction: value - rounded[index]! }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index)
    .slice(0, remaining).forEach(({ index }) => { rounded[index] = rounded[index]! + 1; });
  return rounded;
}

function activity(current: number, previous: number, shape = INBOUND_SHAPE, historic = [0.91, 0.88, 0.82, 0.76]) {
  const totals = [current, previous, ...historic.map((factor) => Math.round(previous * factor))];
  return totals.reverse().flatMap((total) => allocate(total, shape).flatMap((value, index) => {
    const days = Math.floor((index + 1) * WINDOW / shape.length) - Math.floor(index * WINDOW / shape.length);
    return allocate(value, Array.from({ length: days }, () => 1));
  }));
}

function timedSamples(center: number, high: number, quantile: boolean, variation: number) {
  return Array.from({ length: 6 }, (_, block) => {
    const drift = 1 + (5 - block) * 0.045;
    const days = Array.from({ length: WINDOW }, (_, day) => {
      const wave = 1 + Math.cos((day % 11) * 0.83 + 0.3) * variation;
      return Array.from({ length: 20 }, (_, sample) => (sample < 2 ? high : center) * drift * wave);
    });
    const joined = days.flat();
    const target = drift * (quantile ? high : center);
    const ratio = target / (quantile ? p95(joined) : mean(joined));
    return days.map((samples) => samples.map((value) => value * ratio));
  }).flat();
}

const regions = [
  ['ID', activity(8400, 7100)], ['SG', activity(2600, 2200)], ['MY', activity(1900, 1600)],
  ['AU', activity(1100, 900)], ['US', activity(800, 700)],
] as const;
const sources = [
  ['store-sop.pdf', activity(3410, 2600, RAG_SHAPE)], ['shipping-policy.pdf', activity(2180, 1760, RAG_SHAPE)],
  ['foyer.app/faq', activity(1890, 1500, RAG_SHAPE)], ['wholesale-2026.md', activity(940, 860, RAG_SHAPE)],
  ['returns-sla.md', activity(520, 478, RAG_SHAPE)],
] as const;
const reasons = [
  ['Customer requested a person', activity(910, 980, HANDOFF_SHAPE)],
  ['Specialist required', activity(730, 760, HANDOFF_SHAPE)],
  ['Policy exception', activity(460, 500, HANDOFF_SHAPE)],
] as const;
const topics = [
  ['Refund policy', activity(48, 51)], ['Shipping', activity(36, 38)], ['Warranty', activity(21, 27)],
  ['Other topics (combined)', activity(351, 387)],
] as const;
const resolved = activity(12_400, 10_491);
const humanClosed = activity(1900, 2229);
const unresolved = activity(700, 780);
const grounded = activity(962, 933);
const ungrounded = activity(38, 50);
const knowledgeCovered = activity(11_544, 10_497);
const webhookPassed = activity(52_400, 47_500, WEBHOOK_SHAPE);
const webhookPending = activity(10, 15, WEBHOOK_SHAPE);
const delivered = activity(24_800, 23_615, WEBHOOK_SHAPE);
const outboundNotDelivered = activity(200, 335, WEBHOOK_SHAPE);
const voice = activity(1284, 976);
const contactAdds = [678, 545, 510, 420, 340, 713].flatMap((total) => allocate(total, Array(WINDOW).fill(1)));
const cents = activity(2480, 2260);
const aiResponse = timedSamples(4200, 5800, false, 0.19);
const humanResponse = timedSamples(138_000, 190_000, false, 0.22);
const modelBaseMs = (1600 * 20 - 2 * 3200) / 18;
const modelTimings = timedSamples(modelBaseMs, modelBaseMs, false, 0.2).map((samples) =>
  samples.map((value, index) => index < 2 ? 3200 : value));
// Normalizing each synthetic cohort keeps its headline and chart quantiles tied to the same timing samples.
const webhookTimings = timedSamples(32, 42, true, 0.065).map((samples, index) =>
  index < 150 ? samples.map((value) => value * 1.088) : samples);

export function demoSnapshot(days: Period, includeRecords = false) {
  const snapshot = emptySnapshot(days, OVERVIEW_PREVIEW_END);
  const currentStart = 6 * WINDOW - days;
  const previousStart = currentStart - days;
  const end = 6 * WINDOW;
  const now = (values: number[]) => sum(values.slice(currentStart, end));
  const prior = (values: number[]) => sum(values.slice(previousStart, currentStart));
  const combine = (groups: ReadonlyArray<readonly [string, number[]]>) =>
    Array.from({ length: end }, (_, index) => sum(groups.map(([, values]) => values[index] ?? 0)));
  const rows = (groups: ReadonlyArray<readonly [string, number[]]>) => groups.map(([label, values]) => ({ label, value: now(values) }));
  const chart = (bucketCount: number, aggregate: (from: number, to: number) => number) => {
    const buckets = Math.min(bucketCount, days);
    return Array.from({ length: buckets }, (_, index) => {
      const from = Math.floor(index * days / buckets);
      const to = Math.floor((index + 1) * days / buckets);
      return { at: snapshot.from + from * DAY_MS, value: aggregate(currentStart + from, currentStart + to) };
    });
  };
  const volumes = (values: number[]) => chart(9, (from, to) => sum(values.slice(from, to)));
  const timing = (group: number[][], from = currentStart, to = end) => group.slice(from, to).flat();
  const inbound = combine(regions);
  const handoffs = combine(reasons);
  const knowledge = combine(sources);
  const gaps = combine(topics);
  const resolvedCount = now(resolved);
  const completedCount = resolvedCount + now(humanClosed) + now(unresolved);
  const contacts = 6200 + sum(contactAdds);
  const cost = now(cents) / 100;
  const metrics: Record<MetricKey, Metric> = {
    attention: { value: 24, rows: [{ label: 'Awaiting reply', value: 24 }, { label: 'SLA breached', value: 6 }, { label: 'Failed messages', value: Math.min(3, now(outboundNotDelivered)) }] },
    inbound: {
      value: now(inbound), previous: prior(inbound), series: volumes(inbound), rows: rows(regions),
      ...(includeRecords ? { records: inbound.slice(currentStart, end).slice(-8).map((value, i, sampled) => ({
        at: snapshot.to - (sampled.length - i) * DAY_MS, value, label: "Daily inbound message count",
      })) } : {}),
    },
    resolution: {
      value: resolvedCount / completedCount * 100, numerator: resolvedCount, denominator: completedCount,
      previous: prior(resolved) / (prior(resolved) + prior(humanClosed) + prior(unresolved)) * 100,
      rows: [
        { label: 'AI-only resolved', value: resolvedCount }, { label: 'Human resolved', value: now(humanClosed) },
        { label: 'Unresolved', value: now(unresolved) },
      ],
    },
    resolved: { value: resolvedCount, previous: prior(resolved), denominator: completedCount },
    handoffs: { value: now(handoffs), previous: prior(handoffs), denominator: now(inbound), series: volumes(handoffs), rows: rows(reasons) },
    firstResponse: {
      value: mean(timing(aiResponse)), secondary: mean(timing(humanResponse)),
      series: chart(7, (from, to) => mean(timing(aiResponse, from, to))),
    },
    knowledgeReplies: { value: now(knowledge), previous: prior(knowledge), series: volumes(knowledge), rows: rows(sources) },
    voice: { value: now(voice), previous: prior(voice) },
    groundedness: { value: now(grounded) / (now(grounded) + now(ungrounded)) * 100, numerator: now(grounded), denominator: now(grounded) + now(ungrounded) },
    replyLatency: {
      value: mean(timing(modelTimings)), secondary: p95(timing(modelTimings)),
      series: chart(7, (from, to) => mean(timing(modelTimings, from, to))),
    },
    gapRate: { value: now(gaps) / (now(gaps) + now(knowledgeCovered)) * 100, numerator: now(gaps), denominator: now(gaps) + now(knowledgeCovered) },
    gaps: { value: now(gaps), rows: rows(topics) },
    cost: { value: cost, secondary: cost / resolvedCount },
    webhookEvents: { value: now(webhookPassed), denominator: now(webhookPassed) + now(webhookPending), series: volumes(webhookPassed) },
    contacts: { value: contacts, previous: contacts - now(contactAdds) },
    delivery: {
      value: now(delivered) / (now(delivered) + now(outboundNotDelivered)) * 100,
      numerator: now(delivered), denominator: now(delivered) + now(outboundNotDelivered),
    },
    webhookLatency: {
      value: p95(timing(webhookTimings)), previous: p95(timing(webhookTimings, previousStart, currentStart)),
      series: chart(9, (from, to) => p95(timing(webhookTimings, from, to))),
    },
  };
  return { ...snapshot, metrics };
}
