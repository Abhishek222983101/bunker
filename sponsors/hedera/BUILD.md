# Hedera: what we built, piece by piece

Names only for config and env; no values. Commands run from the repo root. Owner-run scripts read the owner key by path (`OWNER_KEY_FILE`). `@hiero-ledger/sdk` is pinned at 2.90.1 (`pnpm why @hiero-ledger/sdk` shows one copy). Several scripts end with an explicit `process.exit(0)`; the reason is `[ASSUMED]` to be the SDK client keeping connections open.

## Package: `packages/hedera/src`
| Path | Purpose |
|---|---|
| `client.ts`, `constants.ts`, `registry.ts` | SDK client with retries and timeouts; IDs; the account and topic registry (kv `hedera.registry`) |
| `keys/` (`store.ts`, `crypto.ts`, `rotate.ts`, `active.ts`, `pq.ts`) | AES-256-GCM key store (`agent_keys`), in-place rotation, mirror reconciliation, PQ keys |
| `vault/create.ts` | 2-of-2 vault KeyList and hollow sealed accounts |
| `schedule/` (`build.ts`, `submit.ts`) | Frozen `ScheduleCreate` for the phone, signature attach, `ScheduleSign` to fire |
| `hcs/publish.ts` | Topic posting (one chunk, hashes and URLs) |
| `mirror/` | Typed mirror client (zod, paging, backoff) |
| `books/` (`sync.ts`, `classify.ts`, `totals.ts`) | Ledger sync, outside vs ours classification, totals and runway |
| `x402/buyer.ts` | Two-step paying client with policy caps |
| `defi/` (`saucerswap.ts`, `bonzo.ts`, `chainlink.ts`, `evm.ts`, `probe.ts`) | CFO DeFi calls: swap proven; Bonzo deposit blocked upstream |
| `identity/` (`hcs11.ts`, `uaid.ts`) | HCS-11 profile and HCS-14 UAID |

## Agents: `packages/agents/src`
| Path | Purpose |
|---|---|
| `runtime/` (`graph.ts`, `policy.ts`, `kit-policy.ts`, `toolkit.ts`, `inference.ts`, `runs.ts`) | LangGraph template, payee allow-list and caps, Agent Kit v4 policy, paid inference with a daily cap, interrupt and resume |
| `watch/` (`feeds.ts`, `classify.ts`, `run.ts`, `graph.ts`) | Feeds, Rhizo classifier, score, HCS publish |
| `desk/` (`check/`, `reports.ts`, `summary.ts`); page `apps/web/app/(site)/check` | Check engine and signed reports |
| `market/` (`discover.ts`, `buy.ts`, `pricing.ts`, `scoring.ts`, `watchlist.ts`, `leaderboard.ts`) | Bazaar discovery, budgeted purchases, price adaptation, Watchlist, leaderboard |
| `guard/` (`onLevel.ts`, `steps.ts`, `fire.ts`, `caps.ts`, `drill-state.ts`) | Level reactions, fire an exit, tighten-only caps |
| `alert/` | Twilio alert (owner's number only, capped at 10) |
| `cfo/` (`snapshot.ts`, `decide.ts`, `options.ts`, `execute.ts`, `record.ts`, `graph.ts`) | CFO decision loop (inputs, LLM decision, policy, execute, record). Also `packages/core/src/policy/rules.ts` (policy), `packages/agents/prompts/cfo.md` (prompt, sha256 stored per decision), `apps/web/app/api/data/{decisions,cfo}/route.ts` |

## Web: `apps/web`
| Path | Purpose |
|---|---|
| `lib/server/x402.ts` | `paidRoute()` wrapper (`withX402`), pricing via `priceId` |
| `app/api/x402/{check,threat,notary,watch}/route.ts` | Paid routes |
| `app/api/free/check`, `app/api/mcp` | Free teaser and MCP server (4 tools) |
| `app/.well-known/{ucp,agent.json,agent-card.json,agent-registration.json}`, `app/llms.txt`, `app/openapi.json` | Discovery |
| `app/api/data/{books,fleet,threat,status,agents,decisions,drill,cfo}` | Read models |
| `app/api/ceremony/{request,submit,fire,pair,[id]}`, `lib/ceremony` | Laptop side of the Bunker Key ceremony |
| `app/api/drill/{level,[step]}`, `app/api/alert/judge` | Drill controls (operator) and the judge-call queue (fails closed until `JUDGE_CODE` is set) |
| `app/key` | Bunker Key phone PWA (offline, strict CSP) |
| `next.config.ts` | `serverExternalPackages: ["@hiero-ledger/sdk"]` |

## Worker: `apps/worker`
`src/{main,events,runner}.ts` on Railway (`Dockerfile.worker`, `railway.json`); health: https://bunker-worker-production.up.railway.app/healthz. Scripts in `apps/worker/scripts/`: `prove-refusal.ts`, `prove-interrupt.ts direct|queued`, `allow-payee.ts`, `buy-watchlist.ts`, `watchlist-demo.ts`, `run-graph.ts`.

## Setup scripts (owner-run, idempotent)
| Command | What it does |
|---|---|
| `pnpm tsx scripts/setup/hedera-accounts.ts` | Four ECDSA agent accounts, USDC associated, labelled seed |
| `pnpm tsx scripts/setup/hedera-topics.ts` | Five HCS topics (submit key = poster, admin = guard) |
| `pnpm tsx scripts/setup/pq-keys.ts` | PQ key generations 0 and 1 for four agents |
| `pnpm tsx scripts/setup/hedera-vault.ts` | Vault KeyList (guard plus phone) and sealed accounts |
| `pnpm tsx scripts/setup/threat-bootstrap.ts` | Labelled bootstrap threat row |
| `pnpm tsx scripts/setup/cfo-topup.ts`, `cfo-probe.ts` | CFO funding (labelled) and DeFi probes |
| `pnpm doctor` | The on-chain footprint, all green |

## Demo and proof scripts
| Command | What it does |
|---|---|
| `pnpm tsx scripts/demo/spike-external-sig.ts` | P1.6 spike: phone-style signature on a frozen `ScheduleCreate` (schedules `0.0.11757098`, `0.0.11757101`) |
| `pnpm tsx scripts/demo/outside-buyer.ts` | A labelled demo buyer (ours) pays one Check |
| `pnpm tsx scripts/demo/buy-audit-report.ts [sellerName]` | Desk buys an outside auditor's report (needs `AUDITOR_URL`, the auditor's ENS `agent-endpoint[web]`; human-approved payee, tight budget) |
| `pnpm tsx scripts/demo/ceremony-sim.ts`, `ceremony-e2e.ts`, `ceremony-record.ts` | Simulated-phone ceremony against testnet, Playwright e2e, record proofs |
| `pnpm tsx scripts/demo/drill-run.ts [--call] [--lockdown fleet] [--owner-wait 120] [--regrow]` | The L3 drill (labelled) |
| `pnpm tsx scripts/demo/drill-rotate.ts`, `drill-attacker.ts --all` | Key rotation and the attacker bot |
| `pnpm tsx scripts/demo/cfo-run.ts`, `cfo-snapshot.ts`, `cfo-show.ts` | CFO runs: `cfo-snapshot.ts` is free; `cfo-run.ts --trigger manual:x [--drill 2]` pays Rhizo (about 0.003 USDC) and sends real transactions; also `cfo-score.ts <id>`, `cfo-reanchor.ts <id>` |
| `pnpm proofs:sync` | Regenerate `docs/06-proofs/PROOFS.md` and `ADDRESSES.md` from the JSON |
| `pnpm sponsor:check [--track x] [--strict]` | Checks the sponsor rows |

## Tests
`pnpm test` (vitest, offline; no paid calls). Packages: core 16, hedera 19, agents 15 (alert and guard), web 5 at the 12:30 snapshot; ceremony tests in `apps/web` (`pnpm exec vitest run lib/ceremony`).

## Config and env names (no values)
`OWNER_KEY_FILE`, `KEY_ENCRYPTION_KEY`, `DATABASE_URL`, `DATABASE_URL_DIRECT` (migrations and the LangGraph checkpointer), `OPERATOR_TOKEN`, `OWNER_PHONE` (alert only, never in Vercel), `JUDGE_CODE`, `AUDITOR_URL`, `CEREMONY_BASE`, `BLOX_PROVIDER_ADDRESS`. Full list of names: `.env.example`.
