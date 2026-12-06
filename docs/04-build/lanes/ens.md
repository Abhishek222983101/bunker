# Lane B: P4 ENS identity (6 Dec 2026)

Status labels: **real** = on-chain or live and proven by a link; **not deployed** = code is ready but needs the main session to deploy `apps/web`.
Everything is Sepolia ENSv2 (parent `bunkerdesk.eth`, owner wallet `0x2D16…9e41`) unless noted. Etherscan base `https://sepolia.etherscan.io/tx/`.

## Status per sub-phase

| Sub-phase | Status | Proof |
|---|---|---|
| P4.1 parent | real | register [0x2cd872d7…](https://sepolia.etherscan.io/tx/0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b), owner resolver [0x30d42104…](https://sepolia.etherscan.io/tx/0x30d42104887477fd06fd5d3d836beec5a3fdf5487919b7b994f89918e28a22d7), ENS app https://sepolia.app.ens.domains/bunkerdesk.eth. Fee 8.000021 MockUSDC. Real resolver in the commitment (no zero-resolver trap); subregistry was `0x0` at register time and accepted |
| P4.2 fleet | real | UserRegistry `0x8114D57F09a6F4a3eDe59a0067DCb1c5410B243e` ([deploy](https://sepolia.etherscan.io/tx/0x968066aa82e0c0b2c65333349adf26e60e447b6d0b9aa5ee17956ff06e344663), [setSubregistry](https://sepolia.etherscan.io/tx/0xfc81b5576929af4e7174cfa51e8b11923f38c3b8a0c040bac13c5ac276e0f09a), [guard gets ROLE_REGISTRAR+UNREGISTER](https://sepolia.etherscan.io/tx/0xa1a89c358558973caca3bc756006b67167b21ea804c1eb5ad2579c8e2fc10482)). Six subnames: watch, check, notary, cfo, guard, key (create txs in `ens.names`, rows `ens-subname-*` in artefacts) |
| P4.3 resolvers + EAC | real | One PermissionedResolver per agent (check + notary share the desk one). `grantSetterRoles` for watch/`threat.level`, guard/`pq.status`, guard/`pq.key`; `hasRoles` read back true for those and false for `pq.next`, cross-agent keys. **V-ENS-1 confirmed: resource = `keccak256(stringToHex(key))`** |
| P4.4 records | real | One multicall per name: [check](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066), [watch](https://sepolia.etherscan.io/tx/0xcbe0a5c571aacf220d5dee2164850d2ba1ecbef120af7306c49d2aa7738a3e03), others in `ens.names.txs["records:<label>"]`. ENSIP-26, ENSIP-31 (check, notary), addr 60 and 3030, `pq.*`. `vault.base` **skipped** (`BLOX_BUNKER_VAULT` unset); rerun `ens-records.ts` after lane C sets it |
| P4.5 ERC-8004 + ENSIP-25 | real (link half needs deploy) | Registry `0x8004A818…` on Hedera testnet via hashio, each agent from its own Hedera ECDSA key: check/desk agentId 501 [HashScan](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61), watch 502, cfo 503, guard 504. ENSIP-25 text set on each name ([check](https://sepolia.etherscan.io/tx/0xc3cb592ec3802234c119aaf60bfa4fa45f9faf23cf28687d2708a1e60a408856)). agentURI = `/.well-known/agent-registration.json?agent=<label>`. The registry-to-name half is read from the live file, so it passes only after `apps/web` is deployed with the extended route (**not deployed**) |
| P4.6 ENSIP-28 | real | Per name: `accounts-chains`, `accounts[11155111]`, `accounts[296]` and one EIP-712 consent per account (agent Sepolia key and Hedera EVM alias), each self-verified before write; [check](https://sepolia.etherscan.io/tx/0xffff512ff3870d735b429e70b770eed97a9db9c5b07bd342d5ad1b5e10ced894). Bloxchain vault cannot sign (no ERC-1271), linked by `vault.base` instead |
| P4.7 live resolver + cold agent | real except the paid step | `packages/ens/src/resolve/` (Universal Resolver reads, 15 s cache, log history) and `scripts/demo/cold-agent.ts`. Walk passes steps 1-2 and 4-8 live; step 3 (registry-to-name) waits for the deploy. The paid x402 Check was not run (rule: no paid calls). Reads are individual UR calls, not one batch |
| P4.8 EAC revert | real | allowed: [watch sets threat.level](https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c); mined reverts with `EACUnauthorizedAccountRoles` decoded by replay: [pq.next](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947), [addr(60)](https://sepolia.etherscan.io/tx/0x95427c407143cc3ed2111d2b1f644e9ced5c3b31d9d5dffc5f95bff1770bdd83). Row ENS-H4 |
| P4.9 backup + lifecycle | real | H5: owner [grants watch-backup](https://sepolia.etherscan.io/tx/0xfd2d63a51be3a2b34da36eca6dd5df769396bc1d50e6eb6fe47bd73b86b6e07f), backup [writes threat.level](https://sepolia.etherscan.io/tx/0x4a22b5256a8cf5db7a22f9065869e81f6c0cf658ab52b89a4518ca5d93191f3f) (it still cannot set `pq.next`). H2: [spawn](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae). H3: owner commits `pq.next` ([tx](https://sepolia.etherscan.io/tx/0x911532516438474b6dbfdf71d40b53586b0d2bbac33d8a51efcf04af8a50db3d)), drill `pq.status=compromised`, [prune](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b), [regrow](https://sepolia.etherscan.io/tx/0xe77347a6d578f40b968a548b64dd03be407681fe1795a01e4b9df1c85acb36de) on a fresh resolver after the revealed set matched `pq.next`. **The customer is a labelled TEST CUSTOMER** (`watch-testcustomer`, own PQ keys, `test_customer` and `drill` in its on-chain agent-context and in `fleet_names`). The queued `threat.level` write (`kv.ens_pending`) is wired via `flushPendingThreat()` and was flushed once (seq 8) |
| P4.10 HCS-11 / HCS-14 | real | Profile topic [0.0.11758424](https://hashscan.io/testnet/topic/0.0.11758424), desk account memo `hcs-11:hcs://1/0.0.11758424` ([account](https://hashscan.io/testnet/account/0.0.11757048)), UAID `uaid:aid:2jjYxRKn…;uid=0.0.11757048;registry=erc8004;proto=mcp;nativeId=hedera:testnet:0.0.11757048` inside the profile. Rows SDA-X6 and MPA-X5 |

Rows recorded in `proofs.json`: ENS-Q1, Q2, H2, H3, H4, H5, H6, H7, H8, H9, SDA-X6, MPA-X5. **Left for the main session:** ENS-Q3, Q4, H1 (after deploy, run the cold agent; it must exit 0).

## Decisions
- **Key-set hash.** `pq.key` / `pq.next` use `@bunker/core` `pqCommitment` (sha256 over ML-DSA-65 pk then SLH-DSA-128s pk, `sha256:<hex>`), the function the phone already used for `pq_next`. The draft ENSIP's node-bound preimage is not used; the pairing's `pq_next` cannot be recomputed without the phone. Cost: a commitment is replayable across names (draft rule 5). Follow-up if time allows.
- **`key.` name** carries the phone pairing: `pq.key` from `mldsa_pk`+`slh_pk` with url `/api/data/ens/owner-keys` (new route, not deployed), `pq.next` = pairing `pq_next`.
- **ERC-8004 per agent**, each registered by its own Hedera key (not only the desk), so each name has its own two-way link; notary reuses the desk id.
- **`addr(3030)`** is the 20-byte EVM alias of the agent's Hedera ECDSA key (candidate (a) of INTEGRATION §6.6). The cold agent maps it to `0.0.N` through the mirror and checks it equals the 402 `payTo`.
- **Payment-preference asset address** for HTS USDC is the long-zero form `0x…068cda` (consistent with `0.0.5449` = `0x…1549` in the kernel). Base Sepolia USDC `0x036CbD53…` checked on chain (`symbol()` = USDC).
- **Resolver rights come in through `initialize(grants, calls)`** for spawn and regrow, so the orchestrator never holds a setter role and never writes `pq.next`.
- **Consents** use `expiresAt` = now + 1 year (limit 2 years).
- **HCS-11** is written as an HCS-1 file with the Hiero SDK, because the standards SDK inscriber logs in to Kiloscribe and got HTTP 401 for the desk key. The SDK's own reader (Kiloscribe CDN) cannot read it; read the topic directly.
- **Logs RPC.** Alchemy free caps `eth_getLogs` at 10 blocks and publicnode prunes, so history reads use the Tenderly public gateway (`SEPOLIA_LOGS_RPC_URL` overrides).
- Owner key file: the real file name ends with a space; `scripts/ens/lib.ts` tolerates `OWNER_KEY_FILE` written without it.

## Helpers for other lanes (`@bunker/ens`)
- `setRecord(agent, key, value, { label? })` signs with that agent's own Sepolia key (EAC decides). Guard: `setPqStatus("evacuating")` or `setRecord("guard", "pq.key", ...)`. Watch backup: `setRecord("watch-backup", "threat.level", "2", { label: "watch" })`.
- `flushPendingThreat({ writer? })` writes `kv.ens_pending.threat.level` (`{level, seq, at}`) to `watch.<parent>` and clears it. The worker may call it after each queued write. Known gap: it deletes the queue key after the write, so a newer value queued in between is dropped.
- `readEnsState(parent)` returns kv `ens.names`: `agents[label] = { name, resolver, createTx }`, `keys[agent]` (Sepolia address), `userRegistry`, `erc8004[label] = { agentId, registerTx }`, `txs`.
- `resolveAgentProfile(deps, name)` is the verified profile; `/api/data/ens` (list, EAC matrix, tx links) and `/api/data/ens?name=check.bunkerdesk.eth` (full profile) wrap it (not deployed).
- Sepolia keys live in `agent_keys` with `chain = "sepolia"` for desk, watch, cfo, guard, watch-backup (0.01 ETH each).

## Commands
```
pnpm tsx scripts/setup/ens-register.ts      # P4.1 (idempotent)
pnpm tsx scripts/setup/ens-keys.ts          # Sepolia keys + funding
pnpm tsx scripts/setup/ens-fleet.ts         # P4.2 + P4.3
pnpm tsx scripts/setup/ens-records.ts       # P4.4 (rerun after vault.base exists)
pnpm tsx scripts/setup/ens-erc8004.ts       # P4.5
pnpm tsx scripts/setup/ens-consents.ts      # P4.6
pnpm tsx scripts/ens/forbidden-edit.ts      # P4.8 (sends new txs each run)
pnpm tsx scripts/ens/lifecycle.ts           # P4.9 (guarded by kv flags; spawn/regrow run once)
pnpm tsx scripts/ens/hcs-identity.ts        # P4.10 (creates a new topic each run)
pnpm tsx scripts/ens/record-proofs.ts
pnpm tsx scripts/demo/cold-agent.ts check.bunkerdesk.eth
pnpm -s --filter @bunker/ens test
```

## Open questions and risks
- Deploy `apps/web` so the registration file, `/api/data/ens` and `/api/data/ens/owner-keys` go live; then cold agent step 3 passes.
- `packages/ens/package.json` has no `@bunker/db`, `@bunker/hedera`, `@bunker/core`, `@hiero-ledger/sdk`, `drizzle-orm`; they resolve through the repo root today. Add them as workspace deps.
- Repo scripts import `@bunker/ens` by relative path because the root does not link it.
- The test customer's `pq.next` after regrow is empty by design; the owner would commit a new one from the phone.
- `[VERIFY]` ENSIP-31 clients accepting an `eip155:296` entry for Hedera; Hedera as chain id in ENSIP-28 is our reading.
