"use node";

import { v } from "convex/values";
import { internal } from "./_generated/api.js";
import { internalAction } from "./_generated/server.js";
import { chunkMarkdown, embedTexts, estimateTokenCount } from "./lib/knowledge.js";

const SOP_DOC = {
  title: "store-sop-2026.md",
  markdown: [
    "# Store SOP & Fulfillment Policy (2026)",
    "",
    "## §2.1 Operating Hours & Same-Day Dispatch",
    "Customer support and warehouse fulfillment run Monday-Friday, 09:00-17:00 WIB.",
    "Reseller skincare bundling packages are ready stock in our Jakarta warehouse.",
    "Orders confirmed before 14:00 WIB are dispatched the same day via J&T Express.",
    "Orders received after 14:00 WIB or on weekends are queued for the next business morning at 09:00 WIB.",
    "",
    "## §4.3 Damaged Items & 7-Day Return SLA",
    "Customers can submit return or replacement claims within 7 days of delivery with clear photo or unboxing video verification.",
    "Return shipping is waived for broken glassware upon photo verification, and free prepaid replacements are issued within 24 hours.",
  ].join("\n"),
};

const WHOLESALE_DOC = {
  title: "wholesale-pricing-2026.md",
  markdown: [
    "# Wholesale & International Shipping (2026)",
    "",
    "## B2B Tier-1 Volume Discounts",
    "Corporate and wholesale orders of 50 units or more unlock a 25% discount off MSRP and free custom logo sleeves.",
    "Orders under 50 units use standard retail catalog pricing.",
    "",
    "## Singapore & International Priority Shipping",
    "International Priority to Singapore delivers in 2-4 business days for orders placed before 14:00 WIB, including automated customs clearance and WhatsApp tracking updates.",
  ].join("\n"),
};

export const seedFullShowcase = internalAction({
  args: { clerkOrgId: v.string(), clerkUserId: v.string() },
  handler: async (ctx, args): Promise<{ ok: boolean; seededThreads: number; seededDocs: number }> => {
    const base = (await ctx.runMutation(internal.inboxSeed.seedInboxShowcase, args)) as {
      ok: boolean;
      seededThreads: number;
      organizationId: any;
      botId: any;
    };

    const apiKey =
      process.env.PLATFORM_ASSISTANT_GOOGLE_API_KEY?.trim() ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("Missing Gemini API key for seeding Knowledge Base embeddings.");
    }

    const docs = [SOP_DOC, WHOLESALE_DOC];
    let sopSourceId: any = null;

    for (const doc of docs) {
      const textChunks = chunkMarkdown(doc.markdown);
      const embeddings = await embedTexts({ texts: textChunks, apiKey });
      const sourceId = await ctx.runMutation(internal.inboxSeed.insertSeededKnowledge, {
        organizationId: base.organizationId,
        botId: base.botId,
        title: doc.title,
        markdownContent: doc.markdown,
        chunks: textChunks.map((text, idx) => ({
          text,
          embedding: embeddings[idx] ?? [],
          tokenEstimate: estimateTokenCount(text),
        })),
      });
      if (doc.title === SOP_DOC.title) sopSourceId = sourceId;
    }

    if (sopSourceId) {
      await ctx.runMutation(internal.inboxSeed.attachSeededRagSources, {
        organizationId: base.organizationId,
        sopSourceId,
      });
    }

    return { ok: true, seededThreads: base.seededThreads, seededDocs: docs.length };
  },
});
