# ENS: what we built, piece by piece

Names only for config and env; no values. Commands run from the repo root. Owner-run scripts read the owner key by path (`OWNER_KEY_FILE`).

## Package: `packages/ens/src`
| File | Purpose |
|---|---|
| `registry/register.ts` | Register the parent (commit and reveal, real resolver in the commitment) |
| `registry/fleet.ts`, `registry/resolver.ts` | UserRegistry, `createSubname`, per-agent PermissionedResolver with `initialize(grants, calls)` |
| `registry/lifecycle.ts` | Spawn, prune, regrow (labelled test customer) |
| `eac/roles.ts`, `eac/forbidden.ts` | `grantSetterRoles`, role read-back, the forbidden-edit revert proof |
| `records/bunker.ts`, `records/keys.ts`, `records/payment.ts`, `records/erc7930.ts`, `records/write.ts` | ENSIP-26, `pq.*`, ENSIP-31, ERC-7930 encoding, one multicall per name |
| `consent/consent.ts` | ENSIP-28 EIP-712 consents, self-verified before write |
| `erc8004/registry.ts` | ERC-8004 register on Hedera chain 296 and the ENSIP-25 key |
| `pq/commitment.ts` | `pqCommitment` for `pq.key` and `pq.next` |
| `resolve/read.ts`, `resolve/profile.ts`, `resolve/history.ts` | Universal Resolver reads (15 s cache), verified profile, log history |
| `signers.ts`, `clients.ts`, `viem.ts`, `state.ts` | Agent Sepolia signers, clients, kv state (`ens.names`) |

Helpers for other lanes: `setRecord(agent, key, value, {label?})` signs with that agent's own key (EAC decides); `setPqStatus("evacuating")`; `flushPendingThreat()` writes the queued `threat.level`; `readEnsState(parent)`; `resolveAgentProfile(deps, name)`.

## Scripts
| Command | Phase | What it does |
|---|---|---|
| `pnpm tsx scripts/setup/ens-register.ts` | P4.1 | Register the parent (idempotent) |
| `pnpm tsx scripts/setup/ens-keys.ts` | P4 | Sepolia keys for desk, watch, cfo, guard, watch-backup; funding |
| `pnpm tsx scripts/setup/ens-fleet.ts` | P4.2, P4.3 | UserRegistry, six subnames, per-agent resolvers, EAC grants |
| `pnpm tsx scripts/setup/ens-records.ts` | P4.4 | Records; rerun after the vault address exists (`vault.base`) |
| `pnpm tsx scripts/setup/ens-erc8004.ts` | P4.5 | ERC-8004 registrations and ENSIP-25 texts |
| `pnpm tsx scripts/setup/ens-consents.ts` | P4.6 | ENSIP-28 accounts and consents |
| `pnpm tsx scripts/ens/forbidden-edit.ts` | P4.8 | Allowed write and mined EAC reverts (sends new transactions each run) |
| `pnpm tsx scripts/ens/lifecycle.ts` | P4.9 | Backup grant, spawn, prune, regrow (guarded by kv flags) |
| `pnpm tsx scripts/ens/hcs-identity.ts` | P4.10 | HCS-11 profile and HCS-14 UAID (creates a new topic each run) |
| `pnpm tsx scripts/ens/record-proofs.ts` | P4 | Record proof rows |
| `pnpm cold-agent check.bunkerdesk.eth` | P4.7 | The cold-agent walk; exit 0 means pass |
| `pnpm tsx scripts/demo/ceremony-pqnext.ts` | P6.8 | Checks `pq.next` of `key.bunkerdesk.eth` equals the phone's generation-1 commitment |
| `pnpm tsx scripts/demo/drill-regrow-owner.ts` | P8.4 | Owner commits the next `pq.next` after a reveal |
| `pnpm --filter @bunker/ens test` | P4 | Offline tests |

## Web
| Path | Purpose |
|---|---|
| `apps/web/app/api/data/ens/route.ts` | `GET /api/data/ens` (list, EAC matrix, tx links); `?name=check.bunkerdesk.eth` returns the full verified profile |
| `apps/web/app/api/data/ens/owner-keys` | Public `pq` keys of the human Bunker Key for `key.bunkerdesk.eth` |
| `apps/web/app/.well-known/agent-registration.json` | ERC-8004 `agentURI` target (`?agent=<label>`); the registry-to-name half of ENSIP-25 |
| `packages/agents/src/guard/steps.ts` | Level 3: sets ENS `pq.status` to `evacuating`; drill reset |

## Config and env names (no values)
`OWNER_KEY_FILE` (the real file name ends with a space; the script tolerates it written without), `KEY_ENCRYPTION_KEY`, `DATABASE_URL`, `BLOX_BUNKER_VAULT`, `SEPOLIA_LOGS_RPC_URL` (override for log history), the Sepolia RPC URL variable names are in `.env.example`.

## Known gaps (from the lane notes)
- `flushPendingThreat()` deletes the queue key after writing, so a newer value queued in between is dropped.
- `packages/ens/package.json` lacks some workspace deps; they resolve through the repo root.
- The test customer's `pq.next` after regrow is empty by design.
- HCS-11 is written as an HCS-1 file with the Hiero SDK (see FEEDBACK).
