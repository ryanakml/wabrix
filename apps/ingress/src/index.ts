import { Hono } from "hono";
import { phaseLabel } from "@wabrix/config";
import {
  applyPhoneNumberRateLimit,
  buildWebhookEventKey,
  type CreateIngressAppDependencies,
  deriveEventType,
  deriveMediaWork,
  extractBusinessAccountId,
  extractPhoneNumberId,
  extractProviderEventId,
  fetchAppSecretViaConvex,
  getWebhookVerificationResult,
  type IngressBindings,
  markWebhookVerifiedViaConvex,
  parseWebhookPayload,
  persistWebhookEventViaConvex,
  readRawBodyPreservingRequest,
  verifyMetaSignature,
} from "./whatsapp";

export function createIngressApp(deps: CreateIngressAppDependencies = {}) {
  const app = new Hono<{ Bindings: IngressBindings }>();

  if (deps.preWebhookMiddleware) {
    for (const middleware of deps.preWebhookMiddleware) {
      app.use("/webhooks/whatsapp", middleware);
    }
  }

  app.get("/", (c) => {
    return c.json({
      ok: true,
      service: "ingress",
      environment: c.env.ENVIRONMENT ?? "local",
      phase: phaseLabel,
    });
  });

  app.get("/health", (c) => {
    return c.json({
      ok: true,
      transport: "cloudflare-worker",
      phase: phaseLabel,
    });
  });

  app.get("/webhooks/whatsapp", async (c) => {
    const mode = c.req.query("hub.mode") ?? null;
    const verifyToken = c.req.query("hub.verify_token") ?? null;
    const challenge = c.req.query("hub.challenge") ?? null;

    if (mode !== "subscribe" || !verifyToken || !challenge) {
      return c.text("Invalid webhook verification request", 400);
    }

    const markWebhookVerified =
      deps.markWebhookVerified ?? markWebhookVerifiedViaConvex;
    let matchedViaConvex = false;
    try {
      const result = await markWebhookVerified(c.env, {
        verifyToken,
        verifiedAt: Date.now(),
      });
      matchedViaConvex = Boolean(result && typeof result === "object" && result.matched);
    } catch (error) {
      console.error("WhatsApp verification tracking failed", error);
    }

    if (matchedViaConvex) {
      return c.text(challenge, 200);
    }

    const configuredVerifyToken = c.env.META_VERIFY_TOKEN;
    if (configuredVerifyToken) {
      const result = getWebhookVerificationResult(
        mode,
        verifyToken,
        challenge,
        configuredVerifyToken,
      );
      return c.newResponse(result.body, result.status);
    }

    return c.text("Forbidden", 403);
  });

  app.post("/webhooks/whatsapp", async (c) => {
    if (c.req.raw.bodyUsed) {
      return c.json(
        {
          ok: false,
          phase: phaseLabel,
          status: "raw_body_consumed",
          message:
            "Raw request body was consumed before signature verification.",
        },
        500,
      );
    }

    const rawBody = await readRawBodyPreservingRequest(c.req.raw);

    let payload: ReturnType<typeof parseWebhookPayload>;
    try {
      payload = parseWebhookPayload(rawBody);
    } catch {
      return c.json(
        {
          ok: false,
          phase: phaseLabel,
          status: "invalid_json",
        },
        400,
      );
    }

    const phoneNumberId = extractPhoneNumberId(payload) ?? "unknown";
    const resolveAppSecret = deps.resolveAppSecret ?? fetchAppSecretViaConvex;
    let dynamicSecret: string | null = null;
    if (phoneNumberId !== "unknown") {
      try {
        dynamicSecret = await resolveAppSecret(c.env, phoneNumberId);
      } catch (error) {
        console.error("WhatsApp app secret lookup failed", error);
      }
    }

    const appSecret = dynamicSecret || c.env.META_APP_SECRET;
    if (!appSecret) {
      return c.json(
        {
          ok: false,
          phase: phaseLabel,
          status: "invalid_signature",
        },
        401,
      );
    }

    const signatureValid = await verifyMetaSignature({
      rawBody,
      signatureHeader: c.req.header("x-hub-signature-256"),
      appSecret,
    });

    if (!signatureValid) {
      return c.json(
        {
          ok: false,
          phase: phaseLabel,
          status: "invalid_signature",
        },
        401,
      );
    }
    const applyRateLimit = deps.applyRateLimit ?? applyPhoneNumberRateLimit;
    const rateLimitResult = await applyRateLimit(c.env, phoneNumberId);
    if (!rateLimitResult.success) {
      return c.json(
        {
          ok: false,
          phase: phaseLabel,
          status: "rate_limited",
          phoneNumberId,
        },
        429,
      );
    }

    const persistWebhookEvent =
      deps.persistWebhookEvent ?? persistWebhookEventViaConvex;
    const receivedAt = Date.now();
    const mediaWork = deriveMediaWork(payload, receivedAt);
    const eventKey = await buildWebhookEventKey(payload, rawBody);

    try {
      const result = await persistWebhookEvent(c.env, {
        receivedAt,
        eventKey,
        eventType: deriveEventType(payload),
        rawPayload: rawBody,
        signatureValid: true,
        phoneNumberId: phoneNumberId === "unknown" ? undefined : phoneNumberId,
        businessAccountId: extractBusinessAccountId(payload),
        providerEventId: extractProviderEventId(payload),
        mediaDownloadEnqueued: mediaWork.mediaDownloadEnqueued,
        mediaDownloadPriority: mediaWork.mediaDownloadPriority,
        mediaDownloadDeadlineAt: mediaWork.mediaDownloadDeadlineAt,
      });

      return c.json(
        {
          ok: true,
          phase: phaseLabel,
          duplicate: result.duplicate,
          processingStatus: result.processingStatus,
          mediaWorkEnqueued: result.mediaWorkEnqueued,
        },
        200,
      );
    } catch (error) {
      console.error("WhatsApp raw event durability failed", error);
      return c.json(
        {
          ok: false,
          phase: phaseLabel,
          status: "durability_failed",
        },
        502,
      );
    }
  });

  return app;
}

const app = createIngressApp();

export default app;
