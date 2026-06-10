import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api.js";
import type { Doc, Id } from "./_generated/dataModel.js";
import { internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server.js";
import { requireLocalOverviewPreview } from "./dashboard.js";
import { MAX_ASSISTANT_ANSWER, assistantCategory, assistantEnvironment, assistantEvidence } from "./lib/assistantContract.js";
import { DAY_MS } from "./lib/overviewContract.js";
import { OVERVIEW_PREVIEW_END, demoSnapshot } from "./lib/overviewDemo.js";
import { overviewMetricName, overviewPeriod, readOverviewMetrics, readSeededOverview } from "./overviewMetrics.js";
import { ASSISTANT_LEASE_MS } from "./lib/platformAssistantPolicy.js";
import { getPlatformRun, releasePlatformRun, reservePlatformRun } from "./lib/platformAssistantUsage.js";
import { findOrgMembership, requireOrgContext } from "./rbac.js";

type Session = Doc<"assistantSessions">;
type Turn = Doc<"assistantTurns">;
type Owner = Pick<Session, "organizationId" | "userId" | "environment">;
const scope = "workspace" as const;
const runArgs = { turnId: v.id("assistantTurns"), attempt: v.number() };
const active = (turn: Turn) => turn.status === "queued" || turn.status === "streaming";

const expectedWorkspace = v.optional(v.object({ clerkOrgId: v.string(), clerkUserId: v.string() }));
type ExpectedWorkspace = typeof expectedWorkspace.type;
const accessArgs = { environment: assistantEnvironment, expectedWorkspace };

async function readOwner(
  ctx: QueryCtx | MutationCtx, environment: Owner["environment"], expected?: ExpectedWorkspace,
): Promise<Owner | null> {
  if (environment === "seeded") requireLocalOverviewPreview();
  const access = await requireOrgContext(ctx);
  if (expected && (access.clerkOrgId !== expected.clerkOrgId || access.clerkUserId !== expected.clerkUserId)) return null;
  return { organizationId: access.organizationId, userId: access.userId, environment };
}

async function queryOwner(ctx: QueryCtx, environment: Owner["environment"], expected?: ExpectedWorkspace) {
  try {
    return await readOwner(ctx, environment, expected);
  } catch (error) {
    // During a Clerk organization switch, stale subscriptions must return no tenant data.
    if (expected && error instanceof Error && error.message.startsWith("Unauthorized:")) return null;
    throw error;
  }
}

async function owner(ctx: MutationCtx, environment: Owner["environment"], expected?: ExpectedWorkspace) {
  const access = await readOwner(ctx, environment, expected);
  if (!access) throw new ConvexError("ASSISTANT_WORKSPACE_CHANGED");
  return access;
}

export const hasAccess = query({
  args: accessArgs,
  handler: async (ctx, { environment, expectedWorkspace }) => {
    try {
      return !!(await readOwner(ctx, environment, expectedWorkspace));
    } catch {
      return false;
    }
  },
});

async function ownedSession(ctx: QueryCtx | MutationCtx, access: Owner, id: Id<"assistantSessions">) {
  const session = await ctx.db.get(id);
  return session && !session.archivedAt && session.scope === scope && session.environment === access.environment &&
    session.organizationId === access.organizationId && session.userId === access.userId ? session : null;
}

function presentSession(session: Session) {
  const { _id, title, snippet, category, updatedAt, days, activeTurnId } = session;
  return { id: _id, title, snippet, category, updatedAt, days, activeTurnId };
}

function presentTurn(turn: Turn) {
  const { _id, requestId, question, answer, status, createdAt, evidence, error } = turn;
  return { id: _id, requestId, question, answer, status, createdAt, evidence, error };
}

export const history = query({
  args: { ...accessArgs, search: v.string(), category: v.optional(assistantCategory), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { environment, expectedWorkspace, search, category, paginationOpts }) => {
    const access = await queryOwner(ctx, environment, expectedWorkspace);
    if (!access) return { page: [], isDone: true, continueCursor: "" };
    const term = search.trim().slice(0, 120);
    const rows = await (term
      ? ctx.db.query("assistantSessions").withSearchIndex("search_history", (q) => {
          const scoped = q.search("searchText", term).eq("organizationId", access.organizationId)
            .eq("userId", access.userId).eq("scope", scope).eq("environment", environment).eq("archivedAt", undefined);
          return category ? scoped.eq("category", category) : scoped;
        })
      : ctx.db.query("assistantSessions").withIndex("by_owner_scope_environment", (q) => q
          .eq("organizationId", access.organizationId).eq("userId", access.userId)
          .eq("scope", scope).eq("environment", environment).eq("archivedAt", undefined))
          .order("desc").filter((q) => category ? q.eq(q.field("category"), category) : true)
    ).paginate({ ...paginationOpts, numItems: Math.min(40, paginationOpts.numItems) });
    return { ...rows, page: rows.page.map(presentSession) };
  },
});

export const thread = query({
  args: { ...accessArgs, sessionId: v.id("assistantSessions"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { environment, expectedWorkspace, sessionId, paginationOpts }) => {
    const access = await queryOwner(ctx, environment, expectedWorkspace);
    const session = access && await ownedSession(ctx, access, sessionId);
    if (!session) return { page: [], isDone: true, continueCursor: "" };
    const turns = await ctx.db.query("assistantTurns").withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .order("desc").paginate({ ...paginationOpts, numItems: Math.min(40, paginationOpts.numItems) });
    return { ...turns, page: turns.page.map(presentTurn) };
  },
});

export const getSession = query({
  args: { ...accessArgs, sessionId: v.string() },
  handler: async (ctx, { environment, expectedWorkspace, sessionId }) => {
    const access = await queryOwner(ctx, environment, expectedWorkspace);
    const id = ctx.db.normalizeId("assistantSessions", sessionId);
    const session = id && access ? await ownedSession(ctx, access, id) : null;
    return session ? presentSession(session) : null;
  },
});

function create(ctx: MutationCtx, access: Owner, days: Session["days"]) {
  return ctx.db.insert("assistantSessions", {
    ...access, scope, days, title: "New AI chat", snippet: "", searchText: "", category: "guidance", updatedAt: Date.now(),
  });
}

export const newChat = mutation({
  args: { ...accessArgs, days: overviewPeriod },
  handler: async (ctx, { environment, expectedWorkspace, days }) => create(ctx, await owner(ctx, environment, expectedWorkspace), days),
});

async function dispatch(ctx: MutationCtx, turnId: Id<"assistantTurns">, attempt: number) {
  await ctx.scheduler.runAfter(0, internal.workspaceAssistantAction.generate, { turnId, attempt });
  await ctx.scheduler.runAfter(ASSISTANT_LEASE_MS, internal.workspaceAssistant.expire, { turnId, attempt });
}

export const send = mutation({
  args: {
    ...accessArgs, sessionId: v.optional(v.id("assistantSessions")), requestId: v.string(),
    days: overviewPeriod, keys: v.array(overviewMetricName), question: v.string(),
  },
  handler: async (ctx, args): Promise<{ sessionId: Id<"assistantSessions">; turnId: Id<"assistantTurns"> }> => {
    const access = await owner(ctx, args.environment, args.expectedWorkspace);
    const question = args.question.trim();
    if (!question || question.length > 2000 || args.keys.length > 17 || !/^[\w-]{16,80}$/.test(args.requestId)) {
      throw new ConvexError("ASSISTANT_INVALID_QUESTION");
    }
    const previous = await ctx.db.query("assistantTurns").withIndex("by_owner_request", (q) =>
      q.eq("organizationId", access.organizationId).eq("userId", access.userId).eq("requestId", args.requestId)).unique();
    if (previous) {
      if (!(await ownedSession(ctx, access, previous.sessionId))) throw new ConvexError("ASSISTANT_SESSION_UNAVAILABLE");
      return { sessionId: previous.sessionId, turnId: previous._id };
    }
    const sessionId = args.sessionId ?? await create(ctx, access, args.days);
    const session = await ownedSession(ctx, access, sessionId);
    if (!session) throw new ConvexError("ASSISTANT_SESSION_UNAVAILABLE");
    if (session.activeTurnId) throw new ConvexError("ASSISTANT_BUSY");

    const now = Date.now();
    const turnId = await ctx.db.insert("assistantTurns", {
      organizationId: access.organizationId, userId: access.userId, sessionId, requestId: args.requestId,
      question, answer: "", days: args.days, metricKeys: [...new Set(args.keys)], status: "queued",
      attempt: 1, createdAt: now, cutoff: now, evidence: [],
    });
    await ctx.db.patch(sessionId, {
      title: session.snippet ? session.title : question.slice(0, 90), snippet: question.slice(0, 160),
      searchText: [session.snippet ? session.title : question, question, session.searchText].join(" ").slice(0, 8000),
      category: args.keys.length ? "analytics" : session.category, activeTurnId: turnId, updatedAt: now, days: args.days,
    });
    await reservePlatformRun(ctx, { ...access, turnId, attempt: 1, scope });
    await dispatch(ctx, turnId, 1);
    return { sessionId, turnId };
  },
});

async function finish(ctx: MutationCtx, turn: Turn, status: "complete" | "failed" | "cancelled", error?: string, answer = turn.answer) {
  await ctx.db.patch(turn._id, { status, error, answer: answer.slice(0, MAX_ASSISTANT_ANSWER) });
  if (status === "cancelled") {
    const run = await getPlatformRun(ctx, turn._id, turn.attempt);
    if (run && run.startedAt === undefined) await releasePlatformRun(ctx, run, "cancelled");
  }
  const session = await ctx.db.get(turn.sessionId);
  if (session?.activeTurnId !== turn._id) return;
  await ctx.db.patch(session._id, {
    activeTurnId: undefined,
    updatedAt: Date.now(),
    ...(status === "complete" ? {
      snippet: answer.slice(0, 160),
      searchText: [session.title, answer.slice(0, 500), session.searchText].join(" ").slice(0, 8000),
      category: turn.evidence.length ? "analytics" as const : session.category,
    } : {}),
  });
}

const sessionArgs = { ...accessArgs, sessionId: v.id("assistantSessions") };

export const cancel = mutation({
  args: { ...sessionArgs, turnId: v.id("assistantTurns") },
  handler: async (ctx, { environment, expectedWorkspace, sessionId, turnId }) => {
    const session = await ownedSession(ctx, await owner(ctx, environment, expectedWorkspace), sessionId);
    const turn = session?.activeTurnId === turnId ? await ctx.db.get(turnId) : null;
    if (turn && active(turn)) await finish(ctx, turn, "cancelled");
  },
});

export const archive = mutation({
  args: sessionArgs,
  handler: async (ctx, { environment, expectedWorkspace, sessionId }) => {
    const session = await ownedSession(ctx, await owner(ctx, environment, expectedWorkspace), sessionId);
    if (!session) return;
    const turn = session.activeTurnId ? await ctx.db.get(session.activeTurnId) : null;
    if (turn && active(turn)) await finish(ctx, turn, "cancelled");
    await ctx.db.patch(sessionId, { archivedAt: Date.now(), searchText: "", activeTurnId: undefined });
  },
});

export const retry = mutation({
  args: { ...sessionArgs, turnId: v.id("assistantTurns") },
  handler: async (ctx, { environment, expectedWorkspace, sessionId, turnId }) => {
    const session = await ownedSession(ctx, await owner(ctx, environment, expectedWorkspace), sessionId);
    if (!session) throw new ConvexError("ASSISTANT_SESSION_UNAVAILABLE");
    if (session.activeTurnId) throw new ConvexError("ASSISTANT_BUSY");
    const last = await ctx.db.query("assistantTurns").withIndex("by_session", (q) =>
      q.eq("sessionId", sessionId)).order("desc").first();
    if (!last || last._id !== turnId || (last.status !== "failed" && last.status !== "cancelled")) return;
    const attempt = last.attempt + 1;
    await ctx.db.patch(turnId, { attempt, status: "queued", answer: "", error: undefined, evidence: [] });
    await ctx.db.patch(sessionId, { activeTurnId: turnId, updatedAt: Date.now() });
    await reservePlatformRun(ctx, {
      organizationId: session.organizationId, userId: session.userId, environment, turnId, attempt, scope,
    });
    await dispatch(ctx, turnId, attempt);
  },
});

async function readRun(ctx: MutationCtx | QueryCtx, turnId: Id<"assistantTurns">, attempt: number) {
  const turn = await ctx.db.get(turnId);
  if (!turn || turn.attempt !== attempt || !active(turn)) return null;
  const session = await ownedSession(ctx, {
    organizationId: turn.organizationId, userId: turn.userId,
    environment: (await ctx.db.get(turn.sessionId))?.environment ?? "live",
  }, turn.sessionId);
  if (!session || session.activeTurnId !== turnId) return null;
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
    const history = await ctx.db.query("assistantTurns").withIndex("by_session", (q) =>
      q.eq("sessionId", run.session._id)).order("desc").take(21);
    await ctx.db.patch(reservation._id, { startedAt: Date.now() });
    await ctx.db.patch(turnId, { status: "streaming" });
    return {
      turn: run.turn, environment: run.session.environment, modelId: reservation.modelId, leaseUntil: reservation.leaseUntil,
      history: history.reverse().filter((row) => row._id !== turnId).map(({ question, answer, status }) => ({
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

export const publish = internalMutation({
  args: {
    ...runArgs, answer: v.string(), evidence: v.array(assistantEvidence),
    status: v.optional(v.union(v.literal("complete"), v.literal("failed"))), error: v.optional(v.string()),
  },
  handler: async (ctx, { turnId, attempt, answer, evidence, status, error }) => {
    const run = await readRun(ctx, turnId, attempt);
    if (!run || run.turn.status !== "streaming") return false;
    await ctx.db.patch(turnId, { evidence: evidence.slice(0, 20) });
    if (status) await finish(ctx, { ...run.turn, evidence }, status, error, answer);
    else await ctx.db.patch(turnId, { answer: answer.slice(0, MAX_ASSISTANT_ANSWER) });
    return true;
  },
});

export const expire = internalMutation({
  args: runArgs,
  handler: async (ctx, { turnId, attempt }) => {
    const turn = await ctx.db.get(turnId);
    if (turn?.attempt === attempt && active(turn)) await finish(ctx, turn, "failed", "Generation timed out. Try again.");
    const reservation = await getPlatformRun(ctx, turnId, attempt);
    if (reservation) await releasePlatformRun(ctx, reservation, "expired");
  },
});

export const recordUsage = internalMutation({
  args: {
    ...runArgs, steps: v.number(), complete: v.boolean(),
    inputTokens: v.optional(v.number()), outputTokens: v.optional(v.number()), totalTokens: v.optional(v.number()),
  },
  handler: async (ctx, { turnId, attempt, steps, complete, inputTokens, outputTokens, totalTokens }) => {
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

export const settle = internalMutation({
  args: runArgs,
  handler: async (ctx, { turnId, attempt }) => {
    const reservation = await getPlatformRun(ctx, turnId, attempt);
    if (!reservation) return;
    const turn = await ctx.db.get(turnId);
    if (!turn || turn.attempt !== attempt) {
      await releasePlatformRun(ctx, reservation, "cancelled");
      return;
    }
    if (active(turn)) {
      await finish(ctx, turn, "failed", "Generation ended before it could be saved. Try again.");
      await releasePlatformRun(ctx, reservation, "failed");
      return;
    }
    await releasePlatformRun(ctx, reservation, turn.status === "complete" || turn.status === "cancelled" ? turn.status : "failed");
  },
});

export const snapshot = internalQuery({
  args: { ...runArgs, days: overviewPeriod, cutoff: v.optional(v.number()) },
  handler: async (ctx, { turnId, attempt, days, cutoff }) => {
    const run = await readRun(ctx, turnId, attempt);
    if (!run || run.turn.status !== "streaming") return null;
    const previewRange = cutoff === undefined || cutoff === OVERVIEW_PREVIEW_END;
    if (run.session.environment === "demo") return previewRange ? demoSnapshot(days, true) : null;
    if (run.session.environment === "seeded") return previewRange ? readSeededOverview(ctx, days, true) : null;
    const latest = Math.floor(run.turn.cutoff / DAY_MS) * DAY_MS;
    const historical = cutoff !== undefined && cutoff !== latest;
    const now = historical ? cutoff : run.turn.cutoff;
    if (now > run.turn.cutoff || now < Date.UTC(2000, 0, 1)) return null;
    const snapshot = await readOverviewMetrics(ctx, run.session.organizationId, days, now, false, true);
    if (historical) {
      delete snapshot.metrics.attention;
      delete snapshot.metrics.delivery;
    }
    return snapshot;
  },
});

export const importHistory = mutation({
  args: { cursor: v.union(v.string(), v.null()), expectedWorkspace },
  handler: async (ctx, { cursor, expectedWorkspace }) => {
    const access = await owner(ctx, "live", expectedWorkspace);
    const rows = await ctx.db.query("overviewAnalysisSessions")
      .withIndex("by_organizationId_and_userId_and_createdAt", (q) => q
        .eq("organizationId", access.organizationId).eq("userId", access.userId))
      .paginate({ cursor, numItems: 20 });
    for (const row of rows.page) {
      const existing = await ctx.db.query("assistantSessions").withIndex("by_legacy_analysis", (q) => q.eq("legacyAnalysisId", row._id)).unique();
      if (existing) continue;
      const duration = (row.to - row.from) / DAY_MS;
      const days = duration === 7 || duration === 90 ? duration : 30;
      const sessionId = await ctx.db.insert("assistantSessions", {
        ...access, scope, title: row.question.slice(0, 90), snippet: row.answer.slice(0, 160),
        searchText: [row.question, row.answer].join(" ").slice(0, 8000), category: "analytics",
        days, updatedAt: row.createdAt, legacyAnalysisId: row._id,
      });
      await ctx.db.insert("assistantTurns", {
        organizationId: access.organizationId, userId: access.userId, sessionId, requestId: String(row._id),
        question: row.question, answer: row.answer, days, metricKeys: [], status: "complete", attempt: 1,
        createdAt: row.createdAt, cutoff: row.to, evidence: [],
      });
    }
    return rows.isDone ? null : rows.continueCursor;
  },
});
