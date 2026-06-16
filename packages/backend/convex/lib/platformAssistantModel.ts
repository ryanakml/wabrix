"use node";

import { getWorkspaceLanguageModel } from "../ai.js";

export function openPlatformAssistantModel(modelId: string) {
  const apiKey =
    process.env.PLATFORM_ASSISTANT_GOOGLE_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  if (!apiKey) return null;
  return getWorkspaceLanguageModel({ providerType: "google", selectedModel: modelId, providerApiKey: apiKey });
}
