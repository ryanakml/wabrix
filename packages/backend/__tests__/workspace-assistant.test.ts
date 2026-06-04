import { convexTest } from "convex-test";
import { APICallError } from "ai";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { demoSnapshot } from "../convex/lib/overviewDemo";
import schema from "../convex/schema";

const { streamText } = vi.hoisted(() => ({ streamText: vi.fn() }));
vi.mock("ai", async (importOriginal) => ({
  ...await importOriginal<typeof import("ai")>(),
  streamText,
}));

const modules = import.meta.glob("../convex/**/*.{js,ts}");
const now = Date.UTC(2026, 10, 24, 12);
const day = Date.UTC(2026, 10, 23);
const page = { cursor: null, numItems: 20 };
const draft = {
  question: "How many inbound messages arrived?",
  requestId: "request-duplicate-test",
  environment: "live",
  days: 30,
  keys: ["inbound", "groundedness"],
} as const;
const sendArgs = { ...draft, keys: [...draft.keys] };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  streamText.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

async function fixture(provider = true) {
  const t = convexTest(schema, modules);
  const { org, otherOrg } = await t.run(async (ctx) => {
    async function add(name: string, subjects: string[]) {
      const organizationId = await ctx.db.insert("organizations", { name, clerkOrgId: name, createdAt: day, updatedAt: day });
      for (const subject of subjects) {
        const userId = await ctx.db.insert("users", { clerkId: subject, email: subject + "@example.com", createdAt: day, updatedAt: day });
        await ctx.db.insert("orgMembers", {
          orgId: organizationId, userId, clerkOrgId: name, clerkUserId: subject, role: "org:member", createdAt: day, updatedAt: day,
        });
      }
      return organizationId;
    }
    const org = await add("org", ["person", "coworker"]);
    const otherOrg = await add("other", ["person"]);
    await add("flowdesk-overview-local-preview", []);
    if (provider) await ctx.db.insert("modelProviderSettings", {
      organizationId: org, providerType: "google", modelId: "gemini-2.5-flash", temperature: 0.2, maxTokens: 900,
      isActive: true, createdAt: day, updatedAt: day,
    });
    return { org, otherOrg };
  });
  vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "isolated-provider-test");
  const member = t.withIdentity({ subject: "person", org_id: "org" });
  return { t, org, otherOrg, member };
}

it("deduplicates sends and isolates records by authenticated workspace, user, environment, and scope", async () => {
  const { t, member } = await fixture();
  const { sessionId, turnId } = await member.mutation(api.workspaceAssistant.send, sendArgs);
  expect(await member.mutation(api.workspaceAssistant.send, sendArgs)).toEqual({ sessionId, turnId });
  const sessionArgs = { environment: "live" as const, sessionId };
  const threadArgs = { ...sessionArgs, paginationOpts: page };
  const historyArgs = { environment: "live" as const, search: "", paginationOpts: page };
  expect((await member.query(api.workspaceAssistant.thread, threadArgs)).page).toHaveLength(1);
  expect((await member.query(api.workspaceAssistant.history, historyArgs)).page.map((row) => row.id)).toEqual([sessionId]);
  await expect(member.mutation(api.workspaceAssistant.send, {
    ...sendArgs, sessionId, requestId: "request-other-inflight",
  })).rejects.toThrow("ASSISTANT_BUSY");

  const coworker = t.withIdentity({ subject: "coworker", org_id: "org" });
  const otherOrg = t.withIdentity({ subject: "person", org_id: "other" });
  for (const unauthorized of [coworker, otherOrg]) {
    expect(await unauthorized.query(api.workspaceAssistant.getSession, sessionArgs)).toBeNull();
    expect((await unauthorized.query(api.workspaceAssistant.history, historyArgs)).page).toEqual([]);
    expect((await unauthorized.query(api.workspaceAssistant.thread, threadArgs)).page).toEqual([]);
    await unauthorized.mutation(api.workspaceAssistant.cancel, { ...sessionArgs, turnId });
    await expect(unauthorized.mutation(api.workspaceAssistant.send, {
      ...sendArgs, sessionId,
    })).rejects.toThrow("ASSISTANT_SESSION_UNAVAILABLE");
  }
  expect(await t.query(api.workspaceAssistant.hasAccess, { environment: "live" })).toBe(false);
  expect(await member.query(api.workspaceAssistant.getSession, { environment: "demo", sessionId })).toBeNull();
  const separate = await member.mutation(api.workspaceAssistant.newChat, { environment: "live", days: 7 });
  expect(separate).not.toEqual(sessionId);
  await t.run((ctx) => ctx.db.patch(separate, { scope: "inbox" }));
  expect(await member.query(api.workspaceAssistant.getSession, { environment: "live", sessionId: separate })).toBeNull();
  expect(await member.query(api.workspaceAssistant.getSession, sessionArgs)).toMatchObject({ activeTurnId: turnId });
  await member.mutation(api.workspaceAssistant.archive, sessionArgs);
  expect((await member.query(api.workspaceAssistant.history, historyArgs)).page).toEqual([]);
});

it("keeps cancelled text, rejects late writes, and retries the same turn under a new attempt", async () => {
  const { t, member } = await fixture();
  const { sessionId, turnId } = await member.mutation(api.workspaceAssistant.send, sendArgs);
  const first = { turnId, attempt: 1 };
  expect(await t.mutation(internal.workspaceAssistant.claim, first)).toBeTruthy();
  expect(await t.mutation(internal.workspaceAssistant.claim, first)).toBeNull();
  expect(await t.mutation(internal.workspaceAssistant.publish, { ...first, answer: "Partial answer", evidence: [] })).toBe(true);
  const sessionArgs = { environment: "live" as const, sessionId };
  await member.mutation(api.workspaceAssistant.cancel, { ...sessionArgs, turnId });
  expect(await t.query(internal.workspaceAssistant.isRunning, first)).toBe(false);
  expect(await t.mutation(internal.workspaceAssistant.publish, {
    ...first, status: "complete", answer: "Stale answer", evidence: [],
  })).toBe(false);
  const messages = () => member.query(api.workspaceAssistant.thread, { ...sessionArgs, paginationOpts: page });
  expect((await messages()).page).toMatchObject([{ status: "cancelled", answer: "Partial answer" }]);
  await member.mutation(api.workspaceAssistant.retry, { ...sessionArgs, turnId });
  expect(await t.mutation(internal.workspaceAssistant.claim, first)).toBeNull();
  const second = { turnId, attempt: 2 };
  expect(await t.mutation(internal.workspaceAssistant.claim, second)).toBeTruthy();
  await t.mutation(internal.workspaceAssistant.expire, first);
  expect(await t.mutation(internal.workspaceAssistant.publish, {
    ...second, answer: "Fresh reply", status: "complete", evidence: [],
  })).toBe(true);
  expect((await messages()).page).toMatchObject([{ id: turnId, status: "complete", answer: "Fresh reply" }]);
});

it("uses canonical live, seeded and demo metrics, preserving zero, missing and period overrides", async () => {
  const { t, org, otherOrg, member } = await fixture();
  for (const [organizationId, count, at] of [[org, 100, day], [org, 40, day - 8 * 86_400_000], [otherOrg, 900, day]] as const) {
    await t.mutation(internal.billing.incrementUsageCountersMutation, { organizationId, now: at, inboundMessageCount: count, inboundCountryCode: "ID" });
  }
  const live = await member.query(api.overviewMetrics.get, { days: 7 });
  streamText.mockImplementation(({ tools }) => ({
    fullStream: (async function* () {
      const result = await tools.get_dashboard_metrics.execute({ days: "7" });
      expect(result).toMatchObject({
        window: { fromInclusive: live.from, toExclusive: live.to },
        metrics: [
          { key: "inbound", status: "available", value: live.metrics.inbound?.value },
          { key: "groundedness", status: "unavailable" },
        ],
      });
      const comparison = await tools.compare_periods.execute({ keys: ["inbound"], days: "7" });
      expect(comparison.metrics).toMatchObject([{ current: 100, previous: 40 }]);
      const support = await tools.get_supporting_records.execute({ keys: ["inbound"], days: "7" });
      expect(support.metrics[0].records).toEqual([{ at: day, label: "Daily inbound message count", value: 100 }]);
      yield { type: "text-delta", text: "100 inbound messages. Groundedness is unavailable." };
    })(),
    totalUsage: Promise.resolve({ inputTokens: 30, outputTokens: 10, totalTokens: 40 }),
  }));
  const liveRun = await member.mutation(api.workspaceAssistant.send, sendArgs);
  await t.action(internal.workspaceAssistantAction.generate, { turnId: liveRun.turnId, attempt: 1 });
  const result = await member.query(api.workspaceAssistant.thread, { environment: "live", sessionId: liveRun.sessionId, paginationOpts: page });
  expect(result.page).toMatchObject([{ answer: "100 inbound messages. Groundedness is unavailable.", status: "complete" }]);
  expect(result.page[0]?.evidence).toHaveLength(3);

  const demoRun = await member.mutation(api.workspaceAssistant.send, {
    ...sendArgs, environment: "demo", requestId: "request-demo-canonical",
  });
  const demoArgs = { turnId: demoRun.turnId, attempt: 1 };
  await t.mutation(internal.workspaceAssistant.claim, demoArgs);
  const demo = await t.query(internal.workspaceAssistant.snapshot, { ...demoArgs, days: 7 });
  expect(demo).toEqual(demoSnapshot(7, true));
  expect(demo?.metrics.inbound.value).not.toBe(100);

  expect(await member.query(api.workspaceAssistant.hasAccess, { environment: "seeded" })).toBe(false);
  vi.stubEnv("CONVEX_CLOUD_URL", "http://127.0.0.1:3223");
  vi.stubEnv("OVERVIEW_LOCAL_PREVIEW", "true");
  const seededRun = await member.mutation(api.workspaceAssistant.send, {
    ...sendArgs, environment: "seeded", requestId: "request-seeded-canonical",
  });
  const seededArgs = { turnId: seededRun.turnId, attempt: 1 };
  await t.mutation(internal.workspaceAssistant.claim, seededArgs);
  const seeded = await t.query(internal.workspaceAssistant.snapshot, { ...seededArgs, days: 7 });
  expect(seeded?.metrics.inbound).toMatchObject({ value: 0 });
  expect(seeded?.metrics.inbound?.value).toBe((await t.query(api.overviewMetrics.getPreview, { days: 7 }))?.metrics.inbound?.value);
});

it("persists failures so a later refresh can retry after provider setup or rate-limit errors", async () => {
  const { t, member, org } = await fixture(false);
  const { sessionId, turnId } = await member.mutation(api.workspaceAssistant.send, sendArgs);
  const sessionArgs = { environment: "live" as const, sessionId };
  const thread = () => member.query(api.workspaceAssistant.thread, { ...sessionArgs, paginationOpts: page });
  await t.action(internal.workspaceAssistantAction.generate, { turnId, attempt: 1 });
  expect((await thread()).page[0]).toMatchObject({ status: "failed", error: expect.stringContaining("Configure an active workspace AI provider") });
  await t.run((ctx) => ctx.db.insert("modelProviderSettings", {
    organizationId: org, providerType: "google", modelId: "gemini-2.5-flash", temperature: 0.2, maxTokens: 900,
    isActive: true, createdAt: day, updatedAt: day,
  }));
  streamText.mockImplementation(() => ({
    fullStream: (async function* () {
      yield { type: "error", error: new APICallError({ message: "private upstream content", statusCode: 429, url: "https://example.com", requestBodyValues: {} }) };
    })(),
  }));
  await member.mutation(api.workspaceAssistant.retry, { ...sessionArgs, turnId });
  await t.action(internal.workspaceAssistantAction.generate, { turnId, attempt: 2 });
  expect((await thread()).page).toMatchObject([{ status: "failed", error: "The AI provider rate limit was reached. Try again shortly." }]);
});

it("imports the owner's previous Overview analyses into searchable assistant sessions exactly once", async () => {
  const { t, member, org } = await fixture(false);
  const question = "Review the historic inbound period";
  await t.run(async (ctx) => {
    const user = await ctx.db.query("users").withIndex("by_clerk_id", (q) => q.eq("clerkId", "person")).first();
    await ctx.db.insert("overviewAnalysisSessions", {
      organizationId: org, userId: user!._id, question, answer: "Historical answer",
      from: day - 7 * 86_400_000, to: day, createdAt: day,
    });
  });
  for (let count = 0; count < 2; count += 1) {
    expect(await member.mutation(api.workspaceAssistant.importHistory, { cursor: null })).toBeNull();
  }
  const sessions = await member.query(api.workspaceAssistant.history, {
    environment: "live", search: "historic inbound", paginationOpts: page,
  });
  expect(sessions.page).toMatchObject([{ title: question, days: 7 }]);
  const thread = await member.query(api.workspaceAssistant.thread, {
    sessionId: sessions.page[0]!.id, environment: "live", paginationOpts: page,
  });
  expect(thread.page).toMatchObject([{ question, answer: "Historical answer", status: "complete" }]);
});
