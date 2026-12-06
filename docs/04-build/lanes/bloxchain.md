# Lane C: Bloxchain fleet (P5.0 - P5.10)

Status: **all sub-phases done on Base Sepolia (6 Dec 2026)**. No fallback was needed. One item is TEMPORARY: REVIEWER is a dev key until P6.7 moves it to the phone.
Packages: `@bloxchain/sdk` 2.0.2, `@bloxchain/contracts` 2.0.0, `viem` 2.58.10 (printed by `scripts/bloxchain/proofs.ts`, read from the installed package.json files).

## Spike result (P5.0), at the top as asked
| Question | Result | Proof |
|---|---|---|
| (a) Can a runtime role hold meta-approve and meta-cancel? | **Yes** [OBSERVED]. REVIEWER (runtime role, wallet = dev key) signs `SIGN_META_APPROVE` / `SIGN_META_CANCEL` on `transfer` plus the two handler selectors; the BROADCASTER relays (it needs `transfer` with the three `EXECUTE_META_*` bits, added with `ADD_FUNCTION_TO_ROLE` on the built-in role; that is allowed, only wallet changes are blocked) | cancel https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19, approve https://sepolia.basescan.org/tx/0x154e2beaecc757031bfbb08bb0912c7eb71afd27c399e3aff5616b7e837f3b59 |
| (b) Does a pre-signed lockdown go stale after the next vault tx (`txCounter`)? | **No, it does not** [OBSERVED]. In protocol 1.1.0 (`@bloxchain/contracts` 2.0.0) `requestAndApprove` signs `txId == 0` (`EngineBlox._verifyNewMetaTxSignature`: "The signed txId MUST be 0"), so the signature is bound to the signer's **nonce** and the **deadline**, not to `txCounter`. The blob was signed, the vault then processed another request, and the blob still executed. It goes stale only when the OWNER's nonce moves (any other owner meta-tx): `InvalidNonce` (mined revert). This is better than the kernel assumed; DESIGN-KERNEL and INTEGRATION §9 / FEEDBACK item 11 should be corrected (see "Requests") | blob signed, then routine tx https://sepolia.basescan.org/tx/0x97d1c1c383a0860696a424b589598c42ebd8a8d64134110246f2f1866210551d, then lockdown https://sepolia.basescan.org/tx/0x5082424896ee75d4596a6cbc91dc776d8008345cc4b10b1ff173504f4cc7b9af and https://sepolia.basescan.org/tx/0x5963bb14cfd7dafea3fa0440d123edfcc015ad3459897b0a271e34f9cfd425b5; stale by owner nonce https://sepolia.basescan.org/tx/0xaeeb55989f1d46fb176f6528838c1b86638fa4699f067652d8fe4c8faf3897db |

## Sub-phases
| # | Status | Proof |
|---|---|---|
| P5.1 official addresses | done. `packages/bloxchain/src/official.ts`: `resolveOfficialNetwork(official, 84532)` → factory `0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8`, BasicAccount `0xcD82b509a099B69e612eBC8c20bBe9f900b17402`, catalog `createx-v1.1.0`, mint gas limit 16,777,216. Matches the observed factory; nothing hard-coded | https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8 |
| P5.2 keys | done. broadcaster `0x392604c3f7CeCf79DfEb5c966e100ea7E9ecB622` (0.01 ETH), requester `0x38B52B9A5d82604Ac506e678A23683EA7e54284e` (0.002 ETH), **TEMPORARY dev reviewer** `0xF162a2625cf6e465f8d407B6392427b31152f5EC`; all encrypted in `agent_keys` (chain base, agents `blox-broadcaster`, `blox-requester`, `blox-reviewer-dev`) | funding https://sepolia.basescan.org/tx/0xe30fb07654754db854efdd2a3303640c0749824730bff351f7fe0b97dac13ba3, https://sepolia.basescan.org/tx/0xa82d94bb7263531598b28e2b80d53032084a1d6c1cea49ed478a868b1647631d |
| P5.3 mint | done. Bunker Vault `0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6` (index 0), Client Vault (demo) `0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f` (index 1); owner = owner wallet, broadcaster, **recovery = the phone's real recovery_addr** `0x628443283C0b029b64601C93Bc035488D2DBFD95` (read back with `getRecovery()`), timelock 86,400 s. Measured mint gas 16,156,001 / 16,156,013 (cap 16,777,216) | https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d, https://sepolia.basescan.org/tx/0xb758bd7f37e14c658448584ea1cd2977c5d842d71df0839a228febd29b6a697d |
| P5.4 guard batch | done on both vaults; read back `getFunctionWhitelistTargets(transfer)` = USDC | artefacts `blox.bunker.whitelist-usdc`, `blox.client.whitelist-usdc` |
| P5.5 role batches | done on both vaults (three owner-signed batches each); read-back matches the table below | artefacts `blox.*.role-requester`, `role-reviewer`, `grant-broadcaster` |
| P5.6 float | done: 5 USDC to Bunker, 2 USDC to Client, from the owner wallet | https://sepolia.basescan.org/tx/0x908a81961ab54a0ba913e1a0f82b1f799850839af2c9c24228ad994f0a1edca8, https://sepolia.basescan.org/tx/0x4b0e200ae870b4c04832c605ab22401c790327817846f4e02fc221e1db924b74 |
| P5.7 allowed | done: 0.5 USDC, inner `COMPLETED`, balance delta checked (provider = owner wallet as a stand-in until a desk Base address exists; set `BLOX_PROVIDER_ADDRESS`) | https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2 |
| P5.8 rejected | done, both **mined reverts** (strict pre-flight names the error, then `simulationMode: 'skip'` sends it): self-approve `NoPermission`, non-whitelisted token `TargetNotWhitelisted` | https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76, https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7 |
| P5.9 review-before-settle | done with the TEMPORARY dev reviewer: two 1 USDC withdrawals PENDING; one CANCELLED, one COMPLETED. Redo with the phone in P6.7 (BLX-H4 is recorded with this caveat in its note) | pending https://sepolia.basescan.org/tx/0xbf812a3bb4bc8a57e8c84fa5c8f148938033e899c4df5fc1adb88333a34f3fb7, https://sepolia.basescan.org/tx/0x4726515fbfd9370203a629b4c5aad852b79e3818b68e64bb911fd03aa227c555; cancel and approve above |
| P5.10 lockdown | done on the Client Vault. Mode A (`lockdown.ts`): https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633 (whitelist removed) and https://sepolia.basescan.org/tx/0xf2aceafd2cc3d2b6c0836190787f1bb7d990058982945ccecf35fe513667c8ef (requester revoked); then a routine request reverts `NoPermission` https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3. Mode B (`presign-lockdown.ts` stores the blob encrypted in kv; `broadcast-presigned.ts` is what the guard does) ran end to end: https://sepolia.basescan.org/tx/0xbb354d94f583419a6ab3c64f996b676ba074a472974e93e7bedf7860f7e95307. The Client Vault is **re-armed** after each test (`lockdown.ts client --rearm`) | see proofs.ts |

Also rehearsed: the phone path with the dev key signing the RAW digest (`phone-rehearsal.ts`): https://sepolia.basescan.org/tx/0x3c1892fe3df1c28f87fa50b2ded3e1f5ae4c6700d8b9ab7455be7c73284bc7cc (meta-cancel, signed with `sign({hash})`, no EIP-191 prefix).

## Who can do what (generated from `GRANTS` in `roles.ts`; checked by `auditGrants()` and read back on-chain)
| Role | Holder | Selector | Actions |
|---|---|---|---|
| OWNER (built-in) | owner wallet, setup scripts only | guard/role batch handlers | SIGN_META_REQUEST_AND_APPROVE (no grant on `transfer`) |
| BROADCASTER (built-in) | relayer key (server) | handlers + `transfer` | EXECUTE_META_REQUEST_AND_APPROVE / APPROVE / CANCEL only (never a sign half) |
| RECOVERY (built-in) | the phone's recovery_addr | none | only takes ownership through the timelock; never tested live |
| AGENT_REQUESTER | requester key (guard and cfo will share it or get their own; max 2 wallets) | `transfer`, `requestAndApproveExecution`, `executeWithTimeLock` | SIGN_META_REQUEST_AND_APPROVE, EXECUTE_TIME_DELAY_REQUEST. No approve, no cancel |
| REVIEWER | dev key (TEMPORARY) → phone evm_reviewer (P6.7) | `transfer`, `approve…WithMetaTx`, `cancel…WithMetaTx` | SIGN_META_APPROVE, SIGN_META_CANCEL. Cannot create a request |

Sharp edges checked: (1) every grant is needed on both the execution selector and the handler selector; (2) a role may not mix sign and execute halves on one selector (`ConflictingMetaTxPermissions`), hence the separate relayer and signer roles; (3) permissions aggregate across a wallet's roles, so no wallet shares roles it should not; (4) the whitelist gates target+selector only: a requester with the routine grant can pay anyone up to the float (INTEGRATION §12 option 2; the Bunker Vault float is 3.5 USDC now); (5) meta-approve skips the timelock by design, so the REVIEWER key is the control; (6) the requester can also create withdrawals (PENDING) but cannot settle them (proved by the NoPermission revert).

## Helpers for the P6 lane (P6.7)
All exported from `packages/bloxchain/src/index.ts` (scripts import it by relative path; `@bunker/bloxchain` is not linked in root node_modules until the main session runs `pnpm install`).
- **Move REVIEWER to the phone:** run `pnpm tsx scripts/bloxchain/move-reviewer.ts [0xPhoneEvmReviewer]` (default: kv `pairing.evm_reviewer`). Code: `moveReviewerActions(e, from, to)` + `ownerBatch(c, "role", actions, {owner, broadcaster, defs})`. It adds the phone, revokes the dev key (atomic), on both vaults, and rewrites kv `blox.vaults.reviewer` (`temporary: false`).
- **Digest for the phone:** `reviewMeta(c, txId, reviewerAddr, "approve" | "cancel")` → unsigned meta-tx; `phoneRequest(c, unsigned)` → `{digest, kind, txId, recipient, amountMicro, deadline, nonce, vault, chainId, ...}` (rows to show, `digest` is what the phone signs RAW with `sign({hash})`, 65 bytes r||s||v). CLI: `pnpm tsx scripts/bloxchain/phone-digest.ts <approve|cancel> <txId> [bunker|client]`. `digestMatchesTypedData` confirms the typed-data hash equals the contract digest (true in every run).
- **Broadcast the phone's signature:** keep the unsigned meta-tx between display and broadcast with `encodeMeta` / `decodeMeta` (the digest changes if you rebuild it), then `submitPhoneSignature(c, {kind, unsigned, signature, broadcaster})` (asserts the inner status `COMPLETED` or `CANCELLED`). Create a PENDING request first with `requestWithdrawal(c, {requester, usdc, to, amount})`. Reference run: `phone-rehearsal.ts`.
- Context: `c = {pub, vault, readAs}` where `readAs` is any address holding a role (views are permissioned); kv `blox.vaults` has addresses, role ids, broadcaster, requester and reviewer. Keys: `actorWallet("broadcaster" | "requester" | "reviewerDev")` in `scripts/bloxchain/lib/store.ts`.
- **Guard (L3):** `decodeBlob(decrypt(kv "blox.lockdown.presigned.<vault lowercase>".enc))` then `broadcastLockdown(c, blob, broadcaster)`; reference: `broadcast-presigned.ts`. The blob is AES-GCM sealed with `encryptSecret(plain, "bunker/blox-lockdown/<vault lowercase>")`.

## Commands
```
pnpm tsx scripts/setup/blox-keys.ts          # P5.2 (idempotent)
pnpm tsx scripts/setup/blox-fleet.ts         # P5.1 + P5.3
pnpm tsx scripts/setup/blox-config.ts        # P5.4 + P5.5 (prints the read-back and the actor table)
pnpm tsx scripts/setup/blox-float.ts         # P5.6
pnpm tsx scripts/bloxchain/routine.ts bunker # P5.7
pnpm tsx scripts/bloxchain/rejected.ts bunker  # P5.8
pnpm tsx scripts/bloxchain/review.ts bunker  # P5.9
pnpm tsx scripts/bloxchain/spike.ts          # P5.0 B + P5.10 on the Client Vault (leaves it re-armed)
pnpm tsx scripts/bloxchain/lockdown.ts [--fleet|bunker|client] [--probe|--rearm]
pnpm tsx scripts/bloxchain/presign-lockdown.ts [--fleet|client] [--ttl 14400]   # sign right before a filmed take
pnpm tsx scripts/bloxchain/proofs.ts         # prints every proof with BaseScan links, records BLX-H1/H4
pnpm --filter @bunker/bloxchain test         # offline tests (9)
```
Data route (read-only): `GET /api/data/blox` (vaults, roles, latest events with links). Events are in `blox_events`; `kv` key `blox.vaults` holds the fleet record.

## Decisions (for the main session to copy into DECISIONS.md)
- Routine and withdrawal share `USDC.transfer`; the requester holds both `SIGN_META_REQUEST_AND_APPROVE` (immediate) and `EXECUTE_TIME_DELAY_REQUEST` (PENDING) on it. Loss is bounded by the float.
- Broadcaster execute rights on `transfer` are added to the built-in BROADCASTER role (no extra runtime role).
- Non-whitelisted proof token: the OP-stack WETH predeploy `0x4200...0006`, never funded (constant in `tokens.ts`).
- Lockdown scope: remove USDC from the `transfer` whitelist and revoke the requester wallet; OWNER, BROADCASTER, RECOVERY and REVIEWER are untouched.

## Requests for the main session
1. Run `pnpm install` so `@bunker/bloxchain` links into root `node_modules` (apps/web already declares it); the guard lane can then import `broadcastLockdown`, `decodeBlob`.
2. Correct DESIGN-KERNEL "Threat-adaptive" bullet and INTEGRATION §0(b)/§9, FEEDBACK item 11 (see below): the pre-signed lockdown is not `txCounter`-bound in this version, only owner-nonce and deadline bound.
3. Run `pnpm proofs:sync` (I did not). BLX-Q1, Q2, H1, H2, H3, H4 are recorded as done; Q3a, Q3b, Q4, H5 are not mine.
4. P6.7: run `move-reviewer.ts`, then redo review.ts-style cancel/approve with the phone; re-record BLX-H4 with the phone txs.

## Feedback for FEEDBACK.md
- **Item 11 correction [OBSERVED]:** on `@bloxchain/contracts` 2.0.0 a request-and-approve signature carries `txId = 0`, so a pre-signed batch does NOT go stale when other requests arrive. It goes stale only by signer nonce (`InvalidNonce`, tx https://sepolia.basescan.org/tx/0xaeeb55989f1d46fb176f6528838c1b86638fa4699f067652d8fe4c8faf3897db) or deadline. Docs and the SDK README still describe `txId == txCounter`. Suggest an optional "valid until nonce" or a tighten-only role nonce so an owner's unrelated meta-tx does not kill a stored emergency blob.
- **Item 3 confirmed:** strict simulation never mines a revert; `simulationMode: 'skip'` plus explicit `gas` does. We name the error with a strict pre-flight and send with skip. Mined reverts: NoPermission https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76, TargetNotWhitelisted https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7.
- **Item 4 measured:** mint gas 16,156,001 and 16,156,013 under the 16,777,216 cap (about 620k headroom, not 108k).
- **New:** `generateUnsignedMetaTransactionForNew` overwrites `params.nonce` with the signer's current nonce, so signing a second batch ahead of time (nonce n+1) needs the digest recomputed client-side (`withNonce`; the EIP-712 typed-data hash equals the contract digest, checked on-chain data). A `nonce` argument would remove the workaround.
- **New:** `BROADCASTER` has no grant on the ERC-20 `transfer` selector by default, and `OWNER` has none either; a first-time reader gets `NoPermission` on the relayer. The "first governed action" page should say `ADD_FUNCTION_TO_ROLE(BROADCASTER_ROLE, transfer, EXECUTE_META_*)` is required (allowed; only wallet changes on protected roles are blocked).
- **New:** role views return `functionSelector` hashes only; a selector-name registry in the SDK would make `getActiveRolePermissions` readable (our actor table maps them by hand).
- **Worked well:** `resolveOfficialNetwork` + `getOfficialBasicMint`, `assertOwnedAccount`, `readInnerOutcomes`, `explainError` (names the revert with decoded args), `resolveHandlerForSelectors`.

## Risks and temporary items
- REVIEWER = dev key `0xF162...52eC` (TEMPORARY); a stolen dev key could approve pending withdrawals up to the float. Replace in P6.7.
- The Bunker Vault float is 3.5 USDC and the Client Vault 1.9 USDC after the proof runs; the requester can pay anyone up to that (documented gap).
- A pre-signed blob stored in kv (client vault, demo) is stale after any owner meta-tx on that vault; re-run `presign-lockdown.ts` right before each take.
- Not covered: ERC-1271 on the deployed vault (item 9, not called); the ENS/ERC-8004 vault link (other lanes).

## BLX-H6: BunkerAccount (extends BasicAccount), 6 Dec ~17:30 IST
- `contracts/BunkerAccount.sol` inherits the official `BasicAccount` and adds ERC-1271 `isValidSignature` (owner ECDSA signature -> `0x1626ba7e`, else `0xffffffff`) and an owner-only, non-zeroable `pqCommitment` with `PqCommitmentSet(previous, current, by)`. Tighten-only as far as one owner allows: the commitment can be rotated but never cleared; it skips the timelock (limit, in the NatSpec).
- Pattern: BasicAccount disables initializers, so it is a **clone source**. `scripts/setup/blox-extend.ts` compiles with solc-js (0.8.35, viaIR, osaka, optimizer 200 = the official artifacts' settings; import callback into the pnpm store), links `EngineBlox` + three `*Definitions` to the official addresses, deploys the implementation, deploys the official `BasicFactory` artifact bytecode with that implementation, and calls `cloneBlox(owner, broadcaster, recovery, 86400)`. Runtime size 21,776 / 24,576.
- Addresses (Base Sepolia): clone `0xb87c7324004f54ABEfF58EFc16f683e05C6e3c82`, implementation `0x77d896ac41be5576dc0eecdd3ba4e2cd2eac6779`, factory `0x2d8080379240c93e3ae1ff1217470105433744c8`. pqCommitment = sha256(pk_ml_dsa_65 || pk_slh_dsa_128s) of the live desk key = `0x67f1cc97...a3bd` (tx https://sepolia.basescan.org/tx/0xfd2a86d12a5822cd8c91a4be41d28176c1c517a15ff05eebad3bf81e2500d85f).
- Read-back: owner sig `0x1626ba7e`, stranger `0xffffffff`, other message `0xffffffff`. BaseScan returns 403 to curl (bot block), so the check was done with `eth_call`, not the explorer pages. BLX-H6 recorded; artefacts `blox.extend.{implementation,factory,account,set-pq}`.
- Not done: the BunkerAccount is NOT the Bunker Vault (vaults stay official clones); not verified on BaseScan source (no API key used).
