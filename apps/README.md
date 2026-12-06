# apps

Two deployables. Both read the same packages.

| Folder | What it is | Runs on | Entry point | Commands |
|---|---|---|---|---|
| [`web/`](web/) | The site, the docs, the x402 routes, the read API, the MCP server, the Bunker Key (`/key`) | Vercel | `web/app/` | `pnpm dev` (port 3100) · `pnpm --filter @bunker/web build` |
| [`worker/`](worker/) | The always-on agent runtime: four graphs, a 3 s mirror-node cursor, the policy gate | Railway | `worker/src/main.ts` | `railway up --ci --service bunker-worker` |

Shared code lives in [`../packages`](../packages). Scripts that set things up or run a demo live in [`../scripts`](../scripts).
