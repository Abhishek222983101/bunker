# Current state

Updated 6 Dec 2026, 10:15 IST (P0 done: workspace, deps, DB, deploy at https://bunker-delta-two.vercel.app/api/health, CI green). Source of the module list: `docs/02-architecture/SYSTEM-ARCHITECTURE.md` §8 and §9.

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
