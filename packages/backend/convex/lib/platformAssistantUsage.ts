import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel.js";
import type { MutationCtx, QueryCtx } from "../_generated/server.js";
import { DAY_MS } from "./overviewContract.js";
import { ASSISTANT_LEASE_MS, platformAssistantModelId, platformAssistantPolicy } from "./platformAssistantPolicy.js";

type Run = Doc<"platformAssistantRuns">;

export function getPlatformRun(ctx: MutationCtx | QueryCtx, turnId: Run["turnId"], attempt: number) {
  return ctx.db.query("platformAssistantRuns").withIndex("by_turn_attempt", (q) =>
    q.eq("turnId", turnId).eq("attempt", attempt)).unique();
}

export async function reservePlatformRun(
  ctx: MutationCtx,
  args: Pick<Run, "organizationId" | "userId" | "turnId" | "attempt" | "scope" | "environment">,
): Promise<Id<"platformAssistantRuns">> {
  const policy = platformAssistantPolicy();
  const now = Date.now();
  const { userId, organizationId } = args;
  const [userActive, orgActive, platformActive] = await Promise.all([
    ctx.db.query("platformAssistantRuns").withIndex("by_user_lease", (q) => q.eq("userId", userId)
      .eq("releasedAt", undefined).gt("leaseUntil", now)).take(policy.userConcurrent),
    ctx.db.query("platformAssistantRuns").withIndex("by_workspace_lease", (q) => q.eq("organizationId", organizationId)
      .eq("releasedAt", undefined).gt("leaseUntil", now)).take(policy.workspaceConcurrent),
    ctx.db.query("platformAssistantRuns").withIndex("by_lease", (q) => q.eq("releasedAt", undefined)
      .gt("leaseUntil", now)).take(policy.platformConcurrent),
  ]);
  if (userActive.length >= policy.userConcurrent || orgActive.length >= policy.workspaceConcurrent ||
      platformActive.length >= policy.platformConcurrent) throw new ConvexError("ASSISTANT_CONCURRENCY");

  const [userMinute, orgMinute] = await Promise.all([
    ctx.db.query("platformAssistantRuns").withIndex("by_user_time", (q) =>
      q.eq("userId", userId).gt("admittedAt", now - 60_000)).take(policy.userPerMinute),
    ctx.db.query("platformAssistantRuns").withIndex("by_workspace_time", (q) =>
      q.eq("organizationId", organizationId).gt("admittedAt", now - 60_000)).take(policy.workspacePerMinute),
  ]);
  if (userMinute.length >= policy.userPerMinute || orgMinute.length >= policy.workspacePerMinute) {
    throw new ConvexError("ASSISTANT_RATE_LIMIT");
  }

  const [userDay, orgDay] = await Promise.all([
    ctx.db.query("platformAssistantRuns").withIndex("by_user_time", (q) =>
      q.eq("userId", userId).gt("admittedAt", now - DAY_MS)).take(policy.userPerDay),
    ctx.db.query("platformAssistantRuns").withIndex("by_workspace_time", (q) =>
      q.eq("organizationId", organizationId).gt("admittedAt", now - DAY_MS)).take(policy.workspacePerDay),
  ]);
  if (userDay.length >= policy.userPerDay || orgDay.length >= policy.workspacePerDay) {
    throw new ConvexError("ASSISTANT_DAILY_LIMIT");
  }
  return ctx.db.insert("platformAssistantRuns", {
    ...args, provider: "google", modelId: platformAssistantModelId(), admittedAt: now, leaseUntil: now + ASSISTANT_LEASE_MS,
    reportedSteps: 0, usageComplete: false,
  });
}

export async function releasePlatformRun(ctx: MutationCtx, run: Run, outcome: NonNullable<Run["outcome"]>) {
  if (run.releasedAt !== undefined) return;
  await ctx.db.patch(run._id, { releasedAt: Date.now(), outcome });
}
