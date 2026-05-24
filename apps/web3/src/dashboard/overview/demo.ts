import { DAY_MS, emptySnapshot, type Metric, type MetricKey, type Period } from './metrics';

const DEMO_END = Date.UTC(2026, 10, 24);

export function demoSnapshot(days: Period) {
  const snapshot = emptySnapshot(days, DEMO_END);
  const scale = (value: number) => Math.round(value * days / 30);
  const rows = (values: [string, number][]) => values.map(([label, value]) => ({ label, value: scale(value) }));
  const series = (values: number[]) => values.map((value, index) => ({
    at: snapshot.from + Math.floor(index * days / values.length) * DAY_MS,
    value,
  }));
  const distribute = (total: number, weights: number[]) => {
    const sum = weights.reduce((a, b) => a + b, 0);
    let allocated = 0;
    return series(weights.map((weight, index) => {
      const value = index === weights.length - 1 ? total - allocated : Math.round(weight * total / sum);
      allocated += value;
      return value;
    }));
  };
  const eligible = scale(15_000);
  const resolved = scale(12_400);
  const handoffs = scale(2_100);
  const evaluated = scale(1000);
  const grounded = scale(962);
  const gaps = scale(456);
  const queries = scale(12_000);
  const webhooks = scale(52_400);
  const received = scale(52_410);
  const outbound = scale(25_000);
  const delivered = scale(24_800);
  const inbound = scale(14_800);
  const knowledge = scale(8940);
  const contacts = days === 30 ? 9406 : days === 7 ? 8950 : 12_634;
  const metrics: Record<MetricKey, Metric> = {
    attention: { value: 24, rows: [{ label: 'Awaiting reply', value: 24 }, { label: 'SLA breached', value: 6 }, { label: 'Failed messages', value: 3 }] },
    inbound: {
      value: inbound, previous: scale(12_500),
      series: distribute(inbound, [55, 60, 65, 79, 67, 86, 74, 100, 83].slice(0, Math.min(days, 9))),
      rows: rows([['ID', 8400], ['SG', 2600], ['MY', 1900], ['AU', 1100], ['US', 800]]),
    },
    resolution: { value: resolved / eligible * 100, numerator: resolved, denominator: eligible },
    resolved: { value: resolved, previous: scale(10_491), denominator: eligible },
    handoffs: {
      value: handoffs, denominator: eligible,
      series: distribute(handoffs, [14, 20, 11, 16, 12, 24, 16]),
      rows: rows([['Customer requested a person', 910], ['Specialist required', 730], ['Policy exception', 460]]),
    },
    firstResponse: { value: 4200, secondary: 138_000, series: series([5100, 4700, 4300, 4600, 3700, 4200, 4200]) },
    knowledgeReplies: {
      value: knowledge, previous: scale(7198),
      series: distribute(knowledge, [61, 65, 79, 71, 87, 92, 83, 100, 73].slice(0, Math.min(days, 9))),
      rows: rows([['store-sop.pdf', 3410], ['shipping-policy.pdf', 2180], ['foyer.app/faq', 1890], ['wholesale-2026.md', 940], ['returns-sla.md', 520]]),
    },
    voice: { value: scale(1284), previous: scale(976) },
    groundedness: { value: grounded / evaluated * 100, numerator: grounded, denominator: evaluated },
    replyLatency: { value: 1600, secondary: 3200, series: series([2200, 1710, 1930, 1510, 1610, 1550, 1600]) },
    gapRate: { value: gaps / queries * 100, numerator: gaps, denominator: queries },
    gaps: { value: gaps, rows: rows([['Refund policy', 48], ['Shipping', 36], ['Warranty', 21]]) },
    cost: { value: scale(2480) / 100, secondary: 0.002 },
    webhookEvents: {
      value: webhooks, denominator: received,
      series: distribute(webhooks, [59, 68, 66, 74, 81, 85, 89, 100, 88].slice(0, Math.min(days, 9))),
    },
    contacts: { value: contacts, previous: days === 30 ? 8693 : days === 7 ? 8861 : 8101 },
    delivery: { value: delivered / outbound * 100, numerator: delivered, denominator: outbound },
    webhookLatency: { value: 42, previous: 47.73, series: series([51, 43, 45, 44, 48, 44, 42]) },
  };
  return { ...snapshot, metrics };
}
