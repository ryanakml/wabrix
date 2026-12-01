# Web 3

This is the dashboard app from the existing `wabrix-landing-page` prototype. It uses its original hash routes. A red dot on an Overview card indicates sample data awaiting backend mapping.

From the monorepo root, run:

```sh
pnpm --filter @wabrix/web3 dev
pnpm --filter @wabrix/web3 build
```

Vite prefers port 5180. Open `/#dashboard/overview` for the Overview or `/` for the Inbox.

## Overview data

Set `VITE_CONVEX_URL` and `VITE_CLERK_PUBLISHABLE_KEY` using `.env.example` to connect inbound volume to the active Clerk workspace. Use `/?preview=demo#dashboard/overview` for the original sample values. Live percentage changes use the same number of completed UTC days in both months and require daily counts that reconcile with the monthly counters.

Country ranks the five busiest phone numbering regions for inbound messages in the current UTC month. Numbers with an undetermined region count under Unknown. The breakdown uses sample values with a red dot when the stored country counts do not cover the full monthly inbound total.

For a database-backed preview, use a separate local Convex deployment containing the backend functions. Enable the fixture and seed it from that local project, then start Web 3 with its local Convex URL. The fixture recreates the original November volume without creating customer conversations. [Local Convex deployments](https://docs.convex.dev/cli/local-deployments)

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
