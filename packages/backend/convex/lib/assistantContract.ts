import { v } from "convex/values";

export const MAX_ASSISTANT_ANSWER = 16_000;

export const assistantScope = v.union(v.literal("workspace"), v.literal("inbox"), v.literal("sandbox"));
export const assistantEnvironment = v.union(v.literal("live"), v.literal("demo"), v.literal("seeded"));
export const generationStatus = v.union(
  v.literal("queued"), v.literal("streaming"), v.literal("complete"), v.literal("failed"), v.literal("cancelled"),
);
export const assistantCategory = v.union(v.literal("analytics"), v.literal("guidance"));
export const assistantEvidence = v.object({ tool: v.string(), days: v.number(), from: v.optional(v.number()), to: v.optional(v.number()) });
