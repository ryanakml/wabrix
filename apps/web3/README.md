# Web 3

This is the dashboard app from the existing `wabrix-landing-page` prototype. It uses its original hash routes. A red dot on an Overview card indicates sample data awaiting backend mapping.

From the monorepo root, run:

```sh
pnpm --filter @wabrix/web3 dev
pnpm --filter @wabrix/web3 build
```

Vite prefers port 5180. Open `/#dashboard/overview` for the Overview or `/` for the Inbox.

## Responsive tests

The responsive suite compares screenshots with local baselines. Build the app and capture both baselines before the first run.

```sh
pnpm --filter @wabrix/web3 build
pnpm --filter @wabrix/web3 exec node scripts/verify-responsive.mjs --mode=baseline
pnpm --filter @wabrix/web3 exec node scripts/verify-responsive.mjs --mode=baseline-phase2
pnpm --filter @wabrix/web3 test:responsive
```
