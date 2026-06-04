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
export type MetricRecord = { at: number; label: string; value?: number };
export type Metric = {
  value: number;
  previous?: number;
  numerator?: number;
  denominator?: number;
  secondary?: number;
  primaryLabel?: string;
  rows?: MetricRow[];
  series?: Point[];
  records?: MetricRecord[];
};
export type Snapshot = {
  from: number;
  to: number;
  metrics: Partial<Record<MetricKey, Metric>>;
};

export const emptySnapshot = (days: Period, now = Date.now()): Snapshot => {
  const to = Math.floor(now / DAY_MS) * DAY_MS;
  return { from: to - days * DAY_MS, to, metrics: {} };
};
