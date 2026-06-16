import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel.js";
import { internalMutation, internalQuery, query, type QueryCtx } from "./_generated/server.js";
import { findOrgMembership, requireOrgContext } from "./rbac.js";
import { firstCustomerMessage, hasSentReply, sentStates } from "./lib/overviewConversations.js";
import { DAY_MS as DAY, type MetricRow as Row, type Period, type Snapshot } from "./lib/overviewContract.js";
import { OVERVIEW_PREVIEW_END } from "./lib/overviewDemo.js";
import { requireLocalOverviewPreview } from "./dashboard.js";

export const overviewPeriod = v.union(v.literal(7), v.literal(30), v.literal(90));
export const overviewMetricName = v.union(
  v.literal("attention"), v.literal("inbound"), v.literal("resolution"), v.literal("resolved"),
  v.literal("handoffs"), v.literal("firstResponse"), v.literal("knowledgeReplies"), v.literal("voice"),
  v.literal("groundedness"), v.literal("replyLatency"), v.literal("gapRate"), v.literal("gaps"),
  v.literal("cost"), v.literal("webhookEvents"), v.literal("contacts"), v.literal("delivery"),
  v.literal("webhookLatency"),
);
type Metrics = Snapshot["metrics"];
type Range = { from: number; to: number; previousFrom: number; days: number; includeRecords: boolean };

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
    ...(range.includeRecords ? { records: relevant.slice(-8).map((day) => ({
      at: day.dayStart, value: day.count, label: "Daily inbound message count",
    })) } : {}),
  };
}

async function attentionCounts(ctx: QueryCtx, org: Id<"organizations">, now: number) {
  const orgRecord = await ctx.db.get(org);
  const sla = orgRecord?.overviewFirstResponseSlaMs;
  const open = await ctx.db.query("conversations")
    .withIndex("by_organizationId_and_status", (q) => q.eq("organizationId", org).eq("status", "open"))
    .take(OPEN_CHAT_LIMIT + 1);
  if (open.length > OPEN_CHAT_LIMIT) return undefined;

  let awaiting = 0;
  let breached = 0;
  for (const conversation of open) {
    const recentMessages = await ctx.db.query("messages")
      .withIndex("by_conversation_created_at", (q) =>
        q.eq("conversationId", conversation._id).gte("createdAt", conversation.lastInboundAt))
      .order("desc").take(51);
    if (recentMessages.length > 50) return undefined;
    const hasInbound = recentMessages.some((message) => message.role === "user" && message.source === "whatsapp_inbound");
    if (hasInbound && !recentMessages.some((message) =>
      (message.role === "agent" || message.role === "assistant") &&
      (sentStates as readonly string[]).includes(message.deliveryState))) awaiting += 1;

    if (sla !== undefined && conversation.firstReplySentAt === undefined &&
        !(await hasSentReply(ctx, conversation._id, "assistant")) &&
        !(await hasSentReply(ctx, conversation._id, "agent"))) {
      const first = await firstCustomerMessage(ctx, conversation._id);
      if (first && now - first.createdAt >= sla) breached += 1;
    }
  }
  return { awaiting, breached: sla === undefined ? undefined : breached };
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
      rows: [
        { label: "Received unique events", value: periods.current.length },
        { label: "Successfully processed", value: completed.length },
        { label: "Pending or ignored", value: periods.current.length - completed.length },
      ],
      series: bucketSeries(range, completed.map((event) => ({ at: event.receivedAt, value: 1 }))),
      ...(range.includeRecords ? { records: periods.current.slice(-8).map((event) => ({
        at: event.receivedAt, label: event.processingStatus,
      })) } : {}),
    },
    webhookLatency: completeTiming ? {
      value: latency,
      previous: previousTiming.length === previousProcessed.length ? p95(previousTiming.map((point) => point.value)) ?? undefined : undefined,
      rows: [{ label: "Timed events", value: currentTiming.length }],
      series: bucketSeries(range, currentTiming, p95),
      ...(range.includeRecords ? { records: currentTiming.slice(-8).map(({ at, value }) => ({
        at, value, label: "Webhook processing time (ms)",
      })) } : {}),
    } : undefined,
  };
}

function mean(values: number[]) {
  return values.length ? sum(values) / values.length : null;
}

function rankedRows(counts: Map<string, number>, limit = 5) {
  return [...counts].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
    .slice(0, limit).map(([label, value]) => ({ label, value }));
}

async function supportMetrics(ctx: QueryCtx, org: Id<"organizations">, range: Range): Promise<Metrics> {
  const [completed, handoffs, inbound, firstReplies] = await Promise.all([
    ctx.db.query("conversations").withIndex("by_organizationId_and_overviewCompletedAt", (q) =>
      q.eq("organizationId", org).gte("overviewCompletedAt", range.previousFrom).lt("overviewCompletedAt", range.to)).take(READ_LIMIT + 1),
    ctx.db.query("auditLogs").withIndex("by_orgId_and_action_and_createdAt", (q) =>
      q.eq("orgId", org).eq("action", "conversation_handoff_updated")
        .gte("createdAt", range.previousFrom).lt("createdAt", range.to)).take(READ_LIMIT + 1),
    ctx.db.query("messages").withIndex("by_organizationId_and_source_and_createdAt", (q) =>
      q.eq("organizationId", org).eq("source", "whatsapp_inbound")
        .gte("createdAt", range.previousFrom).lt("createdAt", range.to)).take(READ_LIMIT + 1),
    ctx.db.query("conversations").withIndex("by_organizationId_and_firstReplySentAt", (q) =>
      q.eq("organizationId", org).gte("firstReplySentAt", range.previousFrom).lt("firstReplySentAt", range.to)).take(READ_LIMIT + 1),
  ]);
  const metrics: Snapshot["metrics"] = {};
  if (completed.length <= READ_LIMIT) {
    const cohorts = split(completed, range, (doc) => doc.overviewCompletedAt ?? 0);
    const reviewed = (rows: typeof completed) => rows.length > 0 && rows.every((doc) => doc.overviewResolution !== undefined);
    const eligible = (rows: typeof completed) => rows.filter((doc) => doc.overviewResolution !== "excluded").length;
    const resolved = (rows: typeof completed) => rows.filter((doc) => doc.overviewResolution === "ai_only").length;
    if (reviewed(cohorts.current) && eligible(cohorts.current)) {
      const numerator = resolved(cohorts.current);
      const denominator = eligible(cohorts.current);
      const previous = reviewed(cohorts.previous) ? resolved(cohorts.previous) : undefined;
      const previousEligible = reviewed(cohorts.previous) ? eligible(cohorts.previous) : 0;
      metrics.resolution = {
        value: numerator / denominator * 100, numerator, denominator,
        previous: previous !== undefined && previousEligible ? previous / previousEligible * 100 : undefined,
      };
      const rows = [
        { label: "AI-only resolved", value: numerator },
        { label: "Human resolved", value: cohorts.current.filter((doc) => doc.overviewResolution === "human").length },
        { label: "Unresolved", value: cohorts.current.filter((doc) => doc.overviewResolution === "unresolved").length },
        { label: "Excluded", value: cohorts.current.length - denominator },
      ];
      metrics.resolution.rows = rows;
      if (range.includeRecords) metrics.resolution.records = cohorts.current.filter((doc) => doc.overviewResolution !== "excluded")
        .slice(-8).map((doc) => ({ at: doc.overviewCompletedAt!, label: doc.overviewResolution! }));
      metrics.resolved = { value: numerator, denominator, previous, rows };
    }
  }
  if (handoffs.length <= READ_LIMIT) {
    const periods = split(handoffs, range, (event) => event.createdAt);
    const inboundByPeriod = split(inbound, range, (message) => message.createdAt);
    const canFindCohorts = inbound.length <= READ_LIMIT;
    const idsFor = (messages: typeof inbound) => new Set<string>(messages.map((message) => message.conversationId));
    const currentChats = idsFor(inboundByPeriod.current);
    const previousChats = idsFor(inboundByPeriod.previous);
    function unique(rows: typeof handoffs, eligible: Set<string>) {
      const observed = new Map<string, { at: number; reason: string }>();
      for (const event of rows) {
        const { conversationId, handoffRequested, changed, reason } = event.details ?? {};
        if (typeof conversationId !== "string" || handoffRequested !== true || changed === false ||
            observed.has(conversationId) || (canFindCohorts && !eligible.has(conversationId))) continue;
        observed.set(conversationId, { at: event.createdAt, reason: typeof reason === "string" && reason ? reason : "Reason not recorded" });
      }
      return [...observed.values()];
    }
    const current = unique(periods.current, currentChats);
    const reasons = new Map<string, number>();
    for (const entry of current) reasons.set(entry.reason, (reasons.get(entry.reason) ?? 0) + 1);
    metrics.handoffs = {
      value: current.length,
      denominator: canFindCohorts ? currentChats.size : undefined,
      previous: unique(periods.previous, previousChats).length,
      rows: rankedRows(reasons),
      series: bucketSeries(range, current.map(({ at }) => ({ at, value: 1 }))),
    };
  }
  if (firstReplies.length <= READ_LIMIT) {
    const timing = firstReplies.flatMap((conversation) => conversation.firstReplyTiming && conversation.firstReplySentAt !== undefined
      ? [{ at: conversation.firstReplySentAt, value: conversation.firstReplyTiming.elapsedMs, actor: conversation.firstReplyTiming.actor }]
      : []);
    const periods = split(timing, range, (sample) => sample.at);
    const ai = periods.current.filter((sample) => sample.actor === "assistant");
    const human = periods.current.filter((sample) => sample.actor === "agent");
    const aiMean = mean(ai.map((sample) => sample.value));
    const humanMean = mean(human.map((sample) => sample.value));
    const value = aiMean ?? humanMean;
    const primary = aiMean !== null ? "assistant" : "agent";
    if (value !== null) metrics.firstResponse = {
      value,
      primaryLabel: primary === "assistant" ? "AI" : "Human",
      secondary: primary === "assistant" ? humanMean ?? undefined : undefined,
      previous: mean(periods.previous.filter((sample) => sample.actor === primary).map((sample) => sample.value)) ?? undefined,
      rows: [{ label: "AI first replies", value: ai.length }, { label: "Human first replies", value: human.length }],
      series: bucketSeries(range, primary === "assistant" ? ai : human, mean),
    };
  }
  return metrics;
}

async function automationMetrics(ctx: QueryCtx, org: Id<"organizations">, range: Range): Promise<Metrics> {
  const [replies, reviews] = await Promise.all([
    ctx.db.query("messages").withIndex("by_organizationId_and_source_and_createdAt", (q) =>
      q.eq("organizationId", org).eq("source", "bot_orchestrator")
        .gte("createdAt", range.previousFrom).lt("createdAt", range.to)).take(READ_LIMIT + 1),
    ctx.db.query("overviewKnowledgeReviews").withIndex("by_organizationId_and_messageAt", (q) =>
      q.eq("organizationId", org).gte("messageAt", range.previousFrom).lt("messageAt", range.to)).take(READ_LIMIT + 1),
  ]);
  const metrics: Snapshot["metrics"] = {};
  if (replies.length <= READ_LIMIT) {
    const cohorts = split(replies, range, (reply) => reply.createdAt);
    const timed = (rows: typeof replies) => rows.flatMap((reply) => reply.overviewAiReply
      ? [{ at: reply.createdAt, value: reply.overviewAiReply.latencyMs }] : []);
    const currentTiming = timed(cohorts.current);
    const value = mean(currentTiming.map((sample) => sample.value));
    if (value !== null) metrics.replyLatency = {
      value,
      secondary: p95(currentTiming.map((sample) => sample.value)) ?? undefined,
      previous: mean(timed(cohorts.previous).map((sample) => sample.value)) ?? undefined,
      rows: [{ label: "Timed AI replies", value: currentTiming.length }],
      series: bucketSeries(range, currentTiming, mean),
    };

    const sent = (rows: typeof replies) => rows.filter((reply) => (sentStates as readonly string[]).includes(reply.deliveryState));
    const assisted = (rows: typeof replies) => rows.filter((row) => row.overviewAiReply?.sourceIds.length);
    const currentSent = sent(cohorts.current);
    if (currentSent.length && currentSent.every((row) => row.overviewAiReply)) {
      const sourceCounts = new Map<Id<"knowledgeSources">, number>();
      const current = assisted(currentSent);
      for (const reply of current) {
        for (const sourceId of new Set(reply.overviewAiReply?.sourceIds)) sourceCounts.set(sourceId, (sourceCounts.get(sourceId) ?? 0) + 1);
      }
      const sources = [...sourceCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
      const rows = await Promise.all(sources.map(async ([id, count]) => ({
        label: (await ctx.db.get(id))?.title ?? "Removed source", value: count,
      })));
      metrics.knowledgeReplies = {
        value: current.length,
        previous: sent(cohorts.previous).every((row) => row.overviewAiReply) ? assisted(sent(cohorts.previous)).length : undefined,
        rows,
        series: bucketSeries(range, current.map((reply) => ({ at: reply.createdAt, value: 1 }))),
      };
    }
  }
  if (reviews.length <= READ_LIMIT) {
    const periods = split(reviews, range, (review) => review.messageAt);
    const groundedReviews = (rows: typeof reviews) => rows.filter((row) => row.groundednessPassed !== undefined);
    const knowledgeReviews = (rows: typeof reviews) => rows.filter((row) => row.knowledgeOutcome !== undefined);
    const grounded = groundedReviews(periods.current);
    const knowledge = knowledgeReviews(periods.current);
    if (grounded.length) {
      const numerator = grounded.filter((row) => row.groundednessPassed === true).length;
      metrics.groundedness = {
        value: numerator / grounded.length * 100, numerator, denominator: grounded.length,
        ...(range.includeRecords ? { records: grounded.slice(-8).map((review) => ({
          at: review.messageAt, label: review.groundednessPassed ? "Passed" : "Failed",
        })) } : {}),
      };
    }
    if (knowledge.length) {
      const topics = new Map<string, number>();
      const gaps = knowledge.filter((row) => row.knowledgeOutcome === "missing_knowledge");
      for (const { gapTopic } of gaps) {
        if (gapTopic) topics.set(gapTopic, (topics.get(gapTopic) ?? 0) + 1);
      }
      metrics.gapRate = {
        value: gaps.length / knowledge.length * 100, numerator: gaps.length, denominator: knowledge.length,
        ...(range.includeRecords ? { records: knowledge.slice(-8).map((review) => ({
          at: review.messageAt, label: review.knowledgeOutcome!,
        })) } : {}),
      };
      metrics.gaps = { value: gaps.length, rows: rankedRows(topics, 10) };
    }
  }
  return metrics;
}

async function operatingCost(ctx: QueryCtx, org: Id<"organizations">, range: Range) {
  const rows = await ctx.db.query("overviewOperatingCosts")
    .withIndex("by_organizationId_and_dayStart", (q) =>
      q.eq("organizationId", org).gte("dayStart", range.previousFrom).lt("dayStart", range.to))
    .take(2 * range.days);
  const { current, previous } = split(rows, range, (row) => row.dayStart);
  if (current.length !== range.days) return undefined;
  const total = (rows: typeof current) => sum(rows.map((row) => row.modelUsd + row.transcriptionUsd + row.retrievalUsd));
  return {
    value: total(current),
    previous: previous.length === range.days ? total(previous) : undefined,
    rows: [
      { label: "Model", value: sum(current.map((row) => row.modelUsd)), unit: "usd" as const },
      { label: "Transcription", value: sum(current.map((row) => row.transcriptionUsd)), unit: "usd" as const },
      { label: "Retrieval", value: sum(current.map((row) => row.retrievalUsd)), unit: "usd" as const },
    ],
  };
}

export async function readOverviewMetrics(
  ctx: QueryCtx,
  org: Id<"organizations">,
  days: Period,
  now: number,
  preview = false,
  includeRecords = false,
): Promise<Snapshot> {
  const to = Math.floor(now / DAY) * DAY;
  const from = to - days * DAY;
  const range = { from, to, previousFrom: from - days * DAY, days, includeRecords };
  const [inbound, contacts, voice, jobs, attention, webhooks, support, automation, cost] = await Promise.all([
    inboundMetric(ctx, org, range, !preview),
    ctx.db.query("whatsappContacts").withIndex("by_organizationId_and_createdAt", (q) =>
      q.eq("organizationId", org).lt("createdAt", to)).take(READ_LIMIT + 1),
    ctx.db.query("whatsappMedia").withIndex("by_org_created_at", (q) =>
      q.eq("organizationId", org).gte("createdAt", range.previousFrom).lt("createdAt", to)).take(READ_LIMIT + 1),
    ctx.db.query("outboundQueue").withIndex("by_org_created_at", (q) =>
      q.eq("organizationId", org).gte("createdAt", range.previousFrom).lt("createdAt", to)).take(READ_LIMIT + 1),
    attentionCounts(ctx, org, now),
    webhookMetrics(ctx, org, range),
    supportMetrics(ctx, org, range),
    automationMetrics(ctx, org, range),
    operatingCost(ctx, org, range),
  ]);
  const metrics: Snapshot["metrics"] = { inbound, ...webhooks, ...support, ...automation };
  if (cost) metrics.cost = {
    ...cost,
    secondary: support.resolved?.value ? cost.value / support.resolved.value : undefined,
  };
  if (contacts.length <= READ_LIMIT) {
    const unique = (rows: typeof contacts) => new Set(rows.map((row) => row.waId)).size;
    const value = unique(contacts);
    const previous = unique(contacts.filter((contact) => contact.createdAt < from));
    metrics.contacts = {
      value, previous,
      rows: [{ label: "Contacts at previous cutoff", value: previous }, { label: "New unique contacts", value: value - previous }],
    };
  }
  if (voice.length <= READ_LIMIT) {
    const notes = split(voice.filter((row) => row.mediaType === "audio" && row.transcriptStatus === "processed"), range, (row) => row.createdAt);
    const unique = (rows: typeof voice) => new Set(rows.map((row) => row.whatsappMessageId)).size;
    const value = unique(notes.current);
    const audio = unique(voice.filter((entry) => entry.mediaType === "audio" && entry.createdAt >= from));
    metrics.voice = {
      value, previous: unique(notes.previous),
      rows: [{ label: "Audio notes received", value: audio }, { label: "Successfully transcribed", value }],
    };
  }

  const rows: Row[] = [];
  if (attention) rows.push({ label: "Awaiting reply", value: attention.awaiting });
  if (attention?.breached !== undefined) rows.push({ label: "SLA breached", value: attention.breached });
  if (jobs.length <= READ_LIMIT) {
    let missingMessage = false;
    const observed = new Map<Id<"whatsappMessages">, { at: number; status: Doc<"whatsappMessages">["transportStatus"]; delivered: boolean }>();
    for (const job of jobs) {
      if (!job.attemptCount || observed.has(job.whatsappMessageId)) continue;
      const message = await ctx.db.get(job.whatsappMessageId);
      if (message) observed.set(job.whatsappMessageId, {
        at: job.createdAt,
        status: message.transportStatus,
        delivered: message.firstDeliveredAt !== undefined || message.transportStatus === "delivered" || message.transportStatus === "read",
      });
      else missingMessage = true;
    }
    const delivery = split([...observed.values()], range, (entry) => entry.at);
    const delivered = (entries: typeof delivery.current) => entries.filter((entry) => entry.delivered).length;
    const num = delivered(delivery.current);
    const den = delivery.current.length;
    if (!missingMessage && den) {
      metrics.delivery = {
        value: num / den * 100, numerator: num, denominator: den,
        previous: delivery.previous.length ? delivered(delivery.previous) / delivery.previous.length * 100 : undefined,
        rows: [{ label: "Delivered or read", value: num }, { label: "Other attempted outbound", value: den - num }],
      };
    }
    if (!missingMessage) rows.push({ label: "Failed messages", value: delivery.current.filter((entry) => entry.status === "failed" && !entry.delivered).length });
  }
  if (rows.length) metrics.attention = { value: attention?.awaiting ?? 0, rows };

  return { from, to, metrics };
}

const demoPreferenceIdentity = { clerkOrgId: v.string(), clerkUserId: v.string() };

export const getDemoPreference = query({
  args: demoPreferenceIdentity,
  handler: async (ctx, expected) => {
    try {
      const access = await requireOrgContext(ctx);
      return access.clerkOrgId === expected.clerkOrgId &&
        access.clerkUserId === expected.clerkUserId && access.overviewDemoEnabled === true;
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Unauthorized:")) return false;
      throw error;
    }
  },
});

export const setDemoPreference = internalMutation({
  args: { ...demoPreferenceIdentity, enabled: v.boolean() },
  handler: async (ctx, { clerkOrgId, clerkUserId, enabled }) => {
    const membership = await findOrgMembership(ctx, clerkUserId, clerkOrgId);
    if (!membership) throw new Error("Cannot set a demo preference without a synced workspace membership.");
    if (membership.overviewDemoEnabled !== enabled) {
      await ctx.db.patch(membership._id, { overviewDemoEnabled: enabled });
    }
    return enabled;
  },
});

export const get = query({
  args: { days: overviewPeriod },
  handler: async (ctx, { days }) => {
    const access = await requireOrgContext(ctx);
    return { ...await readOverviewMetrics(ctx, access.organizationId, days, Date.now()), clerkOrgId: access.clerkOrgId };
  },
});

export async function readSeededOverview(ctx: QueryCtx, days: Period, includeRecords = false) {
  requireLocalOverviewPreview();
  const org = await ctx.db.query("organizations")
    .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", "flowdesk-overview-local-preview")).unique();
  return org ? readOverviewMetrics(ctx, org._id, days, OVERVIEW_PREVIEW_END, true, includeRecords) : null;
}

export const getPreview = query({
  args: { days: overviewPeriod },
  handler: async (ctx, { days }) => readSeededOverview(ctx, days),
});

function presentAnalysis({ _id, question, answer, from, to, createdAt }: Doc<"overviewAnalysisSessions">) {
  return { id: _id, question, answer, from, to, createdAt };
}

export const getRecentAnalysis = query({
  args: {},
  handler: async (ctx) => {
    const access = await requireOrgContext(ctx);
    const rows = await ctx.db.query("overviewAnalysisSessions")
      .withIndex("by_organizationId_and_userId_and_createdAt", (q) =>
        q.eq("organizationId", access.organizationId).eq("userId", access.userId))
      .order("desc").take(5);
    return { clerkOrgId: access.clerkOrgId, chats: rows.map(presentAnalysis) };
  },
});

export const getAnalysisContext = internalQuery({
  args: { days: overviewPeriod },
  handler: async (ctx, { days }) => {
    const access = await requireOrgContext(ctx);
    return {
      orgId: access.organizationId,
      snapshot: await readOverviewMetrics(ctx, access.organizationId, days, Date.now()),
    };
  },
});

export const saveAnalysis = internalMutation({
  args: {
    organizationId: v.id("organizations"), question: v.string(), answer: v.string(),
    from: v.number(), to: v.number(),
  },
  handler: async (ctx, args) => {
    const access = await requireOrgContext(ctx);
    if (args.organizationId !== access.organizationId) throw new Error("Active workspace changed.");
    const createdAt = Date.now();
    const id = await ctx.db.insert("overviewAnalysisSessions", { ...args, userId: access.userId, createdAt });
    return { id, question: args.question, answer: args.answer, from: args.from, to: args.to, createdAt };
  },
});
