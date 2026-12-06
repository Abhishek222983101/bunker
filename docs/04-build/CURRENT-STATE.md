# Current state

Updated 6 Dec 2026, 10:15 IST (P0 done: workspace, deps, DB, deploy at https://bunker-delta-two.vercel.app/api/health, CI green). Source of the module list: `docs/02-architecture/SYSTEM-ARCHITECTURE.md` §8 and §9.

## 6 Dec 17:00 IST snapshot (P10 done): read this first
The tables below this section are older snapshots (10:15 and 12:30) and show "planned" for modules that are now built. Truth now, with the proof in PROOFS.md (47 of 68 rows) and the live site https://bunker-delta-two.vercel.app.

| Area | Status | Where |
|---|---|---|
| `packages/core`, `hedera`, `ens`, `bloxchain`, `agents`, `db` | real on testnets | lane notes in `lanes/` |
| Paid Check, Threat, Notary over x402; bazaar listing; books | real; outside revenue $0.06 from 6 jobs, profit negative (network fees) | `/books` |
| CFO: snapshot, LLM, policy, SaucerSwap swap, HCS record, scoring | real. **Bonzo deposits revert for every caller (upstream)**; liquidation guard is logic plus tests only; `SWEEP_TO_VAULT` not exercised | `lanes/cfo.md`, `/decisions` |
| Guard, drill (rotate, caps, exit, lockdown, ENS, alert call), attacker 5/5 | real and rehearsed (34 s); the on-camera owner steps remain | `lanes/drill.md`, `/drill` |
| Judge "call me" | built; code set; dials only while the owner's laptop service runs | `/api/alert/judge` |
| ENS fleet, EAC reverts, ERC-8004 501-504, consents, cold agent | real on Sepolia | `lanes/ens.md` |
| Bloxchain fleet, allowed and rejected, review, lockdown | real on Base Sepolia. BLX-H4 review was run with a simulated phone and a dev reviewer key | `lanes/bloxchain.md` |
| Ceremony with the real phone | real: EXIT-1 signed offline, fired, schedule `0.0.11759370` executed | `lanes/ceremony.md` |
| Worker on Railway (4 graphs) | real | `lanes/runtime.md`, worker `/healthz` |
| UI: 15 routes and `/docs` | real, screenshots in `docs/screens/p9/` | `lanes/ui.md` |
| Security pass | done; no high finding; one low fix (AES-GCM tag length) | `SECURITY-PASS.md` |
| README, AI_USAGE, SUBMISSION, VIDEO-SCRIPT | done; `<VIDEO_URL>` and `<JUDGE_CODE>` to fill | `docs/07-submission/` |
| `crates/pqverify` (P11), `contracts/` PQGate | not built (stretch) | README honest limits |
| `pnpm sponsor:check` | script does not exist; `pnpm proofs:sync` is the check | |
| Prompt export (G14) | `PROMPT-LOG.md` does not exist in the repo (gitignored hook); BUILD-PROMPT and lane notes are linked instead | `docs/README.md` |

## Needs (owner)
1. Record the video from `docs/07-submission/VIDEO-SCRIPT.md`; fill `<VIDEO_URL>` and `<JUDGE_CODE>`; submit by 21:30.
2. Rows still open: G1 to G10, MPA-Q5, SDA-Q3, BLX-Q3b, BLX-Q4 (form is done; mark it), and the not-claimed rows (MPA-X1, ENS-X1, MPA-X3, MPA-H3, SDA-H3, BLX-H5, BLX-H6).
3. Run `pnpm test` and redeploy once to ship the AES-GCM tag-length change and the refreshed `/proofs` data (`apps/web/content/proofs.json`).
4. Rotate the Alchemy RPC key, the Neon password and `KEY_ENCRYPTION_KEY` after the hackathon.

## Legend
| Status | Meaning |
|---|---|
| planned | Designed, no code yet |
| building | Code in progress, not usable |
| real | Works against the live testnet, with a proof link in `docs/06-proofs/PROOFS.md` |
| mocked | Works only with fixtures or fake data. Say where |
| broken | Was working or expected to, and is not. Say why |

A module is `real` only when its proof link opens and shows the thing.

## `packages/core` (pure logic, no network)
| Module | What it does | Status |
|---|---|---|
| `pq/` | Envelope format; ML-DSA-65 and SLH-DSA-128s sign and verify; key derivation | real (envelopes, derivation, Hedera ECDSA; 9 tests) |
| `canonical/` | RFC 8785 canonical JSON and SHA-384 payload hash | real (in `pq/canonical.ts`) |
| `policy/` | Policy engine: caps, slippage, allow-list, health factor, threat gates, exit rule | planned |
| `threat/` | Score, level and hysteresis | planned |
| `grade/` | Quantum-exposure grade A–F | planned |

## `packages/hedera`
| Module | What it does | Status |
|---|---|---|
| `client.ts` | SDK client, retries, timeouts | real |
| `keys/` | Encrypted key storage, in-place rotation, mirror reconciliation | real (storage + reconcile; rotate() in P8.1) |
| `accounts/` | Agent accounts, 2-of-2 vault, sealed hollow accounts, USDC association | real for 4 agents (`scripts/setup/hedera-accounts.ts`); vault + sealed in P6.1 |
| `hcs/` | Topics, envelope anchors, read-back | real (5 topics, one-chunk anchors) |
| `schedules/` | `ScheduleCreate` for the phone, signature attach, `ScheduleSign` to fire | spike real (P1.6, D35); module in P6 |
| `mirror/` | Typed mirror-node client with paging and backoff | real |
| `books/` | Ledger sync, classification, outside vs ours, runway | planned |
| `x402/seller.ts` | Paid routes through Blocky402, bazaar listing | planned |
| `x402/buyer.ts` | Paying fetch with caps and asset policy | planned |
| `defi/saucerswap.ts` | Quote and swap | planned |
| `defi/bonzo.ts` | Deposit, withdraw, borrow, repay, account data | planned |
| `defi/chainlink.ts` | HBAR/USD feed with staleness check | planned |
| `identity/` | ERC-8004 registration, HCS-11 profile, HCS-14 UAID | planned |

## `packages/ens`
| Module | What it does | Status |
|---|---|---|
| `resolve/` | Universal Resolver reads; the name is the only input | planned |
| `records/` | ENSIP-25/26/28/31, address and `pq.*` records | planned |
| `eac/` | Role grants per text key; forbidden-edit revert proof | planned |
| `fleet/` | Spawn, prune, regrow; service lifecycle | planned |
| `erc8004/` | ERC-7930 encoding, ENSIP-25 key, two-way check | planned |
| `consent/` | ENSIP-28 EIP-712 consents | planned |

## `packages/bloxchain`
| Module | What it does | Status |
|---|---|---|
| `fleet/` | Official addresses; mint Bunker Vault and Client Vault | planned |
| `roles/` | Requester and reviewer runtime roles | planned |
| `guard/` | Whitelist for routine payments | planned |
| `requests/` | Routine requests and timelock requests | planned |
| `review/` | Meta-approve and meta-cancel for the phone | planned |
| `lockdown/` | Store and broadcast the pre-signed lockdown | planned |
| `proofs/` | Reject proofs sent with `simulationMode: 'skip'` | planned |

## `packages/agents`
| Module | What it does | Status |
|---|---|---|
| `watch/` | Feeds, classify, score, publish | planned |
| `desk/` | Paid Check, Threat, Notary work | planned |
| `cfo/` | Snapshot, LLM proposal, policy, execute, record | planned |
| `guard/` | Rotate, tighten, fire exits, lockdown, ENS status (LLM-free) | planned |
| `alert/` | Twilio call on L3, capped | planned |
| `tick.ts` | Tick order, time boxes, lease | planned |
| `prompts/` | Classification and CFO prompts | planned |

## Other packages, apps and scripts
| Module | What it does | Status |
|---|---|---|
| `packages/db` | Drizzle schema, migrations, queries (Neon) | real (schema + 23 tables migrated; queries planned) |
| `apps/worker` | Always-on agent runtime on Railway (ARCH §25) | building (scaffold only) |
| `apps/web` API routes | x402 routes, free check, MCP, tick, ceremony, drill, data, `/api/r` | planned |
| `apps/web` discovery files | `/.well-known/*`, `/llms.txt`, `/openapi.json` | planned |
| `apps/web` site pages | `/`, check, threat, books, decisions, fleet, drill, proofs | planned |
| `apps/web` ceremony page | Laptop side of the Bunker Key | planned |
| `apps/web` `/key` | Bunker Key phone PWA, offline, strict CSP | planned |
| `crates/pqverify` | Rust verifier CLI; optional WASM signer | planned |
| `contracts/` | Stretch: `PQGate.sol` on Base Sepolia | planned |
| `scripts/setup/*` | Owner-run setup: accounts, topics, vault, ENS, Bloxchain fleet | planned |
| `scripts/demo/*` | Cold agent, labelled outside buyer, drill steps | planned |
| `scripts/ops/*` | doctor, sponsor-check, proofs-sync, books-audit | planned |
| `.github/workflows` | CI and the 10-minute heartbeat | planned |

## 6 Dec 12:30 IST snapshot (P2, P3, B0)
| Area | Status | Proof |
|---|---|---|
| `/key` Bunker Key (B0) | real; prod build verified under strict CSP; SW + camera scan untested on the real phone | https://bunker-delta-two.vercel.app/key |
| Check engine (`agents/desk/check`) | real: Hedera token/account, EVM (Sepolia, Base Sepolia, Hedera RPC), ENS pq.* | `/api/free/check?target=0.0.429274` → F |
| x402 seller: Check / Threat / Notary | real on testnet via Blocky402; listed in the bazaar | settlement `0.0.7162784@1796535681.266251122` |
| x402 buyer + Rhizo | real; policy-guarded; paid summary per Check, watch classifier | cost `0.0.7162784@1796535681.032066301` |
| PQ agent keys + report envelopes | real (ML-DSA-65 + SLH-DSA, gen 0 current, gen 1 committed) | `/api/r/keys/desk`, `/api/r/reports/<id>` |
| Books v0 | real (JSON); UI in P9 | `/api/data/books` |
| Discovery: llms.txt, openapi, A2A, UCP, ERC-8004 file, MCP (4 tools) | real | `/llms.txt`, `/api/mcp` |
| Watch: feeds, classify, score, HCS publish | real; arXiv flaky (B-18); Polymarket only from Vercel (B-19) | HCS threat seq 2, 3 |
| Tick + GitHub heartbeat (10 min) + drill | real; heartbeat ON | `/api/data/status` |
| ENS `threat.level` write | queued in `kv.ens_pending.threat.level` until P4 | - |
| Outside revenue | none yet: all paid Checks so far are "ours" (demo buyer) | waits on P2.9 post |
