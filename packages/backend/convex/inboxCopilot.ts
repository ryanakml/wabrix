import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api.js";
import type { Doc, Id } from "./_generated/dataModel.js";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server.js";
import { MAX_ASSISTANT_ANSWER, assistantEvidence } from "./lib/assistantContract.js";
import { ASSISTANT_LEASE_MS } from "./lib/platformAssistantPolicy.js";
import { getPlatformRun, releasePlatformRun, reservePlatformRun } from "./lib/platformAssistantUsage.js";
import { assertHasRole, findOrgMembership, requireOrgContext } from "./rbac.js";

type Turn = Doc<"assistantTurns">;
const scope = "inbox" as const;
const environment = "live" as const;
const runArgs = { turnId: v.id("assistantTurns"), attempt: v.number() };
const active = (turn: Turn) => turn.status === "queued" || turn.status === "streaming";

async function findActiveInboxSession(
  ctx: QueryCtx | MutationCtx,
  organizationId: Id<"organizations">,
  userId: Id<"users">,
  conversationId: Id<"conversations">,
) {
  return ctx.db
    .query("assistantSessions")
    .withIndex("by_owner_conversation", (q) =>
      q
        .eq("organizationId", organizationId)
        .eq("userId", userId)
        .eq("scope", scope)
        .eq("conversationId", conversationId)
        .eq("archivedAt", undefined),
    )
    .order("desc")
    .first();
}

async function ensureConversationForOrg(
  ctx: QueryCtx | MutationCtx,
  organizationId: Id<"organizations">,
  conversationId: Id<"conversations">,
) {
  const conversation = await ctx.db.get(conversationId);
  if (!conversation || conversation.organizationId !== organizationId) {
    throw new ConvexError("CONVERSATION_NOT_FOUND");
  }
  return conversation;
}

async function finish(
  ctx: MutationCtx,
  turn: Turn,
  status: "complete" | "failed" | "cancelled",
  error?: string,
) {
  await ctx.db.patch(turn._id, { status, error });
  const session = await ctx.db.get(turn.sessionId);
  if (session?.activeTurnId === turn._id) {
    await ctx.db.patch(session._id, { activeTurnId: undefined, updatedAt: Date.now() });
  }
}

async function dispatch(ctx: MutationCtx, turnId: Id<"assistantTurns">, attempt: number) {
  await ctx.scheduler.runAfter(0, internal.inboxCopilotAction.generate, { turnId, attempt });
  await ctx.scheduler.runAfter(ASSISTANT_LEASE_MS, internal.inboxCopilot.expire, { turnId, attempt });
}

export const thread = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const access = await requireOrgContext(ctx);
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.organizationId !== access.organizationId) {
      return { sessionId: null, activeTurnId: null, turns: [] };
    }
    const session = await findActiveInboxSession(ctx, access.organizationId, access.userId, conversationId);
    if (!session) return { sessionId: null, activeTurnId: null, turns: [] };

    const rows = await ctx.db
      .query("assistantTurns")
      .withIndex("by_session", (q) => q.eq("sessionId", session._id))
      .order("asc")
      .take(40);

    return {
      sessionId: session._id,
      activeTurnId: session.activeTurnId ?? null,
      turns: rows.map((row) => ({
        id: row._id,
        question: row.question,
        answer: row.answer,
        evidence: row.evidence,
        status: row.status,
        error: row.error ?? null,
        createdAt: row.createdAt,
      })),
    };
  },
});

export const send = mutation({
  args: {
    conversationId: v.id("conversations"),
    question: v.string(),
    requestId: v.string(),
  },
  handler: async (ctx, { conversationId, question, requestId }) => {
    const access = await assertHasRole(ctx, "org:member");
    await ensureConversationForOrg(ctx, access.organizationId, conversationId);

    const existing = await ctx.db
      .query("assistantTurns")
      .withIndex("by_owner_request", (q) =>
        q.eq("organizationId", access.organizationId).eq("userId", access.userId).eq("requestId", requestId),
      )
      .first();
    if (existing) return { sessionId: existing.sessionId, turnId: existing._id };

    const cleanQuestion = question.trim();
    if (!cleanQuestion) throw new ConvexError("EMPTY_QUESTION");

    let session = await findActiveInboxSession(ctx, access.organizationId, access.userId, conversationId);
    if (session?.activeTurnId) throw new ConvexError("ASSISTANT_BUSY");

    const now = Date.now();
    let sessionId: Id<"assistantSessions">;
    if (!session) {
      sessionId = await ctx.db.insert("assistantSessions", {
        organizationId: access.organizationId,
        userId: access.userId,
        scope,
        environment,
        conversationId,
        title: cleanQuestion.slice(0, 90),
        snippet: "",
        searchText: cleanQuestion,
        category: "guidance",
        days: 30,
        updatedAt: now,
      });
    } else {
      sessionId = session._id;
    }

    const turnId = await ctx.db.insert("assistantTurns", {
      organizationId: access.organizationId,
      userId: access.userId,
      sessionId,
      requestId,
      question: cleanQuestion,
      answer: "",
      days: 30,
      metricKeys: [],
      status: "queued",
      attempt: 1,
      createdAt: now,
      cutoff: now,
      evidence: [],
    });

    await ctx.db.patch(sessionId, { activeTurnId: turnId, updatedAt: now });
    await reservePlatformRun(ctx, {
      organizationId: access.organizationId,
      userId: access.userId,
      environment,
      turnId,
      attempt: 1,
      scope,
    });
    await dispatch(ctx, turnId, 1);
    return { sessionId, turnId };
  },
});

export const cancel = mutation({
  args: { conversationId: v.id("conversations"), turnId: v.id("assistantTurns") },
  handler: async (ctx, { conversationId, turnId }) => {
    const access = await assertHasRole(ctx, "org:member");
    const session = await findActiveInboxSession(ctx, access.organizationId, access.userId, conversationId);
    const turn = await ctx.db.get(turnId);
    if (!session || !turn || turn.sessionId !== session._id || !active(turn)) return;
    await finish(ctx, turn, "cancelled");
    const reservation = await getPlatformRun(ctx, turnId, turn.attempt);
    if (reservation && reservation.releasedAt === undefined) {
      await releasePlatformRun(ctx, reservation, "cancelled");
    }
  },
});

export const retry = mutation({
  args: { conversationId: v.id("conversations"), turnId: v.id("assistantTurns") },
  handler: async (ctx, { conversationId, turnId }) => {
    const access = await assertHasRole(ctx, "org:member");
    const session = await findActiveInboxSession(ctx, access.organizationId, access.userId, conversationId);
    if (!session) throw new ConvexError("ASSISTANT_SESSION_UNAVAILABLE");
    if (session.activeTurnId) throw new ConvexError("ASSISTANT_BUSY");
    const last = await ctx.db
      .query("assistantTurns")
      .withIndex("by_session", (q) => q.eq("sessionId", session._id))
      .order("desc")
      .first();
    if (!last || last._id !== turnId || (last.status !== "failed" && last.status !== "cancelled")) return;
    const attempt = last.attempt + 1;
    await ctx.db.patch(turnId, { attempt, status: "queued", answer: "", error: undefined, evidence: [] });
    await ctx.db.patch(session._id, { activeTurnId: turnId, updatedAt: Date.now() });
    await reservePlatformRun(ctx, {
      organizationId: session.organizationId,
      userId: session.userId,
      environment,
      turnId,
      attempt,
      scope,
    });
    await dispatch(ctx, turnId, attempt);
  },
});

export const clear = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const access = await assertHasRole(ctx, "org:member");
    const session = await findActiveInboxSession(ctx, access.organizationId, access.userId, conversationId);
    if (!session || session.activeTurnId) return;
    await ctx.db.patch(session._id, { archivedAt: Date.now(), updatedAt: Date.now() });
  },
});

async function readRun(ctx: MutationCtx | QueryCtx, turnId: Id<"assistantTurns">, attempt: number) {
  const turn = await ctx.db.get(turnId);
  if (!turn || turn.attempt !== attempt || !active(turn)) return null;
  const session = await ctx.db.get(turn.sessionId);
  if (!session || session.archivedAt || session.scope !== scope || session.activeTurnId !== turnId) return null;
  const [org, user] = await Promise.all([ctx.db.get(turn.organizationId), ctx.db.get(turn.userId)]);
  if (!org || !user) return null;
  const membership = await findOrgMembership(ctx, user.clerkId, org.clerkOrgId);
  if (membership?.orgId !== org._id || membership.userId !== user._id) return null;
  return { turn, session };
}

export const claim = internalMutation({
  args: runArgs,
  handler: async (ctx, { turnId, attempt }) => {
    const run = await readRun(ctx, turnId, attempt);
    if (!run || run.turn.status !== "queued") return null;
    const reservation = await getPlatformRun(ctx, turnId, attempt);
    if (!reservation || reservation.scope !== scope || reservation.leaseUntil <= Date.now()) {
      await finish(ctx, run.turn, "failed", "Generation expired. Retry to start a new response.");
      if (reservation) await releasePlatformRun(ctx, reservation, "expired");
      return null;
    }
    if (reservation.startedAt !== undefined || reservation.releasedAt !== undefined) return null;

    const history = await ctx.db
      .query("assistantTurns")
      .withIndex("by_session", (q) => q.eq("sessionId", run.session._id))
      .order("desc")
      .take(15);

    await ctx.db.patch(reservation._id, { startedAt: Date.now() });
    await ctx.db.patch(turnId, { status: "streaming" });
    return {
      turn: run.turn,
      conversationId: run.session.conversationId,
      modelId: reservation.modelId,
      leaseUntil: reservation.leaseUntil,
      history: history
        .reverse()
        .filter((row) => row._id !== turnId)
        .map(({ question, answer, status }) => ({
          question,
          answer: status === "complete" || status === "cancelled" ? answer.slice(0, 4000) : "",
        })),
    };
  },
});

export const isRunning = internalQuery({
  args: runArgs,
  handler: async (ctx, { turnId, attempt }) => (await readRun(ctx, turnId, attempt))?.turn.status === "streaming",
});

export const context = internalQuery({
  args: { conversationId: v.id("conversations"), organizationId: v.id("organizations") },
  handler: async (ctx, { conversationId, organizationId }) => {
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.organizationId !== organizationId) return null;
    const contact = conversation.contactId ? await ctx.db.get(conversation.contactId) : null;
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation_created_at", (q) => q.eq("conversationId", conversationId))
      .order("desc")
      .take(30);
    const notes = await ctx.db
      .query("conversationNotes")
      .withIndex("by_conversation_created_at", (q) => q.eq("conversationId", conversationId))
      .order("desc")
      .take(10);
    const botConfig = await ctx.db
      .query("botProfiles")
      .withIndex("by_org", (q) => q.eq("organizationId", organizationId))
      .first();

    return {
      contactName: contact?.profileName ?? contact?.waId ?? "Customer",
      waId: contact?.waId ?? null,
      status: conversation.status,
      botPaused: conversation.botPaused,
      handoffRequested: conversation.handoffRequested,
      serviceWindowOpen:
        conversation.serviceWindowExpiresAt !== undefined &&
        conversation.serviceWindowExpiresAt > Date.now(),
      botSystemPrompt: botConfig?.systemPrompt?.slice(0, 1200) ?? null,
      messages: messages.reverse().map((m) => ({
        role: m.role,
        content: m.content.slice(0, 1000),
        contentType: m.contentType,
        createdAt: m.createdAt,
      })),
      notes: notes.reverse().map((n) => ({
        author: n.authorDisplayName,
        body: n.body.slice(0, 600),
      })),
    };
  },
});

export const searchCorpus = internalQuery({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, { organizationId }) => {
    const sources = await ctx.db
      .query("knowledgeSources")
      .withIndex("by_org_created_at", (q) => q.eq("organizationId", organizationId))
      .collect();
    const readySources = new Map(
      sources.filter((s) => s.status === "ready").map((s) => [s._id, s.title]),
    );
    if (readySources.size === 0) return [];
    const chunks = await ctx.db
      .query("knowledgeChunks")
      .withIndex("by_org", (q) => q.eq("organizationId", organizationId))
      .take(400);
    return chunks
      .filter((c) => readySources.has(c.sourceId) && c.embedding.length > 0)
      .map((c) => ({
        id: c._id,
        sourceId: c.sourceId,
        title: readySources.get(c.sourceId) ?? "Knowledge Base",
        text: c.text,
        embedding: c.embedding,
      }));
  },
});

export const publish = internalMutation({
  args: {
    ...runArgs,
    answer: v.string(),
    evidence: v.optional(v.array(assistantEvidence)),
    status: v.optional(v.union(v.literal("complete"), v.literal("failed"))),
    error: v.optional(v.string()),
  },
  handler: async (ctx, { turnId, attempt, answer, evidence, status, error }) => {
    const run = await readRun(ctx, turnId, attempt);
    if (!run || run.turn.status !== "streaming") return false;
    const text = answer.slice(0, MAX_ASSISTANT_ANSWER);
    const savedEvidence = (evidence ?? []).slice(0, 20);
    if (!status) {
      await ctx.db.patch(turnId, { answer: text, evidence: savedEvidence });
      return true;
    }
    await ctx.db.patch(turnId, { answer: text, evidence: savedEvidence, status, error });
    await ctx.db.patch(run.session._id, {
      activeTurnId: undefined,
      updatedAt: Date.now(),
      snippet: text.slice(0, 160),
    });
    const reservation = await getPlatformRun(ctx, turnId, attempt);
    if (reservation) await releasePlatformRun(ctx, reservation, status);
    return true;
  },
});

export const recordUsage = internalMutation({
  args: {
    ...runArgs,
    complete: v.boolean(),
    steps: v.number(),
    inputTokens: v.optional(v.number()),
    outputTokens: v.optional(v.number()),
    totalTokens: v.optional(v.number()),
  },
  handler: async (ctx, { turnId, attempt, complete, steps, inputTokens, outputTokens, totalTokens }) => {
    const reservation = await getPlatformRun(ctx, turnId, attempt);
    if (reservation?.startedAt === undefined || reservation.usageComplete) return;
    if (complete) {
      const totalsReported = inputTokens !== undefined && outputTokens !== undefined && totalTokens !== undefined;
      await ctx.db.patch(reservation._id, {
        inputTokens: inputTokens ?? reservation.inputTokens,
        outputTokens: outputTokens ?? reservation.outputTokens,
        totalTokens: totalTokens ?? reservation.totalTokens,
        usageComplete: totalsReported,
        reportedSteps: Math.max(steps, reservation.reportedSteps),
      });
    } else if (steps === reservation.reportedSteps + 1) {
      const sum = (previous: number | undefined, next: number | undefined) =>
        next === undefined ? previous : (previous ?? 0) + next;
      await ctx.db.patch(reservation._id, {
        inputTokens: sum(reservation.inputTokens, inputTokens),
        outputTokens: sum(reservation.outputTokens, outputTokens),
        totalTokens: sum(reservation.totalTokens, totalTokens),
        reportedSteps: steps,
      });
    }
  },
});

export const expire = internalMutation({
  args: runArgs,
  handler: async (ctx, { turnId, attempt }) => {
    const reservation = await getPlatformRun(ctx, turnId, attempt);
    if (reservation && reservation.releasedAt === undefined) {
      await releasePlatformRun(ctx, reservation, "expired");
    }
    const run = await readRun(ctx, turnId, attempt);
    if (run) {
      await finish(ctx, run.turn, "failed", "Generation timed out. Retry to start a new response.");
    }
  },
});
