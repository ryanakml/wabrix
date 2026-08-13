import { v } from "convex/values";
import type { Id } from "./_generated/dataModel.js";
import { internalMutation } from "./_generated/server.js";

const SEED_WA_IDS = [
  "6282267933452", // Nailan Pratama (ID, open 24h, AI Bot active, voice note, empty Copilot)
  "15558912345",   // Sarah Jenkins (US, open 24h, Operator, handoff, image, note, pre-seeded Copilot)
  "6588901122",    // Alex Chen (SG, open 24h, Operator, assigned, failed outbound queue item)
  "6281199887766", // Rizky Ramadhan (ID, closed, expired 24h, optOut)
] as const;

const SEED_KNOWLEDGE_TITLES = [
  "store-sop-2026.md",
  "wholesale-pricing-2026.md",
] as const;

const SEED_PROVIDER_PREFIX = "seed-inbox:";
const HOUR_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

async function clearSeededForOrg(
  ctx: { db: any },
  organizationId: Id<"organizations">,
) {
  const deleted = {
    contacts: 0,
    conversations: 0,
    messages: 0,
    whatsappMessages: 0,
    whatsappMedia: 0,
    notes: 0,
    outboundQueue: 0,
    assistantSessions: 0,
    assistantTurns: 0,
  };

  for (const waId of SEED_WA_IDS) {
    const contact = await ctx.db
      .query("whatsappContacts")
      .withIndex("by_org_wa_id", (q: any) =>
        q.eq("organizationId", organizationId).eq("waId", waId),
      )
      .first();
    if (!contact) continue;

    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_contact", (q: any) => q.eq("contactId", contact._id))
      .collect();

    for (const conversation of conversations) {
      const notes = await ctx.db
        .query("conversationNotes")
        .withIndex("by_conversation_created_at", (q: any) =>
          q.eq("conversationId", conversation._id),
        )
        .collect();
      for (const note of notes) {
        await ctx.db.delete(note._id);
        deleted.notes += 1;
      }

      const sessions = await ctx.db
        .query("assistantSessions")
        .filter((q: any) => q.eq(q.field("conversationId"), conversation._id))
        .collect();
      for (const session of sessions) {
        const turns = await ctx.db
          .query("assistantTurns")
          .withIndex("by_session", (q: any) => q.eq("sessionId", session._id))
          .collect();
        for (const turn of turns) {
          await ctx.db.delete(turn._id);
          deleted.assistantTurns += 1;
        }
        await ctx.db.delete(session._id);
        deleted.assistantSessions += 1;
      }

      const waMsgs = await ctx.db
        .query("whatsappMessages")
        .withIndex("by_conversation_created_at", (q: any) =>
          q.eq("conversationId", conversation._id),
        )
        .collect();
      for (const waMsg of waMsgs) {
        const mediaRows = await ctx.db
          .query("whatsappMedia")
          .withIndex("by_whatsapp_message", (q: any) =>
            q.eq("whatsappMessageId", waMsg._id),
          )
          .collect();
        for (const media of mediaRows) {
          await ctx.db.delete(media._id);
          deleted.whatsappMedia += 1;
        }
        await ctx.db.delete(waMsg._id);
        deleted.whatsappMessages += 1;
      }

      const msgs = await ctx.db
        .query("messages")
        .withIndex("by_conversation_created_at", (q: any) =>
          q.eq("conversationId", conversation._id),
        )
        .collect();
      for (const msg of msgs) {
        const queueJobs = await ctx.db
          .query("outboundQueue")
          .withIndex("by_message_id", (q: any) => q.eq("messageId", msg._id))
          .collect();
        for (const job of queueJobs) {
          await ctx.db.delete(job._id);
          deleted.outboundQueue += 1;
        }
        await ctx.db.delete(msg._id);
        deleted.messages += 1;
      }

      await ctx.db.delete(conversation._id);
      deleted.conversations += 1;
    }

    await ctx.db.delete(contact._id);
    deleted.contacts += 1;
  }

  const sources = await ctx.db
    .query("knowledgeSources")
    .withIndex("by_org_created_at", (q: any) => q.eq("organizationId", organizationId))
    .collect();
  for (const src of sources) {
    if (!SEED_KNOWLEDGE_TITLES.includes(src.title)) continue;
    const chunks = await ctx.db
      .query("knowledgeChunks")
      .withIndex("by_source", (q: any) => q.eq("sourceId", src._id))
      .collect();
    for (const chunk of chunks) {
      await ctx.db.delete(chunk._id);
    }
    await ctx.db.delete(src._id);
  }

  return deleted;
}

export const clearInboxShowcase = internalMutation({
  args: { clerkOrgId: v.string() },
  handler: async (ctx, { clerkOrgId }) => {
    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", clerkOrgId))
      .unique();
    if (!org) throw new Error(`Organization not found: ${clerkOrgId}`);
    return clearSeededForOrg(ctx, org._id);
  },
});

export const seedInboxShowcase = internalMutation({
  args: { clerkOrgId: v.string(), clerkUserId: v.string() },
  handler: async (ctx, { clerkOrgId, clerkUserId }) => {
    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", clerkOrgId))
      .unique();
    if (!org) throw new Error(`Organization not found: ${clerkOrgId}`);

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkUserId))
      .unique();
    if (!user) throw new Error(`User not found: ${clerkUserId}`);

    const integration = await ctx.db
      .query("whatsappIntegrations")
      .withIndex("by_org", (q) => q.eq("organizationId", org._id))
      .first();
    if (!integration) {
      throw new Error(`No whatsappIntegrations row found for org ${clerkOrgId}`);
    }
    const fallbackBot = integration.botId
      ? null
      : await ctx.db
          .query("botProfiles")
          .withIndex("by_org", (q) => q.eq("organizationId", org._id))
          .first();
    const botId = integration.botId ?? fallbackBot?._id;
    if (!botId) {
      throw new Error(`No botProfiles row found for org ${clerkOrgId}`);
    }

    // Reset any prior showcase rows first so the seed is idempotent while leaving real threads untouched.
    await clearSeededForOrg(ctx, org._id);

    const now = Date.now();
    const authorDisplayName =
      [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
      user.email ||
      "Operator";

    async function insertLinkedMessage(params: {
      conversationId: Id<"conversations">;
      contactId: Id<"whatsappContacts">;
      waId: string;
      role: "user" | "assistant" | "agent";
      source: string;
      content: string;
      contentType: "text" | "audio" | "image";
      deliveryState: "received" | "queued" | "sent" | "delivered" | "read" | "failed";
      createdAt: number;
      seedKey: string;
      failureCode?: string;
      failureMessage?: string;
      media?: {
        mediaType: "audio" | "image";
        mimeType: string;
        fileName: string;
        transcript?: string;
        summary?: string;
      };
    }) {
      const msgId = await ctx.db.insert("messages", {
        organizationId: org!._id,
        conversationId: params.conversationId,
        role: params.role,
        source: params.source,
        content: params.content,
        contentType: params.contentType,
        deliveryState: params.deliveryState,
        createdAt: params.createdAt,
        updatedAt: params.createdAt,
      });

      const waMsgId = await ctx.db.insert("whatsappMessages", {
        organizationId: org!._id,
        integrationId: integration!._id,
        conversationId: params.conversationId,
        contactId: params.contactId,
        transcriptMessageId: msgId,
        providerMessageId: `${SEED_PROVIDER_PREFIX}${params.seedKey}`,
        waId: params.waId,
        direction: params.role === "user" ? "inbound" : "outbound",
        messageType: params.contentType,
        transportStatus: params.deliveryState,
        failureCode: params.failureCode,
        failureMessage: params.failureMessage,
        rawSummary: params.content,
        createdAt: params.createdAt,
        updatedAt: params.createdAt,
      });

      await ctx.db.patch(msgId, { transportMessageId: waMsgId });

      if (params.media) {
        const mediaId = await ctx.db.insert("whatsappMedia", {
          organizationId: org!._id,
          integrationId: integration!._id,
          conversationId: params.conversationId,
          contactId: params.contactId,
          whatsappMessageId: waMsgId,
          transcriptMessageId: msgId,
          providerMessageId: `${SEED_PROVIDER_PREFIX}${params.seedKey}`,
          providerMediaId: `${SEED_PROVIDER_PREFIX}media:${params.seedKey}`,
          mediaType: params.media.mediaType,
          mimeType: params.media.mimeType,
          fileName: params.media.fileName,
          transcript: params.media.transcript,
          summary: params.media.summary,
          downloadStatus: "not_required",
          transcriptStatus: params.media.transcript ? "processed" : "not_applicable",
          summaryStatus: params.media.summary ? "processed" : "not_applicable",
          storageStatus: "not_applicable",
          processingStatus: "processed",
          downloadDeadlineAt: params.createdAt + 24 * HOUR_MS,
          createdAt: params.createdAt,
          updatedAt: params.createdAt,
        });
        await ctx.db.patch(msgId, { whatsappMediaId: mediaId });
      }

      return { msgId, waMsgId };
    }

    // 1. Nailan Pratama: Open 24h window + AI Bot handling (locked reply input) + Voice note + Empty Copilot
    {
      const waId = "6282267933452";
      const t1 = now - 42 * MIN_MS;
      const t2 = now - 40 * MIN_MS;
      const t3 = now - 39 * MIN_MS;
      const expiresAt = now + 23 * HOUR_MS + 14 * MIN_MS;

      const contactId = await ctx.db.insert("whatsappContacts", {
        organizationId: org._id,
        integrationId: integration._id,
        botId,
        waId,
        profileName: "Nailan Pratama",
        countryCode: "ID",
        optOut: false,
        lastInboundAt: t2,
        serviceWindowExpiresAt: expiresAt,
        createdAt: t1,
        updatedAt: t3,
      });

      const conversationId = await ctx.db.insert("conversations", {
        organizationId: org._id,
        channel: "whatsapp",
        contactId,
        status: "open",
        handoffRequested: false,
        botPaused: false,
        botReplyState: "idle",
        serviceWindowExpiresAt: expiresAt,
        serviceWindowExpiringSoon: false,
        lastInboundAt: t2,
        lastMessageAt: t3,
        lastMessagePreview: "Voice note · Paket bundling reseller ready stock via J&T",
        createdAt: t1,
        updatedAt: t3,
      });
      await ctx.db.patch(contactId, { activeConversationId: conversationId });

      await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "user",
        source: "whatsapp_inbound",
        content: "Siang kak, mau tanya ketersediaan stok untuk reseller minggu ini.",
        contentType: "text",
        deliveryState: "received",
        createdAt: t1,
        seedKey: "nailan-1",
      });
      await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "user",
        source: "whatsapp_inbound",
        content: "[Voice note transcript]: Halo kak, apakah paket bundling reseller ready untuk dikirim hari ini via J&T?",
        contentType: "audio",
        deliveryState: "received",
        createdAt: t2,
        seedKey: "nailan-2",
        media: {
          mediaType: "audio",
          mimeType: "audio/ogg",
          fileName: "voice-nailan.ogg",
          transcript: "Halo kak, apakah paket bundling reseller ready untuk dikirim hari ini via J&T?",
        },
      });
      const botMsg = await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "assistant",
        source: "ai_auto_reply",
        content: "Halo Kak Nailan! Paket bundling reseller ready stock di gudang kami. Pemesanan sebelum pukul 14:00 WIB dikirim di hari yang sama via J&T Express.",
        contentType: "text",
        deliveryState: "read",
        createdAt: t3,
        seedKey: "nailan-3",
      });
      await ctx.db.patch(conversationId, {
        lastAutoReplyAt: t3,
        lastAutoReplyMessageId: botMsg.msgId,
        lastAutoReplyInboundAt: t2,
      });
    }

    // 2. Sarah Jenkins: Open 24h window + Operator takeover + Handoff + Image + Internal Note + Pre-seeded Copilot
    {
      const waId = "15558912345";
      const t1 = now - 3 * HOUR_MS;
      const t2 = now - 2 * HOUR_MS - 58 * MIN_MS;
      const t3 = now - 2 * HOUR_MS - 55 * MIN_MS;
      const expiresAt = now + 21 * HOUR_MS + 5 * MIN_MS;

      const contactId = await ctx.db.insert("whatsappContacts", {
        organizationId: org._id,
        integrationId: integration._id,
        botId,
        waId,
        profileName: "Sarah Jenkins",
        countryCode: "US",
        optOut: false,
        lastInboundAt: t1,
        serviceWindowExpiresAt: expiresAt,
        createdAt: t1,
        updatedAt: t3,
      });

      const conversationId = await ctx.db.insert("conversations", {
        organizationId: org._id,
        channel: "whatsapp",
        contactId,
        assignedUserId: user._id,
        assignedClerkUserId: user.clerkId,
        assignedUserName: authorDisplayName,
        status: "open",
        handoffRequested: true,
        botPaused: true,
        botReplyState: "idle",
        serviceWindowExpiresAt: expiresAt,
        serviceWindowExpiringSoon: false,
        lastInboundAt: t1,
        lastMessageAt: t2,
        lastMessagePreview: "Order #WB-102 arrived with damaged outer seal",
        createdAt: t1,
        updatedAt: t3,
      });
      await ctx.db.patch(contactId, { activeConversationId: conversationId });

      await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "user",
        source: "whatsapp_inbound",
        content: "Hi team, my order #WB-102 just arrived and one of the glass bottles inside was cracked.",
        contentType: "image",
        deliveryState: "received",
        createdAt: t1,
        seedKey: "sarah-1",
        media: {
          mediaType: "image",
          mimeType: "image/jpeg",
          fileName: "order-wb102-unboxing.jpg",
          summary: "Outer carton corner dented; inner glass bottle seal broken.",
        },
      });
      await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "assistant",
        source: "ai_auto_reply",
        content: "I am sorry your order arrived damaged, Sarah. I have paused automated replies and flagged a specialist to assist with your replacement.",
        contentType: "text",
        deliveryState: "read",
        createdAt: t2,
        seedKey: "sarah-2",
      });

      await ctx.db.insert("conversationNotes", {
        organizationId: org._id,
        conversationId,
        authorUserId: user._id,
        authorClerkUserId: user.clerkId,
        authorDisplayName,
        body: "Photo verified — eligible for prepaid replacement #WB-102-R.",
        createdAt: t3,
        updatedAt: t3,
      });

      // Seed 1 persisted Inbox Copilot session/turn so pre-existing Copilot UI can be inspected
      const sessionId = await ctx.db.insert("assistantSessions", {
        organizationId: org._id,
        userId: user._id,
        scope: "inbox",
        environment: "live",
        conversationId,
        title: "Summarize what happened and draft a reply",
        snippet: "Sarah reported a cracked glass bottle in order #WB-102.",
        searchText: "Summarize what happened and draft a reply",
        category: "guidance",
        days: 30,
        updatedAt: t3,
      });
      await ctx.db.insert("assistantTurns", {
        organizationId: org._id,
        userId: user._id,
        sessionId,
        requestId: `${SEED_PROVIDER_PREFIX}sarah-copilot-1`,
        question: "Summarize what happened and draft a reply",
        answer: [
          "**What happened**",
          "- Sarah reported a cracked glass bottle in order `#WB-102` with an unboxing photo.",
          "- Bot paused and handed off to an operator; internal note confirms replacement `#WB-102-R` is approved.",
          "",
          "```draft",
          "Hi Sarah, so sorry about the damaged bottle in order #WB-102! We've approved free replacement #WB-102-R for you—could you confirm your shipping address so we can ship it right away?",
          "```",
        ].join("\n"),
        days: 30,
        metricKeys: [],
        status: "complete",
        attempt: 1,
        createdAt: t3,
        cutoff: t3,
        evidence: [],
      });
    }

    // 3. Alex Chen: Open 24h window + Operator + Failed outbound delivery item in outboundQueue
    {
      const waId = "6588901122";
      const t1 = now - 5 * HOUR_MS;
      const t2 = now - 4 * HOUR_MS - 50 * MIN_MS;
      const expiresAt = now + 19 * HOUR_MS;

      const contactId = await ctx.db.insert("whatsappContacts", {
        organizationId: org._id,
        integrationId: integration._id,
        botId,
        waId,
        profileName: "Alex Chen",
        countryCode: "SG",
        optOut: false,
        lastInboundAt: t1,
        serviceWindowExpiresAt: expiresAt,
        createdAt: t1,
        updatedAt: t2,
      });

      const conversationId = await ctx.db.insert("conversations", {
        organizationId: org._id,
        channel: "whatsapp",
        contactId,
        assignedUserId: user._id,
        assignedClerkUserId: user.clerkId,
        assignedUserName: authorDisplayName,
        status: "open",
        handoffRequested: false,
        botPaused: true,
        botReplyState: "idle",
        serviceWindowExpiresAt: expiresAt,
        serviceWindowExpiringSoon: false,
        lastInboundAt: t1,
        lastMessageAt: t2,
        lastMessagePreview: "Could you share Tier-1 pricing for 60 units?",
        createdAt: t1,
        updatedAt: t2,
      });
      await ctx.db.patch(contactId, { activeConversationId: conversationId });

      await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "user",
        source: "whatsapp_inbound",
        content: "Hi, could you share Tier-1 wholesale pricing for 60 units shipped to Singapore?",
        contentType: "text",
        deliveryState: "received",
        createdAt: t1,
        seedKey: "alex-1",
      });

      const failedReply = await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "agent",
        source: "inbox_manual_reply",
        content: "Hi Alex! For 60 units you qualify for our 25% wholesale tier. Sending your quote now.",
        contentType: "text",
        deliveryState: "failed",
        createdAt: t2,
        seedKey: "alex-2",
        failureCode: "131047",
        failureMessage: "Simulated Meta delivery failure for QA testing.",
      });

      await ctx.db.insert("outboundQueue", {
        organizationId: org._id,
        integrationId: integration._id,
        conversationId,
        contactId,
        channel: "whatsapp",
        messageId: failedReply.msgId,
        whatsappMessageId: failedReply.waMsgId,
        idempotencyKey: `${SEED_PROVIDER_PREFIX}alex-queue-1`,
        payloadType: "text",
        requiresOpenServiceWindow: true,
        status: "failed",
        attemptCount: 5,
        maxAttempts: 5,
        nextAttemptAt: t2,
        lastAttemptAt: t2,
        failureCode: "131047",
        failureMessage: "Simulated Meta delivery failure for QA testing.",
        createdAt: t2,
        updatedAt: t2,
      });
    }

    // 4. Rizky Ramadhan: Closed conversation + Expired 24h window + Opt-out
    {
      const waId = "6281199887766";
      const t1 = now - 36 * HOUR_MS;
      const t2 = now - 35 * HOUR_MS;
      const expiresAt = now - 12 * HOUR_MS;

      const contactId = await ctx.db.insert("whatsappContacts", {
        organizationId: org._id,
        integrationId: integration._id,
        botId,
        waId,
        profileName: "Rizky Ramadhan",
        countryCode: "ID",
        optOut: true,
        optOutReason: "Customer sent BERHENTI",
        optOutUpdatedAt: t2,
        lastInboundAt: t2,
        serviceWindowExpiresAt: expiresAt,
        createdAt: t1,
        updatedAt: t2,
      });

      const conversationId = await ctx.db.insert("conversations", {
        organizationId: org._id,
        channel: "whatsapp",
        contactId,
        status: "closed",
        handoffRequested: false,
        botPaused: true,
        botReplyState: "idle",
        serviceWindowExpiresAt: expiresAt,
        serviceWindowExpiringSoon: false,
        lastInboundAt: t2,
        lastMessageAt: t2,
        lastMessagePreview: "BERHENTI",
        createdAt: t1,
        updatedAt: t2,
      });
      await ctx.db.patch(contactId, { activeConversationId: conversationId });

      await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "user",
        source: "whatsapp_inbound",
        content: "Terima kasih infonya kak, sudah cukup.",
        contentType: "text",
        deliveryState: "received",
        createdAt: t1,
        seedKey: "rizky-1",
      });
      await insertLinkedMessage({
        conversationId,
        contactId,
        waId,
        role: "user",
        source: "whatsapp_inbound",
        content: "BERHENTI",
        contentType: "text",
        deliveryState: "received",
        createdAt: t2,
        seedKey: "rizky-2",
      });
    }

    return {
      ok: true,
      seededThreads: SEED_WA_IDS.length,
      organizationId: org._id,
      botId: integration.botId,
    };
  },
});

export const insertSeededKnowledge = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    botId: v.id("botProfiles"),
    title: v.string(),
    markdownContent: v.string(),
    chunks: v.array(
      v.object({
        text: v.string(),
        embedding: v.array(v.number()),
        tokenEstimate: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const sourceId = await ctx.db.insert("knowledgeSources", {
      organizationId: args.organizationId,
      botId: args.botId,
      title: args.title,
      sourceType: "inline",
      status: "ready",
      sourceVendor: "inline",
      originalFormat: "markdown",
      markdownContent: args.markdownContent,
      chunkCount: args.chunks.length,
      embeddingModel: "gemini-embedding-001",
      lastIngestedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    for (let i = 0; i < args.chunks.length; i += 1) {
      const chunk = args.chunks[i]!;
      await ctx.db.insert("knowledgeChunks", {
        organizationId: args.organizationId,
        botId: args.botId,
        sourceId,
        chunkIndex: i,
        text: chunk.text,
        embedding: chunk.embedding,
        tokenEstimate: chunk.tokenEstimate,
        createdAt: now,
      });
    }
    return sourceId;
  },
});

export const attachSeededRagSources = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    sopSourceId: v.id("knowledgeSources"),
  },
  handler: async (ctx, { organizationId, sopSourceId }) => {
    for (const waId of ["6282267933452", "15558912345"] as const) {
      const contact = await ctx.db
        .query("whatsappContacts")
        .withIndex("by_org_wa_id", (q) =>
          q.eq("organizationId", organizationId).eq("waId", waId),
        )
        .first();
      if (!contact?.activeConversationId) continue;
      const msgs = await ctx.db
        .query("messages")
        .withIndex("by_conversation_created_at", (q) =>
          q.eq("conversationId", contact.activeConversationId!),
        )
        .collect();
      for (const m of msgs) {
        if (m.role === "assistant") {
          await ctx.db.patch(m._id, {
            overviewAiReply: { latencyMs: 1120, sourceIds: [sopSourceId] },
          });
        }
      }
    }
  },
});
