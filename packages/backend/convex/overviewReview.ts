import { v } from "convex/values";
import { mutation } from "./_generated/server.js";
import { assertHasRole } from "./rbac.js";
import { sentStates } from "./lib/overviewConversations.js";

export const setFirstResponseSla = mutation({
  args: { minutes: v.union(v.null(), v.number()) },
  handler: async (ctx, { minutes }) => {
    const access = await assertHasRole(ctx, "org:admin");
    if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 10_080)) {
      throw new Error("Set an SLA from 1 minute to 7 days.");
    }
    await ctx.db.patch(access.organizationId, {
      overviewFirstResponseSlaMs: minutes === null ? undefined : minutes * 60_000,
    });
  },
});

export const reviewKnowledge = mutation({
  args: {
    userMessageId: v.id("messages"),
    replyId: v.optional(v.id("messages")),
    groundednessPassed: v.optional(v.boolean()),
    knowledgeOutcome: v.optional(v.union(v.literal("met"), v.literal("missing_knowledge"), v.literal("other"))),
    gapTopic: v.optional(v.string()),
    evidence: v.string(),
  },
  handler: async (ctx, args) => {
    const access = await assertHasRole(ctx, "org:member");
    const userMessage = await ctx.db.get(args.userMessageId);
    const reply = args.replyId ? await ctx.db.get(args.replyId) : null;
    const evidence = args.evidence.trim();
    const gapTopic = args.knowledgeOutcome === "missing_knowledge" ? args.gapTopic?.trim() : undefined;
    if (!userMessage || userMessage.organizationId !== access.organizationId ||
        userMessage.role !== "user" || userMessage.source !== "whatsapp_inbound") {
      throw new Error("Review a customer message in the active workspace.");
    }
    if (!evidence || evidence.length > 1000 ||
        (args.knowledgeOutcome === "missing_knowledge" && (!gapTopic || gapTopic.length > 120)) ||
        (args.groundednessPassed === undefined && !args.knowledgeOutcome)) {
      throw new Error("Record a verdict and supporting evidence. A knowledge gap also needs a topic.");
    }
    if ((args.replyId || args.groundednessPassed !== undefined) &&
        (!reply || reply.organizationId !== access.organizationId || reply.conversationId !== userMessage.conversationId ||
          reply.source !== "bot_orchestrator" || reply.createdAt < userMessage.createdAt ||
          !(sentStates as readonly string[]).includes(reply.deliveryState))) {
      throw new Error("Select a sent AI reply in the same conversation.");
    }
    if (args.groundednessPassed !== undefined &&
        (!reply?.overviewAiReply?.sourceIds.length || reply.overviewAiReply.sourceMessageId !== userMessage._id)) {
      throw new Error("Groundedness requires a reply with recorded sources.");
    }
    const prior = await ctx.db.query("overviewKnowledgeReviews")
      .withIndex("by_userMessageId", (q) => q.eq("userMessageId", args.userMessageId)).unique();
    const record = {
      organizationId: access.organizationId, reviewedByUserId: access.userId,
      userMessageId: args.userMessageId, replyId: args.replyId,
      groundednessPassed: args.groundednessPassed, knowledgeOutcome: args.knowledgeOutcome, gapTopic, evidence,
      messageAt: userMessage.createdAt, reviewedAt: Date.now(),
    };
    if (prior) {
      await ctx.db.patch(prior._id, record);
      return prior._id;
    }
    return ctx.db.insert("overviewKnowledgeReviews", record);
  },
});

export const recordOperatingCost = mutation({
  args: {
    dayStart: v.number(), modelUsd: v.number(), transcriptionUsd: v.number(),
    retrievalUsd: v.number(), reference: v.string(),
  },
  handler: async (ctx, args) => {
    const access = await assertHasRole(ctx, "org:admin");
    const reference = args.reference.trim();
    const now = Date.now();
    const day = 86_400_000;
    if (!Number.isInteger(args.dayStart) || args.dayStart < 0 || args.dayStart % day !== 0 || args.dayStart + day > now ||
        !reference || reference.length > 300 ||
        ![args.modelUsd, args.transcriptionUsd, args.retrievalUsd].every((cost) => Number.isFinite(cost) && cost >= 0)) {
      throw new Error("Provide recorded non-negative USD amounts and a reference for a completed UTC day.");
    }
    const existing = await ctx.db.query("overviewOperatingCosts")
      .withIndex("by_organizationId_and_dayStart", (q) =>
        q.eq("organizationId", access.organizationId).eq("dayStart", args.dayStart)).unique();
    const record = { ...args, reference, recordedByUserId: access.userId, updatedAt: now };
    if (existing) {
      await ctx.db.patch(existing._id, record);
      return existing._id;
    }
    return ctx.db.insert("overviewOperatingCosts", { ...record, organizationId: access.organizationId });
  },
});
