import { ConvexError } from "convex/values";

const defaults = {
  userPerMinute: 4,
  workspacePerMinute: 20,
  userPerDay: 40,
  workspacePerDay: 200,
  userConcurrent: 1,
  workspaceConcurrent: 4,
  platformConcurrent: 32,
  maxOutputTokens: 900,
  maxSteps: 5,
  timeoutMs: 55_000,
};

const maximums: typeof defaults = {
  userPerMinute: 120,
  workspacePerMinute: 300,
  userPerDay: 1000,
  workspacePerDay: 2500,
  userConcurrent: 8,
  workspaceConcurrent: 25,
  platformConcurrent: 100,
  maxOutputTokens: 4096,
  maxSteps: 8,
  timeoutMs: 55_000,
};

export const ASSISTANT_LEASE_MS = 70_000;

export function platformAssistantPolicy() {
  const config = process.env.PLATFORM_ASSISTANT_LIMITS_JSON;
  if (!config) return { ...defaults };
  try {
    const overrides: unknown = JSON.parse(config);
    if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) throw new Error();
    const policy = { ...defaults };
    for (const [key, value] of Object.entries(overrides)) {
      const name = key as keyof typeof defaults;
      if (!Object.hasOwn(maximums, name) || !Number.isSafeInteger(value) ||
        value < (name === "timeoutMs" ? 1000 : 1) || value > maximums[name]) throw new Error();
      policy[name] = value;
    }
    return policy;
  } catch {
    throw new ConvexError("ASSISTANT_UNAVAILABLE");
  }
}

export function platformAssistantModelId() {
  return process.env.PLATFORM_ASSISTANT_MODEL?.trim() || "gemini-2.5-flash";
}
