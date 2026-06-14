# Web 3

This is the dashboard app from the existing `wabrix-landing-page` prototype. It uses its original hash routes.

From the monorepo root, run:

```sh
pnpm --filter @wabrix/web3 dev
pnpm --filter @wabrix/web3 build
```

Vite prefers port 5180. Open `/landing` for the landing page, then select **Open workspace** to sign in and reach Overview. `/#landing` also opens the landing page. Existing dashboard links keep their hash routes.

## Overview data

Set `VITE_CONVEX_URL` and `VITE_CLERK_PUBLISHABLE_KEY` from `.env.example` to connect to the active Clerk workspace. Overview compares the last 7, 30, or 90 completed UTC days with the preceding period of equal length. Needs Attention checks open conversations now and failed outbound messages in the selected period.

Use `/?preview=demo#dashboard/overview` for the illustrative dataset. Missing workspace metrics show **Not enough data**. Country ranks phone numbering regions and requires daily geography coverage for every counted message.

For a database-backed preview, use a separate local Convex deployment containing the backend functions. Enable the fixture and seed it from that local project, then start Web 3 with its local Convex URL. The fixture stores inbound rollups for November 2026 without creating customer conversations. Choose Last 7 days to see the seeded 14.8K total and matching country breakdown. [Local Convex deployments](https://docs.convex.dev/cli/local-deployments)

```sh
pnpm exec convex env set OVERVIEW_LOCAL_PREVIEW true
pnpm exec convex run dashboard:seedOverviewInboundPreview '{}'
```

```sh
VITE_OVERVIEW_PREVIEW_URL=http://127.0.0.1:3210 pnpm --filter @wabrix/web3 dev
```

Open `/?preview=seeded#dashboard/overview` on that server.

## Overview metric audit

The date filter uses completed UTC days. Charts plot recorded buckets and keep missing intervals visible. The drill-down opens the same metric rows and period used by its card. The Overview Assistant reads the same workspace query and stores recent analyses per user and workspace. It requires the workspace’s configured AI provider. Demo analyses use only the illustrated dataset. Recent Chats opens real WhatsApp threads in the active workspace.

| Area | Where the metric comes from | Coverage |
| --- | --- | --- |
| Inbound and Country | Unique WhatsApp messages update daily and monthly rollups together. The country field records a phone numbering region. | Months must reconcile with the daily totals. Older days without region counts leave Country unavailable. |
| AI resolutions | An operator must explicitly record a closed outcome through `inbox.setConversationStatus`. AI-only resolution requires completion evidence, a sent AI reply and no recorded human reply or handoff. Reopening removes the completion. | The rate requires a reviewed outcome for every tracked completion in its cohort. Existing closures remain unclassified. |
| Human Handoffs and Needs Attention | Handoff audit events are deduplicated per conversation and compared with the active inbound cohort. `inbox.setConversationHandoff` accepts a reason. Waiting replies are open chats since their latest inbound. `overviewReview.setFirstResponseSla` sets the workspace’s first-response threshold. | Historical reasons can be absent. An SLA breach count is available after a threshold is set. |
| First Response Time | A successful WhatsApp send captures time since the first customer message and records whether the first reply was AI or human. | Timed first replies only. Legacy replies without stable send times are excluded. |
| Knowledge-Assisted Replies and AI Reply Latency | The production reply saves the unique source IDs supplied to the model and the request-to-response timing. Top Sources counts each source once per sent reply. | Top Sources and the reply count require source coverage for sent AI replies in the period. Latency quantiles use timed requests. |
| Groundedness and Knowledge Gaps | `overviewReview.reviewKnowledge` records a verdict and evidence against a customer question. Groundedness needs a linked AI reply and recorded sources. Reviewers assign a topic to knowledge-related unanswered questions. | Evaluated samples only. Evaluation is human-reviewed through the Convex API. |
| Voice Notes and Contacts | Successful audio transcription records are deduplicated by message. Contact snapshots deduplicate workspace phone IDs by period end. | Transcriptions are grouped by the date the voice message was recorded. |
| Message Delivery Rate | Outbound queue entries with at least one attempt are deduplicated by transport message. A delivered or read receipt records delivery evidence across retry updates. | Results use the observed status of each eligible message at query time. See [Meta’s status webhook examples](https://www.postman.com/meta/whatsapp-business-platform/documentation/wlk6lh4/whatsapp-cloud-api?entity=request-13382743-ba924e99-3d98-4954-b4e3-73a519939c33). |
| Webhook count and P95 processing latency | Deduplicated persisted event keys and final internal processing statuses. P95 is the nearest rank of completion time minus ingress receipt time. | Latency requires completion timestamps for all processed events in the selected cohort. This measures internal processing, including queue wait. |
| AI Operating Cost | `overviewReview.recordOperatingCost` accepts provider-backed daily amounts for model, transcription and retrieval. Cost per resolution uses verified AI-only completions. | Every day in the period needs a recorded amount for each category. Existing token pricing alone leaves total cost unavailable. |

The review, SLA and cost inputs currently have backend endpoints. The Overview exposes their results. High-volume workspace metrics that still read event records have bounded reads and show **Not enough data** if the full cohort cannot be read. Daily rollups already support inbound volume at higher volumes.

## Responsive tests

The responsive suite compares screenshots with local baselines. Build the app and capture both baselines before the first run.

```sh
pnpm --filter @wabrix/web3 build
pnpm --filter @wabrix/web3 exec node scripts/verify-responsive.mjs --mode=baseline
pnpm --filter @wabrix/web3 exec node scripts/verify-responsive.mjs --mode=baseline-phase2
pnpm --filter @wabrix/web3 test:responsive
```
