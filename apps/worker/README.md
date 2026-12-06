# apps/worker

The always-on agent runtime (Railway). One Node process (tsx, no framework) that runs the four agent graphs from `packages/agents/src/runtime`.

- `src/main.ts`: `/healthz`, heartbeat row every 30 s, timers, the poll loop, queued resumes.
- `src/events.ts`: one multiplexed mirror cursor (desk payments, HCS threat/ceremony/decisions), polled every 3 s, backoff to 30 s.
- `src/runner.ts`: routes events to graphs; one run per agent at a time.
- `scripts/`: `railway-env.ts` (push env, names only), `run-graph.ts`, `allow-payee.ts`, `add-lead.ts`, `prove-refusal.ts`, `prove-interrupt.ts`, `agents-data.ts`, `watchlist-demo.ts`, `buy-watchlist.ts`, `record-proofs.ts`.

Deploy: `railway up --ci --service bunker-worker` from the repo root (builds `Dockerfile.worker`). Env: `pnpm tsx apps/worker/scripts/railway-env.ts`. Status: see `docs/04-build/lanes/runtime.md`.
