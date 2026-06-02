import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.{js,ts}");
const now = Date.UTC(2026, 10, 24, 12);
const at = Date.UTC(2026, 10, 23, 12);
const prior = Date.UTC(2026, 10, 15, 12);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});

afterEach(() => vi.useRealTimers());

async function setup() {
  const t = convexTest(schema, modules);
  const organizationId = await t.run(async (ctx) => {
    const orgId = await ctx.db.insert("organizations", {
      name: "Ops test", clerkOrgId: "org_ops", createdAt: prior, updatedAt: prior,
    });
    const userId = await ctx.db.insert("users", {
      clerkId: "user_ops", email: "ops@example.com", createdAt: prior, updatedAt: prior,
    });
    await ctx.db.insert("orgMembers", {
      userId, orgId, clerkOrgId: "org_ops", clerkUserId: "user_ops", role: "org:admin",
      createdAt: prior, updatedAt: prior,
    });
    return orgId;
  });
  return { t, organizationId, member: t.withIdentity({ subject: "user_ops", org_id: "org_ops" }) };
}

it("counts pending conversations and deduplicates delivery evidence, contacts, and transcripts", async () => {
  const { t, organizationId, member } = await setup();
  await member.mutation(api.overviewReview.setFirstResponseSla, { minutes: 30 });
  await t.run(async (ctx) => {
    const botId = await ctx.db.insert("botProfiles", {
      organizationId, name: "Bot", defaultLanguage: "en", systemPrompt: "Test", localizedPromptTemplates: {},
      modelPolicy: { primaryModel: "test" }, escalationSettings: { enabled: false }, createdAt: prior, updatedAt: prior,
    });
    const integrationId = await ctx.db.insert("whatsappIntegrations", {
      organizationId, botId, phoneNumberId: "test-phone", businessAccountId: "test-waba",
      enabled: true, connectionStatus: "configured", createdAt: prior, updatedAt: prior,
    });
    const contact = (waId: string, createdAt: number) => ctx.db.insert("whatsappContacts", {
      organizationId, integrationId, botId, waId, optOut: false, lastInboundAt: at, serviceWindowExpiresAt: at,
      createdAt, updatedAt: createdAt,
    });
    const contactId = await contact("628111111111", prior);
    await contact("628111111111", at);
    await contact("6582222222", at);
    const newChat = () => ctx.db.insert("conversations", {
      organizationId, contactId, channel: "whatsapp", status: "open",
      handoffRequested: false, botPaused: false, botReplyState: "idle", serviceWindowExpiringSoon: false,
      lastInboundAt: at, lastMessageAt: at, createdAt: at, updatedAt: at,
    });
    const waitingChat = await newChat();
    const repliedChat = await newChat();
    await newChat();
    const waitingMessage = await ctx.db.insert("messages", {
      organizationId, conversationId: waitingChat, role: "user", source: "whatsapp_inbound",
      contentType: "audio", content: "Recorded voice note", deliveryState: "received", createdAt: at, updatedAt: at,
    });
    await ctx.db.insert("messages", {
      organizationId, conversationId: repliedChat, role: "user", source: "whatsapp_inbound",
      contentType: "text", content: "Hello", deliveryState: "received", createdAt: at, updatedAt: at,
    });
    const voiceMessage = await ctx.db.insert("whatsappMessages", {
      organizationId, integrationId, contactId, conversationId: waitingChat, transcriptMessageId: waitingMessage,
      providerMessageId: "incoming-audio", waId: "628111111111", direction: "inbound", messageType: "audio",
      transportStatus: "received", createdAt: at, updatedAt: at,
    });
    for (const suffix of ["first", "retried"]) {
      await ctx.db.insert("whatsappMedia", {
        organizationId, integrationId, contactId, conversationId: waitingChat, whatsappMessageId: voiceMessage,
        transcriptMessageId: waitingMessage, providerMessageId: "incoming-audio", providerMediaId: "voice-" + suffix,
        mediaType: "audio", downloadStatus: "downloaded", transcriptStatus: "processed", summaryStatus: "not_applicable",
        storageStatus: "not_applicable", processingStatus: "processed", downloadDeadlineAt: at, createdAt: at, updatedAt: at,
      });
    }

    for (const [name, status, attemptCount, deliveredAt] of [
      ["delivered", "read", 1, at + 300],
      ["failed", "failed", 1, undefined],
      ["queued", "queued", 0, undefined],
    ] as const) {
      const messageId = await ctx.db.insert("messages", {
        organizationId, conversationId: repliedChat, role: "agent", source: "operator",
        contentType: "text", content: name, deliveryState: status, createdAt: at + 10, updatedAt: at + 10,
      });
      const whatsappMessageId = await ctx.db.insert("whatsappMessages", {
        organizationId, integrationId, contactId, conversationId: repliedChat, transcriptMessageId: messageId,
        providerMessageId: name, waId: "628111111111", direction: "outbound", messageType: "text",
        transportStatus: status, firstDeliveredAt: deliveredAt, createdAt: at + 10, updatedAt: at + 10,
      });
      for (const suffix of name === "delivered" ? ["first", "retried"] : ["first"]) {
        await ctx.db.insert("outboundQueue", {
          organizationId, integrationId, contactId, conversationId: repliedChat, channel: "whatsapp",
          messageId, whatsappMessageId, idempotencyKey: name + "-" + suffix, payloadType: "text",
          requiresOpenServiceWindow: true, status: status === "read" ? "sent" : status,
          attemptCount, maxAttempts: 3, nextAttemptAt: at, createdAt: at + 10, updatedAt: at + 10,
        });
      }
    }
  });

  const { metrics } = await member.query(api.overviewMetrics.get, { days: 7 });
  expect(metrics.contacts).toMatchObject({ value: 2, previous: 1 });
  expect(metrics.voice).toMatchObject({ value: 1, rows: [
    { label: "Audio notes received", value: 1 }, { label: "Successfully transcribed", value: 1 },
  ] });
  expect(metrics.delivery).toMatchObject({ value: 50, numerator: 1, denominator: 2 });
  expect(metrics.attention?.rows).toEqual([
    { label: "Awaiting reply", value: 1 }, { label: "SLA breached", value: 1 }, { label: "Failed messages", value: 1 },
  ]);
});

it("reports the measured webhook percentile and withholds partial cohorts", async () => {
  const { t, organizationId, member } = await setup();
  const insertEvent = (count: number, options?: { keyBase?: number; timed?: boolean }) => t.run(async (ctx) => {
    for (let i = 1; i <= count; i++) {
      await ctx.db.insert("whatsappWebhookEvents", {
        organizationId, eventKey: "event-" + ((options?.keyBase ?? 0) + i), eventType: "messages", signatureValid: true,
        processingStatus: "normalized", attemptCount: 5, mediaDownloadStatus: "not_applicable", mediaDownloadPriority: "normal",
        rawPayload: "{}", receivedAt: at, lastReceivedAt: at, normalizedAt: options?.timed === false ? undefined : at + i,
        createdAt: at, updatedAt: at,
      });
    }
  });
  await insertEvent(20);
  const measured = await member.query(api.overviewMetrics.get, { days: 7 });
  expect(measured.metrics.webhookEvents).toMatchObject({ value: 20, denominator: 20 });
  expect(measured.metrics.webhookLatency).toMatchObject({ value: 19, rows: [{ label: "Timed events", value: 20 }] });

  await insertEvent(1, { keyBase: 20, timed: false });
  const untimed = await member.query(api.overviewMetrics.get, { days: 7 });
  expect(untimed.metrics.webhookEvents?.value).toBe(21);
  expect(untimed.metrics.webhookLatency).toBeUndefined();

  await insertEvent(580, { keyBase: 21 });
  const overBound = await member.query(api.overviewMetrics.get, { days: 7 });
  expect(overBound.metrics.webhookEvents).toBeUndefined();
  expect(overBound.metrics.webhookLatency).toBeUndefined();
  expect(overBound.metrics.inbound?.value).toBe(0);
});
