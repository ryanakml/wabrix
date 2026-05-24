# Web 3

This is the dashboard app from the existing `wabrix-landing-page` prototype. It uses its original hash routes. A red dot on an Overview card indicates sample data awaiting backend mapping.

From the monorepo root, run:

```sh
pnpm --filter @wabrix/web3 dev
pnpm --filter @wabrix/web3 build
```

Vite prefers port 5180. Open `/#dashboard/overview` for the Overview or `/` for the Inbox.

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

## Responsive tests

The responsive suite compares screenshots with local baselines. Build the app and capture both baselines before the first run.

```sh
pnpm --filter @wabrix/web3 build
pnpm --filter @wabrix/web3 exec node scripts/verify-responsive.mjs --mode=baseline
pnpm --filter @wabrix/web3 exec node scripts/verify-responsive.mjs --mode=baseline-phase2
pnpm --filter @wabrix/web3 test:responsive
```
