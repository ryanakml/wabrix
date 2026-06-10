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
  limits: { timeoutMs: number; maxSteps: number; maxOutputTokens: number };
  recordUsage: (usage: LanguageModelUsage, steps: number, complete: boolean) => Promise<unknown>;
};

function providerError(cause: unknown) {
  if (APICallError.isInstance(cause)) {
    if (cause.statusCode === 401 || cause.statusCode === 403) return "Workspace Assistant is temporarily unavailable. Try again later.";
    if (cause.statusCode === 429) return "The assistant is receiving too many requests. Try again shortly.";
  }
  return "Workspace Assistant could not complete this response. Try again.";
}

// A caller supplies its own scope's policy, tool set, and persistence callbacks.
export async function streamAssistantReply(runtime: Runtime) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), runtime.limits.timeoutMs);
  let polling = false;
  const poll = setInterval(() => {
    if (polling || controller.signal.aborted) return;
    polling = true;
    void runtime.isRunning().then((running) => { if (!running) controller.abort(); })
      .catch(() => controller.abort()).finally(() => { polling = false; });
  }, 750);

  let answer = "";
  let steps = 0;
  try {
    const stream = streamText({
      model: runtime.model, messages: runtime.messages, tools: runtime.tools, system: runtime.system,
      prepareStep: ({ stepNumber }) => stepNumber === 0 && runtime.requireTool ? { toolChoice: "required" } : undefined,
      abortSignal: controller.signal, stopWhen: stepCountIs(runtime.limits.maxSteps),
      temperature: 0.2, maxOutputTokens: runtime.limits.maxOutputTokens, maxRetries: 0,
      onStepFinish: async ({ usage }) => { await runtime.recordUsage(usage, ++steps, false); },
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
    await runtime.recordUsage(await stream.totalUsage, steps, true);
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
