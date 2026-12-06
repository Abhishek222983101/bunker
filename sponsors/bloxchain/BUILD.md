# Bloxchain: what we built, piece by piece

Names only for config and env; no values. Commands run from the repo root. Owner-run scripts read the owner key by path (`OWNER_KEY_FILE`) and are never run on a server.

## Package: `packages/bloxchain/src`
| File | Purpose |
|---|---|
| `official.ts` | Resolve official addresses from the package JSON (`resolveOfficialNetwork`, `getOfficialBasicMint`); nothing hard-coded |
| `fleet.ts` | Mint the Bunker Vault and Client Vault from BasicFactory |
| `roles.ts` | `GRANTS` table (generated actor table), `auditGrants()`, role batches |
| `meta.ts` | Build and encode meta-transactions; `withNonce`; `reviewMeta`, `phoneRequest`, `encodeMeta`/`decodeMeta`, `submitPhoneSignature` |
| `requests.ts` | Routine request, withdrawal request (`requestWithdrawal`), inner status assertions |
| `lockdown.ts` | Build, store and broadcast the lockdown (`broadcastLockdown`, `decodeBlob`) |
| `tokens.ts` | Token constants (USDC, the non-whitelisted WETH predeploy) |
| `keys.ts` | Actor wallets from encrypted `agent_keys` |
| `index.ts` | Exports used by scripts and the web app |

## Scripts
| Command | Phase | What it does |
|---|---|---|
| `pnpm tsx scripts/setup/blox-keys.ts` | P5.2 | Generate broadcaster, requester and dev reviewer keys into encrypted storage; fund (idempotent) |
| `pnpm tsx scripts/setup/blox-fleet.ts` | P5.1, P5.3 | Resolve official addresses; mint both vaults |
| `pnpm tsx scripts/setup/blox-config.ts` | P5.4, P5.5 | Whitelist and role batches (owner-signed); prints read-back and actor table |
| `pnpm tsx scripts/setup/blox-float.ts` | P5.6 | Fund the USDC float |
| `pnpm tsx scripts/bloxchain/routine.ts bunker` | P5.7 | Allowed routine payment |
| `pnpm tsx scripts/bloxchain/rejected.ts bunker` | P5.8 | Two mined rejections |
| `pnpm tsx scripts/bloxchain/review.ts bunker` | P5.9 | PENDING then cancel and approve |
| `pnpm tsx scripts/bloxchain/spike.ts` | P5.0, P5.10 | Pre-signed lockdown spike on the Client Vault (leaves it re-armed) |
| `pnpm tsx scripts/bloxchain/lockdown.ts [--fleet\|bunker\|client] [--probe\|--rearm]` | P5.10 | Owner-run lockdown and re-arm |
| `pnpm tsx scripts/bloxchain/presign-lockdown.ts [--fleet\|client] [--ttl 14400]` | P5.10 | Sign and seal the lockdown blob right before a take |
| `pnpm tsx scripts/bloxchain/broadcast-presigned.ts` | P5.10 | What the guard does with the stored blob |
| `pnpm tsx scripts/bloxchain/move-reviewer.ts [0xPhoneEvmReviewer]` | P6.7 | Move REVIEWER from the dev key to the phone, revoke the dev key (atomic) |
| `pnpm tsx scripts/bloxchain/phone-digest.ts <approve\|cancel> <txId> [bunker\|client]` | P6 | Print the digest the phone signs |
| `pnpm tsx scripts/bloxchain/phone-rehearsal.ts` | P6 | Rehearse the phone path with a dev key (RAW digest) |
| `pnpm tsx scripts/setup/blox-extend.ts [--compile-only]` | P12 / BLX-H6 | Compile `contracts/BunkerAccount.sol` (solc-js 0.8.35, same settings as the official artifacts, libraries linked to the official deployed addresses), deploy implementation + official BasicFactory pinned to it, `cloneBlox`, `setPqCommitment`, check ERC-1271 (idempotent via kv `blox.extend`) |
| `pnpm blox:proofs` | P5 | Print every proof with BaseScan links; records BLX-H1 and BLX-H4 (needs env) |
| `pnpm --filter @bunker/bloxchain test` | P5 | Offline tests (9) |

## Web and agents
| Path | Purpose |
|---|---|
| `apps/web/app/api/data/blox/route.ts` (read-only `GET /api/data/blox`) | Vaults, roles, latest events with links |
| `apps/web/app/api/ceremony/*` and `apps/web/lib/ceremony` | `/ceremony` flow: blox review (cancel or approve) signed by the phone |
| `packages/agents/src/guard/onLevel.ts`, `steps.ts` | Level 3 reaction: lockdown, ENS status, alert |
| `scripts/demo/drill-attacker.ts` | Attacker bot: rows (c) `NoPermission` and (d) `TargetNotWhitelisted` |
| `scripts/demo/drill-run.ts` | Drill runner (`--lockdown client\|fleet`) |

## Data
Events live in the Neon table `blox_events`; kv key `blox.vaults` holds the fleet record (addresses, role ids, broadcaster, requester, reviewer); `blox.lockdown.presigned.<vault>` holds the sealed blob.

## Config and env names (no values)
`OWNER_KEY_FILE`, `KEY_ENCRYPTION_KEY`, `DATABASE_URL`, `BLOX_PROVIDER_ADDRESS` (provider for the routine payment; the owner wallet stands in until a desk Base address exists), `BLOX_BUNKER_VAULT`, `OPERATOR_TOKEN`.

## Versions
`@bloxchain/sdk` 2.0.2, `@bloxchain/contracts` 2.0.0, `viem` 2.58.10 (printed by `scripts/bloxchain/proofs.ts`).

## Temporary and risky items
- REVIEWER was a dev key until it moved to the phone's address (about 12:43 IST); a dev-key review is labelled in BLX-H4.
- Floats are small by design (see README).
- A stored pre-signed blob is stale after any owner meta-tx on that vault, rearm included; re-run `presign-lockdown.ts` before each take.
