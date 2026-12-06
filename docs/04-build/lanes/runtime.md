# Lane E: Agent runtime v2 (PE.1 - PE.8)

Status (6 Dec 2026, ~12:45 IST): **PE.1-PE.8 built; worker live on Railway** at https://bunker-worker-production.up.railway.app/healthz (project `bunker-worker`, deployed with `railway up` from the repo root using `Dockerfile.worker` + `railway.json`). Truth labels: `[OBSERVED]` = seen in a run, `[ASSUMED]` = inference.

## What exists
| Part | Where |
|---|---|
| `makeAgentGraph(spec, checkpointer)`: `observe → reason → policy_gate → act → record`, `PostgresSaver` on Neon | `packages/agents/src/runtime/graph.ts`, `checkpointer.ts` |
| Lifecycle: `runAgent`, `resumeThread`, `queueResume`/`drainResumes`, one `agent_runs` row per run | `runtime/runs.ts`, `runtime/store.ts` (Neon in prod, memory in tests) |
| Guard: `assertAllowed()`, payee allow-list, per-payee budget, per-payment cap, refusal log | `runtime/policy.ts` |
| Agent Kit v4 policy (`AbstractPolicy`, `shouldBlockPostParamsNormalization`) + per-agent toolkit | `runtime/kit-policy.ts`, `runtime/toolkit.ts` |
| Paid inference with a hard daily cap per agent + structured output | `runtime/inference.ts` |
| Graphs: watch (P3 functions as nodes + market trigger), desk, guard (no LLM, interrupt), cfo observer placeholder | `watch/graph.ts`, `market/run.ts`, `runtime/graphs/*` |
| Market: bazaar discovery, value check, budgeted purchase, leaderboard, Watchlist, pricing, scoring, `/agents` read model | `packages/agents/src/market/*` |
| Worker: one mirror cursor, 3 s poll with backoff, timers, `/healthz`, heartbeat | `apps/worker/src/{main,events,runner}.ts` |
| Web: `POST /api/x402/watch`, `/api/data/agents`, `/api/data/agents/leaderboard`, `/api/data/agents/watchlist?account=` | `apps/web/app/api/...` |

## Decisions (non-obvious)
- **Thread per run, not per agent.** `thread_id = agent_runs.id` (ARCH §25 table says so). A pending `interrupt()` would otherwise block every later run of that agent. Memory across runs is loaded in `observe` (recent runs + `decision_scores`) and put into prompts. The PE.1 line "one thread per agent" is met as "one checkpoint thread per agent run".
- **LLM through `chat()` (thin client behind `structured()`), not `ChatOpenAI` + fetch override.** The existing `chat()` already pays through `paidFetch`; `structured()` adds the daily cap, JSON schema validation and one repair retry. `ChatOpenAI` override was not tried (PE.4 allowed this fallback).
- **No webhooks.** Watchlist alerts are HCS messages on the threat topic (watch key) plus a free status route. No arbitrary URL, so no SSRF path.
- **Allow-list is human config** (`kv policy.payees`, set with `apps/worker/scripts/allow-payee.ts`); bazaar discovery cannot add to it. Leads (`kv market.leads`) are human-curated too.
- **Market purchases and price changes are recorded as `decisions` rows** (`ruleVersion` `market-buy v1`, `price-follows-cost v1`) and scored by the desk's books run. Lane D: filter on `ruleVersion` if `/decisions` should only show CFO decisions.
- Price rule: `price = ceil(cost / (1 - 0.62))` in $0.0005 steps, bounded 0.5x-3x of the default, one change per service per 6 h. Threat cost amortises the watch's last-24 h inference over max(measured reads, 100)/day `[ASSUMED]`; HCS anchor $0.0008 `[VERIFY]`; hosting $5/30 days `[ASSUMED]`.

## Interrupt / resume contract (for the ceremony lane)
```ts
import { resumeThread, queueResume, setApprovalVerifier, REQUEST_KEY } from "@bunker/agents/runtime";
resumeThread(threadId: string, payload: unknown): Promise<RunOutcome>      // runs the rest of the graph in this process
queueResume(threadId: string, payload: unknown): Promise<void>             // kv `resume.<id>`; the worker resumes within ~3 s (preferred from a serverless route)
// RunOutcome = { runId, status: "done" | "interrupted" | "failed", state, interrupt?, error? }
```
- The guard graph reads kv `vault.release.request` = `{ id, status: "pending", reason?, drill? }` (the ceremony lane writes it), pauses with `interrupt({kind:"vault_release", runId, proposal})`. Find the paused thread: `agent_runs` where `status = 'interrupted'` (also listed in `/api/data/agents` → `interrupts[]`).
- Resume payload the default verifier accepts: `{ by: "owner-phone", verified: true, signature: "<hex>", requestId }`. The ceremony route must verify the phone signature **before** calling, then set `verified: true`. To make the graph re-check, install `setApprovalVerifier((payload, requestId) => boolean)` in the process that resumes (the worker for `queueResume`: add the call in `apps/worker/src/main.ts`, one line).
- On approval the guard writes kv `vault.release.approved.<id>` and sets the request `approved`. The on-chain release itself stays in the ceremony / schedule code. A forged or invalid payload resumes the graph but nothing fires (`verdict.rule = approval_invalid`; tested).

## Sub-phase status
| # | Status | Proof |
|---|---|---|
| PE.1 template | done | `packages/agents/test/runtime.test.ts` (runs, interrupts, resumes from checkpoint); live runs in `agent_runs` |
| PE.2 worker | done, live | https://bunker-worker-production.up.railway.app/healthz ; heartbeats in `worker_heartbeats` (30 s), `/api/data/status` → `worker.age_s` |
| PE.3 tools + policies | done | vitest: forbidden transfer refused before any `Transaction.execute/sign` (spied); `apps/worker/scripts/prove-refusal.ts` logged `destination_not_committed` for the real CFO toolkit (kv `refusal.*`) |
| PE.4 LLM via x402 | done (thin client) | watch graph run made paid Rhizo calls (e.g. https://hashscan.io/testnet/transaction/0.0.7162784%401796540367.907863251); daily caps in `inference.ts` |
| PE.5 interrupt | done, drill | `apps/worker/scripts/prove-interrupt.ts direct|queued`: paused, resumed with a test signature, authorisation record written; `queued` was resumed by the Railway worker in 2 s. The phone resume is wired by the ceremony lane |
| P3 as graph | done | `watch/graph.ts`; `runWatch()` kept for the Vercel tick route and now shares the same step functions |
| PE.6 market + Watchlist + revenue | done except an outside payer | purchase from Scoutbook https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770 ; leaderboard (12 payees graded, 0 F today) HCS https://hashscan.io/testnet/topic/0.0.11757064/message/7 ; Watchlist alert HCS https://hashscan.io/testnet/topic/0.0.11757064/message/9 ; break-even in `/api/data/agents` → `economics.break_even` (about 34 paid Checks per day today, with a 11-point `chart`). `POST /api/x402/watch` paid end to end on a local dev server: 0.05 USDC https://hashscan.io/testnet/transaction/0.0.7162784%401796541075.558840118 (payer = labelled demo buyer, ours); the Railway worker then pushed the alert https://hashscan.io/testnet/topic/0.0.11757064/message/11 . Re-run against Vercel after deploy |
| PE.7 memory + `/agents` data | done | `/api/data/agents` (`market.agentsData`), scores from `decision_scores` (computed, not seeded) |
| PE.8 adaptive economics | done, one real change | Notary 2000 → 2500 µUSDC, HCS books note https://hashscan.io/testnet/topic/0.0.11757073/message/2 ; kv `price.notary`, `adaptations`; wired through `paidRoute` `priceId` |

## Not done / caveats
- Alarm scoring ("alarms vs what followed") is not built; only purchase and price decisions are scored. A price decision is scored after 1 h.
- The first Watchlist alert comes from a labelled demo registration (payer = demo buyer, ours). No outside revenue yet: MPA-X2 stays planned.
- Level changes appear within one worker cycle (5 min feed timer), not within seconds of the source publishing.
- `agent_runs` holds a few failed drill/laptop runs (Neon connect timeouts, `ETIMEDOUT`); left as is.

## Requests for the main session
1. **Vercel:** deploy web (new routes, `priceId`, catalog `refreshLivePrices`), no new env. Discovery routes (`llms.txt`, `openapi.json`, `.well-known/*`, MCP) should `await refreshLivePrices()` from `lib/catalog.ts` so they show the live Notary price; the 402 itself already uses it.
2. Optional after deploy: `pnpm tsx apps/worker/scripts/buy-watchlist.ts https://bunker-delta-two.vercel.app <account>` ($0.05) to prove the route on Vercel; then `pnpm proofs:sync`.
3. `packages/agents/package.json` got two `exports` entries (`./runtime`, `./market`), no new dependencies.
4. `x402.ts` `paidRoute` gained an optional `priceId`; `check`, `threat`, `notary` routes pass it.
