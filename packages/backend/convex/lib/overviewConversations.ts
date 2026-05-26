import type { Id } from "../_generated/dataModel.js";
import type { QueryCtx } from "../_generated/server.js";

export const sentStates = ["sent", "delivered", "read"] as const;

export async function hasSentReply(
  ctx: Pick<QueryCtx, "db">,
  conversationId: Id<"conversations">,
  role: "assistant" | "agent",
) {
  for (const state of sentStates) {
    const message = await ctx.db.query("messages")
      .withIndex("by_conversationId_and_role_and_deliveryState", (q) =>
        q.eq("conversationId", conversationId).eq("role", role).eq("deliveryState", state))
      .first();
    if (message) return true;
  }
  return false;
}

export async function firstCustomerMessage(ctx: Pick<QueryCtx, "db">, conversationId: Id<"conversations">) {
  return ctx.db.query("messages")
    .withIndex("by_conversationId_and_role_and_createdAt", (q) =>
      q.eq("conversationId", conversationId).eq("role", "user"))
    .first();
}
