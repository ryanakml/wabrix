import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel.js";
import { query, type QueryCtx } from "./_generated/server.js";
import { requireOrgContext } from "./rbac.js";
import { requireLocalOverviewPreview } from "./dashboard.js";

export const overviewPeriod = v.union(v.literal(7), v.literal(30), v.literal(90));
export const overviewMetricName = v.union(
  v.literal("attention"), v.literal("inbound"), v.literal("resolution"), v.literal("resolved"),
  v.literal("handoffs"), v.literal("firstResponse"), v.literal("knowledgeReplies"), v.literal("voice"),
  v.literal("groundedness"), v.literal("replyLatency"), v.literal("gapRate"), v.literal("gaps"),
  v.literal("cost"), v.literal("webhookEvents"), v.literal("contacts"), v.literal("delivery"),
  v.literal("webhookLatency"),
);
type MetricName = typeof overviewMetricName.type;
type Row = { label: string; value: number; unit?: "count" | "percent" | "ms" | "usd" };
type Metric = {
  value: number;
  previous?: number;
  numerator?: number;
  denominator?: number;
  secondary?: number;
  rows?: Row[];
  series?: Array<{ at: number; value: number | null }>;
};
type Range = { from: number; to: number; previousFrom: number; days: number };
type Metrics = Partial<Record<MetricName, Metric>>;

const DAY = 86_400_000;
const READ_LIMIT = 600;
const OPEN_CHAT_LIMIT = 100;

function monthStart(at: number, offset = 0) {
  const date = new Date(at);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1);
}

function bucketSeries(
  range: Range,
  samples: Array<{ at: number; value: number }>,
  aggregate: (values: number[]) => number | null = sum,
) {
  const width = Math.ceil(range.days / 9) * DAY;
  const buckets = Array.from({ length: Math.ceil(range.days * DAY / width) }, () => [] as number[]);
  for (const sample of samples) {
    const bucket = Math.floor((sample.at - range.from) / width);
    buckets[bucket]?.push(sample.value);
  }
  return buckets.map((bucket, index) => ({ at: range.from + index * width, value: aggregate(bucket) }));
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

export function p95(values: number[]) {
  if (!values.length) return null;
  const ascending = [...values].sort((a, b) => a - b);
  return ascending[Math.ceil(ascending.length * 0.95) - 1] ?? null;
}

function split<T>(records: T[], range: Range, getDate: (record: T) => number) {
  return {
    current: records.filter((record) => getDate(record) >= range.from),
    previous: records.filter((record) => getDate(record) < range.from),
  };
}

async function inboundMetric(ctx: QueryCtx, org: Id<"organizations">, range: Range, includeLegacy = true) {
  const earliestMonth = monthStart(range.previousFrom);
  const afterLatestMonth = monthStart(range.to - 1, 1);
  const [days, months] = await Promise.all([
    ctx.db.query("inboundDailyCounts")
      .withIndex("by_organizationId_and_dayStart", (q) =>
        q.eq("organizationId", org).gte("dayStart", earliestMonth).lt("dayStart", afterLatestMonth))
      .take(250),
    ctx.db.query("usageCounters")
      .withIndex("by_org_period_start", (q) =>
        q.eq("organizationId", org).gte("periodStart", earliestMonth).lt("periodStart", afterLatestMonth))
      .take(9),
  ]);
  const monthCoverage = (from: number, to: number) => {
    for (let at = monthStart(from); at < to; at = monthStart(at, 1)) {
      const next = monthStart(at, 1);
      const count = sum(days.filter((day) => day.dayStart >= at && day.dayStart < next).map((day) => day.count));
      if ((months.find((month) => month.periodStart === at)?.inboundMessageCount ?? 0) !== count) return false;
    }
    return true;
  };

  if (!monthCoverage(range.from, range.to) && includeLegacy) return undefined;

  const relevant = days.filter((day) => day.dayStart >= range.from && day.dayStart < range.to);
  const value = sum(relevant.map((day) => day.count));
  const regions = new Map<string, number>();
  const hasRegions = relevant.every((day) => {
    const entries = Object.entries(day.byCountry ?? {});
    for (const [key, count] of entries) regions.set(key, (regions.get(key) ?? 0) + count);
    return sum(entries.map(([, count]) => count)) === day.count;
  });
  return {
    value,
    previous: monthCoverage(range.previousFrom, range.from)
      ? sum(days.filter((day) => day.dayStart >= range.previousFrom && day.dayStart < range.from).map((day) => day.count))
      : undefined,
    rows: hasRegions ? [...regions]
      .sort(([a, aCount], [b, bCount]) => bCount - aCount || a.localeCompare(b))
      .slice(0, 5)
      .map(([label, value]) => ({ label: label === "ZZ" ? "Unknown" : label, value })) : undefined,
    series: bucketSeries(range, relevant.map((day) => ({ at: day.dayStart, value: day.count }))),
  };
}

async function attentionCounts(ctx: QueryCtx, org: Id<"organizations">) {
  const open = await ctx.db.query("conversations")
    .withIndex("by_organizationId_and_status", (q) => q.eq("organizationId", org).eq("status", "open"))
    .take(OPEN_CHAT_LIMIT + 1);
  if (open.length > OPEN_CHAT_LIMIT) return undefined;

  let awaiting = 0;
  for (const conversation of open) {
    const lastReply = await ctx.db.query("messages")
      .withIndex("by_conversation_created_at", (q) =>
        q.eq("conversationId", conversation._id).gte("createdAt", conversation.lastInboundAt))
      .order("desc").take(51);
    if (lastReply.length > 50) return undefined;
    if (!lastReply.some((message) =>
      (message.role === "agent" || message.role === "assistant") &&
      ["sent", "delivered", "read"].includes(message.deliveryState))) awaiting += 1;
  }
  return awaiting;
}

const processed = new Set<Doc<"whatsappWebhookEvents">["processingStatus"]>([
  "normalized", "normalized_media_queued", "status_processed", "template_processed", "lifecycle_processed",
]);

async function webhookMetrics(ctx: QueryCtx, org: Id<"organizations">, range: Range): Promise<Metrics> {
  const page = await ctx.db.query("whatsappWebhookEvents")
    .withIndex("by_org_received_at", (q) =>
      q.eq("organizationId", org).gte("receivedAt", range.previousFrom).lt("receivedAt", range.to))
    .paginate({ cursor: null, numItems: READ_LIMIT + 1, maximumBytesRead: 2_000_000 });
  if (!page.isDone || page.page.length > READ_LIMIT) return {};

  const periods = split(page.page, range, (event) => event.receivedAt);
  const completed = periods.current.filter((event) => processed.has(event.processingStatus));
  const timings = (events: typeof completed) => events.flatMap((event) =>
    processed.has(event.processingStatus) && event.normalizedAt !== undefined && event.normalizedAt >= event.receivedAt
      ? [{ at: event.receivedAt, value: event.normalizedAt - event.receivedAt }]
      : [],
  );
  const currentTiming = timings(periods.current);
  const previousTiming = timings(periods.previous);
  const previousProcessed = periods.previous.filter((event) => processed.has(event.processingStatus));
  const latency = p95(currentTiming.map((point) => point.value));
  const completeTiming = latency !== null && currentTiming.length === completed.length;
  return {
    webhookEvents: {
      value: completed.length,
      previous: previousProcessed.length,
      denominator: periods.current.length,
      series: bucketSeries(range, completed.map((event) => ({ at: event.receivedAt, value: 1 }))),
    },
    webhookLatency: completeTiming ? {
      value: latency,
      previous: previousTiming.length === previousProcessed.length ? p95(previousTiming.map((point) => point.value)) ?? undefined : undefined,
      rows: [{ label: "Timed events", value: currentTiming.length }],
      series: bucketSeries(range, currentTiming, p95),
    } : undefined,
  };
}

export async function readOverviewMetrics(
  ctx: QueryCtx,
  org: Id<"organizations">,
  days: 7 | 30 | 90,
  now: number,
  preview = false,
) {
  const to = Math.floor(now / DAY) * DAY;
  const from = to - days * DAY;
  const range = { from, to, previousFrom: from - days * DAY, days };
  const [inbound, contacts, voice, jobs, awaiting, webhooks] = await Promise.all([
    inboundMetric(ctx, org, range, !preview),
    ctx.db.query("whatsappContacts").withIndex("by_organizationId_and_createdAt", (q) =>
      q.eq("organizationId", org).lt("createdAt", to)).take(READ_LIMIT + 1),
    ctx.db.query("whatsappMedia").withIndex("by_org_created_at", (q) =>
      q.eq("organizationId", org).gte("createdAt", range.previousFrom).lt("createdAt", to)).take(READ_LIMIT + 1),
    ctx.db.query("outboundQueue").withIndex("by_org_created_at", (q) =>
      q.eq("organizationId", org).gte("createdAt", range.previousFrom).lt("createdAt", to)).take(READ_LIMIT + 1),
    attentionCounts(ctx, org),
    webhookMetrics(ctx, org, range),
  ]);
  const metrics: Metrics = { inbound, ...webhooks };
  if (contacts.length <= READ_LIMIT) {
    const unique = (rows: typeof contacts) => new Set(rows.map((row) => row.waId)).size;
    metrics.contacts = { value: unique(contacts), previous: unique(contacts.filter((contact) => contact.createdAt < from)) };
  }
  if (voice.length <= READ_LIMIT) {
    const notes = split(voice.filter((row) => row.mediaType === "audio" && row.transcriptStatus === "processed"), range, (row) => row.createdAt);
    const unique = (rows: typeof voice) => new Set(rows.map((row) => row.whatsappMessageId)).size;
    metrics.voice = { value: unique(notes.current), previous: unique(notes.previous) };
  }

  const rows: Row[] = [];
  if (awaiting !== undefined) rows.push({ label: "Awaiting reply", value: awaiting });
  if (jobs.length <= READ_LIMIT) {
    let missingMessage = false;
    const observed = new Map<Id<"whatsappMessages">, { at: number; status: Doc<"whatsappMessages">["transportStatus"] }>();
    for (const job of jobs) {
      if (!job.attemptCount || observed.has(job.whatsappMessageId)) continue;
      const message = await ctx.db.get(job.whatsappMessageId);
      if (message) observed.set(job.whatsappMessageId, { at: job.createdAt, status: message.transportStatus });
      else missingMessage = true;
    }
    const delivery = split([...observed.values()], range, (entry) => entry.at);
    const delivered = (entries: typeof delivery.current) => entries.filter((entry) => entry.status === "delivered" || entry.status === "read").length;
    const num = delivered(delivery.current);
    const den = delivery.current.length;
    if (!missingMessage && den) {
      metrics.delivery = {
        value: num / den * 100, numerator: num, denominator: den,
        previous: delivery.previous.length ? delivered(delivery.previous) / delivery.previous.length * 100 : undefined,
        rows: [{ label: "Delivered or read", value: num }, { label: "Other attempted outbound", value: den - num }],
      };
    }
    if (!missingMessage) rows.push({ label: "Failed messages", value: delivery.current.filter((entry) => entry.status === "failed").length });
  }
  if (rows.length) metrics.attention = { value: awaiting ?? 0, rows };

  return { from, to, metrics };
}

export const get = query({
  args: { days: overviewPeriod },
  handler: async (ctx, { days }) => {
    const access = await requireOrgContext(ctx);
    return { ...await readOverviewMetrics(ctx, access.organizationId, days, Date.now()), clerkOrgId: access.clerkOrgId };
  },
});

export const getPreview = query({
  args: { days: overviewPeriod },
  handler: async (ctx, { days }) => {
    requireLocalOverviewPreview();
    const org = await ctx.db.query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", "flowdesk-overview-local-preview")).unique();
    return org ? readOverviewMetrics(ctx, org._id, days, Date.UTC(2026, 10, 24), true) : null;
  },
});
