import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const { generateText } = vi.hoisted(() => ({ generateText: vi.fn() }));

vi.mock("ai", () => ({ generateText }));
vi.mock("@ai-sdk/google", () => ({
  createGoogleGenerativeAI: () => (model: string) => model,
}));

const modules = import.meta.glob("../convex/**/*.{js,ts}");
const now = Date.UTC(2026, 10, 24, 12);
const sampleAt = Date.UTC(2026, 10, 23, 15);

beforeEach(() => {
  generateText.mockReset();
  vi.useFakeTimers();
  vi.setSystemTime(now);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function makeWorkspace() {
  const t = convexTest(schema, modules);
  const { orgId, otherOrgId } = await t.run(async (ctx) => {
    const orgId = await ctx.db.insert("organizations", {
      name: "Analysis test", clerkOrgId: "org_analysis", createdAt: sampleAt, updatedAt: sampleAt,
    });
    const otherOrgId = await ctx.db.insert("organizations", {
      name: "Another workspace", clerkOrgId: "org_other", createdAt: sampleAt, updatedAt: sampleAt,
    });
    for (const subject of ["user_analysis", "user_colleague"]) {
      const userId = await ctx.db.insert("users", {
        clerkId: subject, email: subject + "@example.com", createdAt: sampleAt, updatedAt: sampleAt,
      });
      await ctx.db.insert("orgMembers", {
        orgId, userId, clerkOrgId: "org_analysis", clerkUserId: subject, role: "org:member",
        createdAt: sampleAt, updatedAt: sampleAt,
      });
    }
    return { orgId, otherOrgId };
  });
  const member = t.withIdentity({ subject: "user_analysis", org_id: "org_analysis" });
  const colleague = t.withIdentity({ subject: "user_colleague", org_id: "org_analysis" });
  return { t, orgId, otherOrgId, member, colleague };
}

it("sends the same period and authorized metrics shown on Overview to the AI provider", async () => {
  const { t, orgId, otherOrgId, member, colleague } = await makeWorkspace();
  vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "isolated-test-key");
  await t.run(async (ctx) => {
    await ctx.db.insert("botProfiles", {
      organizationId: orgId, name: "Bot", defaultLanguage: "en", systemPrompt: "Test",
      localizedPromptTemplates: {}, modelPolicy: { primaryModel: "gemini-2.5-flash" },
      escalationSettings: { enabled: false }, createdAt: sampleAt, updatedAt: sampleAt,
    });
    await ctx.db.insert("modelProviderSettings", {
      organizationId: orgId, providerType: "google", modelId: "gemini-2.5-flash",
      temperature: 0.2, maxTokens: 700, isActive: true, createdAt: sampleAt, updatedAt: sampleAt,
    });
  });
  for (const [id, at, count, region] of [
    [orgId, sampleAt, 73, "ID"],
    [orgId, sampleAt, 27, "SG"],
    [orgId, Date.UTC(2026, 10, 16), 50, "ID"],
    [orgId, now, 999, "MY"],
    [otherOrgId, sampleAt, 654, "AU"],
  ] as const) {
    await t.mutation(internal.billing.incrementUsageCountersMutation, {
      organizationId: id, now: at, inboundMessageCount: count, inboundCountryCode: region,
    });
  }
  const dashboard = await member.query(api.overviewMetrics.get, { days: 7 });
  expect(dashboard).toMatchObject({ from: Date.UTC(2026, 10, 17), to: Date.UTC(2026, 10, 24) });
  expect(dashboard.metrics.inbound).toMatchObject({
    value: 100,
    previous: 50,
    rows: [{ label: "ID", value: 73 }, { label: "SG", value: 27 }],
  });

  generateText.mockResolvedValue({
    text: "100 inbound messages were recorded, up from 50.",
    usage: { inputTokens: 9, outputTokens: 12, totalTokens: 21 },
  });
  const answer = await member.action(api.overviewAnalysis.analyze, {
    question: "How many inbound messages did we receive?",
    days: 7,
    keys: ["inbound", "groundedness", "inbound"],
  });
  expect(generateText).toHaveBeenCalledTimes(1);
  const prompt = generateText.mock.calls[0]?.[0]?.prompt as string;
  const payload = prompt.split("Relevant business knowledge:\n")[1]?.split("\n\nLatest user message:")[0];
  expect(JSON.parse(payload)).toEqual({
    from: dashboard.from, to: dashboard.to,
    metrics: { inbound: dashboard.metrics.inbound, groundedness: null },
  });
  expect(answer).toMatchObject({
    from: dashboard.from, to: dashboard.to, answer: "100 inbound messages were recorded, up from 50.",
  });
  expect((await member.query(api.overviewMetrics.getRecentAnalysis, {})).chats).toContainEqual(answer);
  expect((await colleague.query(api.overviewMetrics.getRecentAnalysis, {})).chats).toEqual([]);

  const usage = await t.query(internal.billing.getUsageGuardState, { organizationId: orgId });
  expect(usage.usage.aiTokens).toBe(21);
});

it("handles missing metrics locally and rejects analysis outside an authenticated workspace", async () => {
  const { t, member } = await makeWorkspace();
  const request = { question: "What was the groundedness score?", keys: ["groundedness"] as const, days: 30 as const };
  const args = { ...request, keys: [...request.keys] };
  const data = await member.query(api.overviewMetrics.get, { days: request.days });
  expect(data.metrics.groundedness).toBeUndefined();

  const answer = await member.action(api.overviewAnalysis.analyze, args);
  expect(answer.answer).toBe("Not enough data to analyze the selected metrics for this period.");
  await expect(t.action(api.overviewAnalysis.analyze, args)).rejects.toThrow("Unauthenticated");
  await expect(t.withIdentity({ subject: "outsider", org_id: "org_analysis" })
    .action(api.overviewAnalysis.analyze, args)).rejects.toThrow("Membership not found");
  expect(generateText).not.toHaveBeenCalled();
});

it("reports missing provider setup before sending an available metric to a model", async () => {
  const { member } = await makeWorkspace();
  const request = { question: "How many inbound messages?", keys: ["inbound" as const], days: 7 as const };
  await expect(member.action(api.overviewAnalysis.analyze, request))
    .rejects.toThrow("OVERVIEW_AI_PROVIDER_REQUIRED");
  expect(generateText).not.toHaveBeenCalled();
});
