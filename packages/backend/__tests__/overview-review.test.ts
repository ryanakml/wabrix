import { convexTest } from "convex-test";
import { afterEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.{js,ts}");
const dayMs = 86_400_000;
const now = Date.UTC(2026, 10, 24, 12);
const at = Date.UTC(2026, 10, 23, 12);

afterEach(() => vi.useRealTimers());

it("requires explicit resolution evidence and counts only evaluated knowledge questions", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(at);
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const organizationId = await ctx.db.insert("organizations", { name: "Test", clerkOrgId: "org_test", createdAt: at, updatedAt: at });
    const userId = await ctx.db.insert("users", { clerkId: "user_review", email: "review@example.com", createdAt: at, updatedAt: at });
    await ctx.db.insert("orgMembers", {
      userId, clerkUserId: "user_review", orgId: organizationId, clerkOrgId: "org_test", role: "org:admin", createdAt: at, updatedAt: at,
    });
    const botId = await ctx.db.insert("botProfiles", {
      organizationId, name: "Bot", defaultLanguage: "en", systemPrompt: "Answer.", localizedPromptTemplates: {},
      modelPolicy: { primaryModel: "test" }, escalationSettings: { enabled: false }, createdAt: at, updatedAt: at,
    });
    const sourceId = await ctx.db.insert("knowledgeSources", {
      organizationId, botId, title: "Refund policy", sourceType: "inline", status: "ready", sourceVendor: "inline",
      originalFormat: "plain_text", markdownContent: "Refunds processed in five days.", chunkCount: 1, lastIngestedAt: at,
      createdAt: at, updatedAt: at,
    });
    const base = {
      organizationId, channel: "whatsapp" as const, status: "open" as const, handoffRequested: false,
      botPaused: false, botReplyState: "idle" as const, serviceWindowExpiringSoon: false,
      lastInboundAt: at, lastMessageAt: at, createdAt: at, updatedAt: at,
    };
    const chat = await ctx.db.insert("conversations", base);
    const gapChat = await ctx.db.insert("conversations", base);
    const message = async (conversationId: typeof chat) => ctx.db.insert("messages", {
      organizationId, conversationId, role: "user", source: "whatsapp_inbound", contentType: "text",
      content: "How long does it take?", deliveryState: "received", createdAt: at, updatedAt: at,
    });
    const userMessageId = await message(chat);
    const gapMessageId = await message(gapChat);
    const replyId = await ctx.db.insert("messages", {
      organizationId, conversationId: chat, role: "assistant", source: "bot_orchestrator", contentType: "text",
      content: "Five days.", deliveryState: "delivered", createdAt: at + 4200, updatedAt: at + 4200,
      overviewAiReply: { latencyMs: 1600, sourceIds: [sourceId, sourceId], sourceMessageId: userMessageId },
    });
    await ctx.db.patch(chat, { lastMessagePreview: "Five days.", lastMessageAt: at + 4200 });
    const otherOrgId = await ctx.db.insert("organizations", { name: "Other", clerkOrgId: "org_other", createdAt: at, updatedAt: at });
    const otherChat = await ctx.db.insert("conversations", { ...base, organizationId: otherOrgId, lastInboundAt: at + 1000 });
    return { chat, gapChat, replyId, userMessageId, gapMessageId, organizationId, otherChat };
  });

  const member = t.withIdentity({ subject: "user_review", org_id: "org_test" });
  await expect(member.mutation(api.inbox.setConversationStatus, {
    conversationId: ids.chat, status: "closed", resolution: "ai_only",
  })).rejects.toThrow("completion evidence");
  await member.mutation(api.inbox.setConversationStatus, { conversationId: ids.gapChat, status: "closed" });
  await member.mutation(api.inbox.setConversationStatus, {
    conversationId: ids.chat, status: "closed", resolution: "ai_only", resolutionEvidence: "Customer confirmed the refund question was answered.",
  });
  await member.mutation(api.overviewReview.reviewKnowledge, {
    userMessageId: ids.userMessageId, replyId: ids.replyId, groundednessPassed: true, knowledgeOutcome: "met",
    evidence: "Answer matches the timing stated in Refund policy.",
  });
  await member.mutation(api.overviewReview.reviewKnowledge, {
    userMessageId: ids.gapMessageId, knowledgeOutcome: "missing_knowledge", gapTopic: "Warranty",
    evidence: "The published help has no warranty coverage terms.",
  });
  await expect(member.mutation(api.overviewReview.reviewKnowledge, {
    userMessageId: ids.gapMessageId, replyId: ids.replyId, groundednessPassed: true, evidence: "Same answer.",
  })).rejects.toThrow("same conversation");

  vi.setSystemTime(now);
  const before = await member.query(api.overviewMetrics.get, { days: 7 });
  expect(before.metrics.resolution).toBeUndefined();
  expect(before.metrics.groundedness).toMatchObject({ value: 100, denominator: 1 });
  expect(before.metrics.gapRate).toMatchObject({ value: 50, denominator: 2 });
  expect(before.metrics.gaps?.rows).toEqual([{ label: "Warranty", value: 1 }]);
  expect(before.metrics.knowledgeReplies?.rows).toEqual([{ label: "Refund policy", value: 1 }]);
  expect(before.metrics.replyLatency).toMatchObject({ value: 1600, secondary: 1600 });

  await member.mutation(api.inbox.setConversationStatus, { conversationId: ids.gapChat, status: "closed", resolution: "unresolved" });
  for (let offset = 1; offset <= 7; offset += 1) {
    await member.mutation(api.overviewReview.recordOperatingCost, {
      dayStart: Date.UTC(2026, 10, 24) - offset * dayMs,
      modelUsd: 1, transcriptionUsd: 0.5, retrievalUsd: 0.5, reference: "daily test invoice",
    });
  }
  const after = await member.query(api.overviewMetrics.get, { days: 7 });
  expect(after.metrics.resolution).toMatchObject({ value: 50, numerator: 1, denominator: 2 });
  expect(after.metrics.cost).toMatchObject({ value: 14, secondary: 14 });

  await expect(t.query(api.overviewMetrics.getRecentAnalysis, {})).rejects.toThrow("Unauthenticated");
  const session = await member.mutation(internal.overviewMetrics.saveAnalysis, {
    organizationId: ids.organizationId, from: after.from, to: after.to, question: "Refund policy?", answer: "One assisted reply used it.",
  });
  expect((await member.query(api.overviewMetrics.getRecentAnalysis, {})).chats).toEqual([session]);

  const recent = await member.query(api.dashboard.getOverviewRecentMessagesState, {});
  expect(recent.clerkOrgId).toBe("org_test");
  expect(recent.recentMessages).toHaveLength(2);
  expect(recent.recentMessages).toContainEqual(expect.objectContaining({
    conversationId: ids.chat, latestIncomingPreview: "How long does it take?", latestIncomingAt: at,
  }));
  const thread = await member.query(api.inbox.getInboxConversationThread, { conversationId: ids.chat });
  expect(thread.conversation?.messages.map((message) => message.content))
    .toEqual(["How long does it take?", "Five days."]);
  const inaccessible = await member.query(api.inbox.getInboxConversationThread, { conversationId: ids.otherChat });
  expect(inaccessible.conversation).toBeNull();
});
