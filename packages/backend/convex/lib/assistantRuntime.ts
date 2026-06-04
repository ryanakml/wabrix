import { APICallError, stepCountIs, streamText, type LanguageModel, type LanguageModelUsage, type ModelMessage, type ToolSet } from "ai";
import { MAX_ASSISTANT_ANSWER } from "./assistantContract.js";

type Runtime = {
  model: LanguageModel;
  messages: ModelMessage[];
  system: string;
  tools: ToolSet;
  requireTool: boolean;
  isRunning: () => Promise<boolean>;
  publish: (answer: string, status?: "complete" | "failed", error?: string) => Promise<boolean>;
  recordUsage: (usage: LanguageModelUsage) => Promise<unknown>;
};

function providerError(cause: unknown) {
  if (APICallError.isInstance(cause)) {
    if (cause.statusCode === 401 || cause.statusCode === 403) return "The AI provider rejected the workspace credentials. Check the provider settings and retry.";
    if (cause.statusCode === 429) return "The AI provider rate limit was reached. Try again shortly.";
  }
  return "The AI provider could not complete this response. Try again.";
}

// A caller supplies its own scope's policy, tool set, and persistence callbacks.
export async function streamAssistantReply(runtime: Runtime) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55_000);
  let polling = false;
  const poll = setInterval(() => {
    if (polling || controller.signal.aborted) return;
    polling = true;
    void runtime.isRunning().then((running) => { if (!running) controller.abort(); })
      .catch(() => controller.abort()).finally(() => { polling = false; });
  }, 750);

  let answer = "";
  try {
    const stream = streamText({
      model: runtime.model, messages: runtime.messages, tools: runtime.tools, system: runtime.system,
      prepareStep: ({ stepNumber }) => stepNumber === 0 && runtime.requireTool ? { toolChoice: "required" } : undefined,
      abortSignal: controller.signal, stopWhen: stepCountIs(5),
      temperature: 0.2, maxOutputTokens: 900, maxRetries: 0,
      onError: () => {},
    });
    let lastUpdate = 0;
    for await (const part of stream.fullStream) {
      if (part.type === "error") throw part.error;
      if (part.type === "abort") break;
      if (part.type !== "text-delta") continue;
      answer = (answer + part.text).slice(0, MAX_ASSISTANT_ANSWER);
      if (Date.now() - lastUpdate < 180) continue;
      if (!(await runtime.publish(answer))) {
        controller.abort();
        return;
      }
      lastUpdate = Date.now();
    }
    if (controller.signal.aborted) {
      await runtime.publish(answer, "failed", "Generation was interrupted. Try again.");
      return;
    }
    await runtime.recordUsage(await stream.totalUsage);
    if (!answer.trim()) {
      await runtime.publish(answer, "failed", "The AI provider returned an empty response. Try again.");
      return;
    }
    await runtime.publish(answer, "complete");
  } catch (cause) {
    await runtime.publish(answer, "failed", controller.signal.aborted ? "Generation was interrupted. Try again." : providerError(cause));
  } finally {
    clearTimeout(timeout);
    clearInterval(poll);
    controller.abort();
  }
}
