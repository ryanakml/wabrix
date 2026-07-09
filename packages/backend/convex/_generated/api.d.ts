/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ai from "../ai.js";
import type * as billing from "../billing.js";
import type * as configuration from "../configuration.js";
import type * as dashboard from "../dashboard.js";
import type * as http from "../http.js";
import type * as inbound from "../inbound.js";
import type * as inbox from "../inbox.js";
import type * as inboxCopilot from "../inboxCopilot.js";
import type * as inboxCopilotAction from "../inboxCopilotAction.js";
import type * as inboxSeed from "../inboxSeed.js";
import type * as inboxSeedAction from "../inboxSeedAction.js";
import type * as knowledge from "../knowledge.js";
import type * as knowledgeActions from "../knowledgeActions.js";
import type * as lib_aiCost from "../lib/aiCost.js";
import type * as lib_assistantContract from "../lib/assistantContract.js";
import type * as lib_assistantRuntime from "../lib/assistantRuntime.js";
import type * as lib_billing from "../lib/billing.js";
import type * as lib_crypto from "../lib/crypto.js";
import type * as lib_defaults from "../lib/defaults.js";
import type * as lib_guardrails from "../lib/guardrails.js";
import type * as lib_knowledge from "../lib/knowledge.js";
import type * as lib_observability from "../lib/observability.js";
import type * as lib_overviewContract from "../lib/overviewContract.js";
import type * as lib_overviewConversations from "../lib/overviewConversations.js";
import type * as lib_overviewDemo from "../lib/overviewDemo.js";
import type * as lib_platformAssistantModel from "../lib/platformAssistantModel.js";
import type * as lib_platformAssistantPolicy from "../lib/platformAssistantPolicy.js";
import type * as lib_platformAssistantUsage from "../lib/platformAssistantUsage.js";
import type * as lib_workspaceAssistantTools from "../lib/workspaceAssistantTools.js";
import type * as media from "../media.js";
import type * as mediaAction from "../mediaAction.js";
import type * as notificationAction from "../notificationAction.js";
import type * as notifications from "../notifications.js";
import type * as orchestrator from "../orchestrator.js";
import type * as orchestratorAction from "../orchestratorAction.js";
import type * as outbound from "../outbound.js";
import type * as outboundAction from "../outboundAction.js";
import type * as overviewAnalysis from "../overviewAnalysis.js";
import type * as overviewMetrics from "../overviewMetrics.js";
import type * as overviewReview from "../overviewReview.js";
import type * as rbac from "../rbac.js";
import type * as users from "../users.js";
import type * as whatsapp from "../whatsapp.js";
import type * as whatsappAction from "../whatsappAction.js";
import type * as whatsappWebhookEvents from "../whatsappWebhookEvents.js";
import type * as workspaceAssistant from "../workspaceAssistant.js";
import type * as workspaceAssistantAction from "../workspaceAssistantAction.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ai: typeof ai;
  billing: typeof billing;
  configuration: typeof configuration;
  dashboard: typeof dashboard;
  http: typeof http;
  inbound: typeof inbound;
  inbox: typeof inbox;
  inboxCopilot: typeof inboxCopilot;
  inboxCopilotAction: typeof inboxCopilotAction;
  inboxSeed: typeof inboxSeed;
  inboxSeedAction: typeof inboxSeedAction;
  knowledge: typeof knowledge;
  knowledgeActions: typeof knowledgeActions;
  "lib/aiCost": typeof lib_aiCost;
  "lib/assistantContract": typeof lib_assistantContract;
  "lib/assistantRuntime": typeof lib_assistantRuntime;
  "lib/billing": typeof lib_billing;
  "lib/crypto": typeof lib_crypto;
  "lib/defaults": typeof lib_defaults;
  "lib/guardrails": typeof lib_guardrails;
  "lib/knowledge": typeof lib_knowledge;
  "lib/observability": typeof lib_observability;
  "lib/overviewContract": typeof lib_overviewContract;
  "lib/overviewConversations": typeof lib_overviewConversations;
  "lib/overviewDemo": typeof lib_overviewDemo;
  "lib/platformAssistantModel": typeof lib_platformAssistantModel;
  "lib/platformAssistantPolicy": typeof lib_platformAssistantPolicy;
  "lib/platformAssistantUsage": typeof lib_platformAssistantUsage;
  "lib/workspaceAssistantTools": typeof lib_workspaceAssistantTools;
  media: typeof media;
  mediaAction: typeof mediaAction;
  notificationAction: typeof notificationAction;
  notifications: typeof notifications;
  orchestrator: typeof orchestrator;
  orchestratorAction: typeof orchestratorAction;
  outbound: typeof outbound;
  outboundAction: typeof outboundAction;
  overviewAnalysis: typeof overviewAnalysis;
  overviewMetrics: typeof overviewMetrics;
  overviewReview: typeof overviewReview;
  rbac: typeof rbac;
  users: typeof users;
  whatsapp: typeof whatsapp;
  whatsappAction: typeof whatsappAction;
  whatsappWebhookEvents: typeof whatsappWebhookEvents;
  workspaceAssistant: typeof workspaceAssistant;
  workspaceAssistantAction: typeof workspaceAssistantAction;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
