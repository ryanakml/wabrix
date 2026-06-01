import { internalMutation, query } from "./_generated/server.js";
import type { QueryCtx } from "./_generated/server.js";
import { requireOrgContext } from "./rbac.js";
import type { Doc, Id } from "./_generated/dataModel.js";

const UTC_DAY_MS = 86_400_000;
const PREVIEW_WORKSPACE = "flowdesk-overview-local-preview";
const PREVIEW_AS_OF = Date.UTC(2026, 10, 23, 12);

function startOfUtcMonth(timestamp: number) {
  const date = new Date(timestamp);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

function shiftUtcMonth(timestamp: number, delta: number) {
  const date = new Date(timestamp);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1);
}

function buildMonthStarts(count: number, now: number) {
  const currentMonthStart = startOfUtcMonth(now);
  return Array.from({ length: count }, (_, index) =>
    shiftUtcMonth(currentMonthStart, index - (count - 1)),
  );
}

function formatMonthLabel(
  timestamp: number,
  format: "short" | "long" = "long",
) {
  return new Intl.DateTimeFormat("en-US", {
    month: format,
    timeZone: "UTC",
  }).format(new Date(timestamp));
}

function formatMonthYearLabel(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(timestamp));
}

function calculateTrendPercent(current: number, previous: number) {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function getCounterCount(
  counter: Doc<"usageCounters"> | null | undefined,
  field: keyof Doc<"usageCounters">,
) {
  const value = counter?.[field];
  return typeof value === "number" ? value : 0;
}

export const getOverviewSummaryState = query({
  args: {},
  handler: async (ctx) => {
    const access = await requireOrgContext(ctx);
    const now = Date.now();

    const monthStarts = buildMonthStarts(2, now);
    const previousMonthStart = monthStarts[0] ?? shiftUtcMonth(now, -1);
    const currentMonthStart = monthStarts[1] ?? startOfUtcMonth(now);

    const usageCounters = await ctx.db
      .query("usageCounters")
      .withIndex("by_org_period_start", (q) =>
        q.eq("organizationId", access.organizationId),
      )
      .order("desc")
      .take(2);

    const currentCounter =
      usageCounters.find((c) => c.periodStart === currentMonthStart) ?? null;
    const previousCounter =
      usageCounters.find((c) => c.periodStart === previousMonthStart) ?? null;

    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_org_last_message_at", (q) =>
        q.eq("organizationId", access.organizationId),
      )
      .collect();

    const activeConversationsCurrent = conversations.filter(
      (c) => c.status === "open",
    ).length;
    // We don't have historical active conversations state, so we just use current for both
    const activeConversationsPrevious = activeConversationsCurrent;

    const needsAttentionCurrent = conversations.filter(
      (c) => c.handoffRequested,
    ).length;
    const needsAttentionPrevious = needsAttentionCurrent;

    const messagesProcessedCurrent =
      getCounterCount(currentCounter, "inboundMessageCount") +
      getCounterCount(currentCounter, "outboundMessageCount");
    const messagesProcessedPrevious =
      getCounterCount(previousCounter, "inboundMessageCount") +
      getCounterCount(previousCounter, "outboundMessageCount");

    const aiCostCurrent = getCounterCount(currentCounter, "aiEstimatedCostUsd");
    const aiCostPrevious = getCounterCount(
      previousCounter,
      "aiEstimatedCostUsd",
    );

    return {
      currentPeriodLabel: formatMonthYearLabel(currentMonthStart),
      comparisonPeriodLabel: formatMonthYearLabel(previousMonthStart),
      activeConversations: {
        value: activeConversationsCurrent,
        changePercent: calculateTrendPercent(
          activeConversationsCurrent,
          activeConversationsPrevious,
        ),
      },
      needsAttention: {
        value: needsAttentionCurrent,
        changePercent: calculateTrendPercent(
          needsAttentionCurrent,
          needsAttentionPrevious,
        ),
      },
      messagesProcessed: {
        value: messagesProcessedCurrent,
        changePercent: calculateTrendPercent(
          messagesProcessedCurrent,
          messagesProcessedPrevious,
        ),
      },
      aiCostEstimator: {
        value: aiCostCurrent,
        currency: "USD",
        changePercent: calculateTrendPercent(aiCostCurrent, aiCostPrevious),
      },
    };
  },
});

export const getOverviewAreaChartState = query({
  args: {},
  handler: async (ctx) => {
    const access = await requireOrgContext(ctx);
    const now = Date.now();
    const monthStarts = buildMonthStarts(12, now);
    const earliestMonthStart = monthStarts[0] ?? startOfUtcMonth(now);

    const counters = await ctx.db
      .query("usageCounters")
      .withIndex("by_org_period_start", (q) =>
        q.eq("organizationId", access.organizationId),
      )
      .order("desc")
      .take(12);

    const validCounters = counters.filter(
      (counter) => counter.periodStart >= earliestMonthStart,
    );
    const counterMap = new Map(validCounters.map((c) => [c.periodStart, c]));

    const series = monthStarts.map((monthStart) => {
      const counter = counterMap.get(monthStart) ?? null;
      return {
        month: formatMonthLabel(monthStart),
        inbound: getCounterCount(counter, "inboundMessageCount"),
        outbound: getCounterCount(counter, "outboundMessageCount"),
      };
    });

    const currentPoint = series[series.length - 1] ?? {
      inbound: 0,
      outbound: 0,
    };
    const previousPoint = series[series.length - 2] ?? {
      inbound: 0,
      outbound: 0,
    };

    return {
      trendPercent: calculateTrendPercent(
        currentPoint.inbound + currentPoint.outbound,
        previousPoint.inbound + previousPoint.outbound,
      ),
      series,
    };
  },
});

async function readOverviewInbound(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  now: number,
) {
  const currentStart = startOfUtcMonth(now);
  const previousStart = shiftUtcMonth(now, -1);
  const nextStart = shiftUtcMonth(now, 1);
  const monthStarts = buildMonthStarts(9, now);
  const [months, days] = await Promise.all([
    ctx.db
      .query("usageCounters")
      .withIndex("by_org_period_start", (q) =>
        q.eq("organizationId", organizationId)
          .gte("periodStart", monthStarts[0] ?? currentStart)
          .lt("periodStart", nextStart),
      )
      .take(9),
    ctx.db
      .query("inboundDailyCounts")
      .withIndex("by_organizationId_and_dayStart", (q) =>
        q.eq("organizationId", organizationId)
          .gte("dayStart", previousStart)
          .lt("dayStart", nextStart),
      )
      .take(62),
  ]);

  const monthlyCounters = new Map(months.map((month) => [month.periodStart, month]));
  const currentCounter = monthlyCounters.get(currentStart);
  const current = currentCounter?.inboundMessageCount ?? 0;
  const previous = monthlyCounters.get(previousStart)?.inboundMessageCount ?? 0;
  const countryEntries = Object.entries(currentCounter?.inboundByCountry ?? {});
  const countryTotal = countryEntries.reduce((sum, [, count]) => sum + count, 0);
  const sumDays = (start: number, end: number) => days
    .filter((day) => day.dayStart >= start && day.dayStart < end)
    .reduce((sum, day) => sum + day.count, 0);
  const elapsedDays = Math.min(
    Math.floor((now - currentStart) / UTC_DAY_MS),
    (currentStart - previousStart) / UTC_DAY_MS,
  );
  const comparableDuration = elapsedDays * UTC_DAY_MS;
  const previousComparable = sumDays(previousStart, previousStart + comparableDuration);
  const hasCoverage = sumDays(currentStart, nextStart) === current &&
    sumDays(previousStart, currentStart) === previous;

  return {
    total: current,
    countries: countryTotal === current
      ? countryEntries
        .filter(([, count]) => count > 0)
        .sort(([countryA, countA], [countryB, countB]) =>
          countB - countA || countryA.localeCompare(countryB),
        )
        .slice(0, 5)
        .map(([countryCode, count]) => ({ countryCode, count }))
      : null,
    changePercent: hasCoverage && elapsedDays > 0 && previousComparable > 0
      ? calculateTrendPercent(sumDays(currentStart, currentStart + comparableDuration), previousComparable)
      : null,
    series: monthStarts.map((periodStart) => ({
      periodStart,
      month: formatMonthLabel(periodStart, "short"),
      count: monthlyCounters.get(periodStart)?.inboundMessageCount ?? 0,
    })),
  };
}

export const getOverviewInboundState = query({
  args: {},
  handler: async (ctx) => {
    const { organizationId, clerkOrgId } = await requireOrgContext(ctx);
    const inbound = await readOverviewInbound(ctx, organizationId, Date.now());
    return { ...inbound, clerkOrgId };
  },
});

export function requireLocalOverviewPreview() {
  const deployment = process.env.CONVEX_CLOUD_URL ?? "";
  if (process.env.OVERVIEW_LOCAL_PREVIEW !== "true" ||
    !/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/?$/.test(deployment)) {
    throw new Error("The seeded Overview is only available on an enabled local deployment.");
  }
}

export const getOverviewInboundPreview = query({
  args: {},
  handler: async (ctx) => {
    requireLocalOverviewPreview();
    const workspace = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", PREVIEW_WORKSPACE))
      .unique();

    return workspace ? readOverviewInbound(ctx, workspace._id, PREVIEW_AS_OF) : null;
  },
});

export const seedOverviewInboundPreview = internalMutation({
  args: {},
  handler: async (ctx) => {
    requireLocalOverviewPreview();
    const workspace = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", PREVIEW_WORKSPACE))
      .unique();
    const organizationId = workspace?._id ?? await ctx.db.insert("organizations", {
      clerkOrgId: PREVIEW_WORKSPACE,
      name: "Overview preview",
      createdAt: PREVIEW_AS_OF,
      updatedAt: PREVIEW_AS_OF,
    });

    // The original November graphic has 14.8K inbound, an 83%-height bar, and a
    // +18.4% change. October's complete month and comparable days serve different purposes.
    const heights = [54, 60, 65, 71, 80, 86, 92, 100, 83];
    const monthStarts = buildMonthStarts(heights.length, PREVIEW_AS_OF);
    for (const [index, periodStart] of monthStarts.entries()) {
      const isCurrent = index === heights.length - 1;
      const inboundMessageCount = isCurrent ? 14800 : Math.round(17831 * (heights[index] ?? 0) / 100);
      const countryCounts = isCurrent
        ? { inboundByCountry: { ID: 8400, SG: 2600, MY: 1900, AU: 1100, US: 800 } }
        : {};
      const periodKey = new Date(periodStart).toISOString().slice(0, 7);
      const existing = await ctx.db
        .query("usageCounters")
        .withIndex("by_org_period_key", (q) =>
          q.eq("organizationId", organizationId).eq("periodKey", periodKey),
        )
        .unique();
      if (existing) {
        await ctx.db.patch(existing._id, { inboundMessageCount, ...countryCounts });
      } else {
        await ctx.db.insert("usageCounters", {
          organizationId,
          periodKey,
          periodStart,
          inboundMessageCount,
          ...countryCounts,
          aiRunCount: 0,
          aiPromptTokens: 0,
          aiCompletionTokens: 0,
          aiTotalTokens: 0,
          aiEstimatedCostUsd: 0,
          outboundMessageCount: 0,
          outboundTemplateMessageCount: 0,
          deliverySentCount: 0,
          deliveryDeliveredCount: 0,
          deliveryReadCount: 0,
          deliveryFailedCount: 0,
          queueFailureCount: 0,
          mediaProcessedCount: 0,
          createdAt: PREVIEW_AS_OF,
          updatedAt: PREVIEW_AS_OF,
        });
      }
    }

    const daily = [
      { dayStart: Date.UTC(2026, 9, 22), count: 12500 },
      { dayStart: Date.UTC(2026, 9, 27), count: 5331 },
      { dayStart: Date.UTC(2026, 10, 22), count: 14800 },
    ];
    for (const { dayStart, count } of daily) {
      const byCountry = dayStart === Date.UTC(2026, 10, 22)
        ? { ID: 8400, SG: 2600, MY: 1900, AU: 1100, US: 800 }
        : undefined;
      const existing = await ctx.db
        .query("inboundDailyCounts")
        .withIndex("by_organizationId_and_dayStart", (q) =>
          q.eq("organizationId", organizationId).eq("dayStart", dayStart),
        )
        .unique();
      if (existing) await ctx.db.patch(existing._id, { count, byCountry });
      else await ctx.db.insert("inboundDailyCounts", { organizationId, dayStart, count, byCountry });
    }
  },
});

export const getOverviewPieChartState = query({
  args: {},
  handler: async (ctx) => {
    const access = await requireOrgContext(ctx);
    const now = Date.now();

    const monthStarts = buildMonthStarts(2, now);
    const previousMonthStart = monthStarts[0] ?? shiftUtcMonth(now, -1);
    const currentMonthStart = monthStarts[1] ?? startOfUtcMonth(now);

    const usageCounters = await ctx.db
      .query("usageCounters")
      .withIndex("by_org_period_start", (q) =>
        q.eq("organizationId", access.organizationId),
      )
      .order("desc")
      .take(2);

    const currentCounter =
      usageCounters.find((c) => c.periodStart === currentMonthStart) ?? null;
    const previousCounter =
      usageCounters.find((c) => c.periodStart === previousMonthStart) ?? null;

    const currentMessages =
      getCounterCount(currentCounter, "inboundMessageCount") +
      getCounterCount(currentCounter, "outboundMessageCount");
    const previousMessages =
      getCounterCount(previousCounter, "inboundMessageCount") +
      getCounterCount(previousCounter, "outboundMessageCount");

    const sent = getCounterCount(currentCounter, "deliverySentCount");
    const delivered = getCounterCount(currentCounter, "deliveryDeliveredCount");
    const read = getCounterCount(currentCounter, "deliveryReadCount");
    const failed = getCounterCount(currentCounter, "deliveryFailedCount");

    return {
      periodLabel: formatMonthYearLabel(currentMonthStart),
      trendPercent: calculateTrendPercent(currentMessages, previousMessages),
      segments: [
        { type: "sent", value: sent },
        { type: "delivered", value: delivered },
        { type: "read", value: read },
        { type: "failed", value: failed },
      ],
    };
  },
});

export const getOverviewRecentMessagesState = query({
  args: {},
  handler: async (ctx) => {
    const access = await requireOrgContext(ctx);

    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_org_last_inbound_at", (q) =>
        q.eq("organizationId", access.organizationId),
      )
      .order("desc")
      .take(5);

    const recentMessages = [];
    for (const conv of conversations) {
      let contactName = "Unknown";
      let initials = "UN";
      let phone = null;

      if (conv.contactId) {
        const contact = await ctx.db.get(conv.contactId);
        if (contact) {
          contactName = contact.profileName || contact.waId || "Unknown";
          initials = (contact.profileName || contact.waId || "U")
            .slice(0, 2)
            .toUpperCase();
          phone = contact.waId;
        }
      }

      const latestIncoming = await ctx.db.query("messages")
        .withIndex("by_conversationId_and_role_and_createdAt", (q) =>
          q.eq("conversationId", conv._id).eq("role", "user"),
        )
        .order("desc")
        .first();

      recentMessages.push({
        id: conv._id,
        contactName,
        phone,
        initials,
        latestIncomingPreview: latestIncoming?.content.slice(0, 180) ?? "No messages yet",
        latestIncomingAt: latestIncoming?.createdAt ?? conv.lastInboundAt,
        conversationId: conv._id,
      });
    }

    return {
      clerkOrgId: access.clerkOrgId,
      recentMessages,
    };
  },
});
