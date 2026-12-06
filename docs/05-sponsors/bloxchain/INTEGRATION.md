# Bloxchain integration: end to end, for the build agent

> **Status after the build (6 Dec 2026, about 15:30 IST).** This file was written before the build and is kept as the code-level reference. Where it disagrees with the points below, the points win; the build facts are in [`ARCHITECTURE.md`](ARCHITECTURE.md), [`BUILD.md`](BUILD.md) and [`PROOFS.md`](PROOFS.md).
> - **Section 0 (a), proven:** a runtime REVIEWER role holds meta-approve and meta-cancel; the BROADCASTER relays and needs `transfer` with the three `EXECUTE_META_*` bits (added with `ADD_FUNCTION_TO_ROLE` on the built-in role).
> - **Section 0 (b) and section 9, corrected (D44):** a request-and-approve signature carries `txId = 0`, so a pre-signed lockdown does not go stale after other vault requests. It goes stale when the OWNER's nonce moves (`InvalidNonce`, mined) or at its deadline. Re-sign right before each filmed take.
> - **Section 0 (c):** `Account.sol` has no `isValidSignature` (source read); not called on the deployed vault.
> - **Mint gas:** 16,156,001 and 16,156,013 against the 16,777,216 cap, about 620k headroom (not 108k).
> - **Versions installed:** `@bloxchain/sdk` 2.0.2, `@bloxchain/contracts` 2.0.0, `viem` 2.58.10.
> - **File names changed.** `packages/bloxchain/src` has `official.ts`, `fleet.ts`, `roles.ts`, `meta.ts`, `requests.ts`, `lockdown.ts`, `tokens.ts`, `keys.ts`; scripts are `scripts/setup/blox-*.ts` and `scripts/bloxchain/*.ts`. The plan's `network.ts`, `guard.ts`, `review.ts` and `scripts/demo/bloxchain-*.ts` do not exist.
> - **ENS link:** `vault.base` was written to ENS after `BLOX_BUNKER_VAULT` was set.
> - **REVIEWER** is now the phone's `evm_reviewer` address on both vaults (the dev key was revoked).
> - **Extra sharp edges found:** `generateUnsignedMetaTransactionForNew` overwrites `params.nonce`; every grant is needed on both the execution and the handler selector; a role cannot mix sign and execute halves (`ConflictingMetaTxPermissions`). See the root `FEEDBACK.md`.


Source order: `docs/02-architecture/DESIGN-KERNEL.md` wins; then the research file `research/sponsors/bloxchain-particlecs.md`; then the official docs (fetched 6 Dec 2026). Where a name is not in those, it is marked `[VERIFY]`. Read `docs/05-sponsors/bloxchain/README.md` for the why.
Code lives in `packages/bloxchain/src/`. Setup scripts live in `scripts/setup/` and `scripts/bloxchain/`. They read key files by path and never print keys.

## 0. Three open questions, answered

| Q | Question | Answer | Source and reasoning |
|---|---|---|---|
| (a) | Can a runtime role hold meta-approve and meta-cancel on timelocked withdrawals, so the phone is REVIEWER? | **Yes** (confirm on-chain in build) | Docs "Core patterns": nine steps, each a `TxAction`; permissions are granted per step and per selector, including `SIGN_META_APPROVE` and `SIGN_META_CANCEL`. Runtime roles are made with `CREATE_ROLE` → `ADD_WALLET` → `ADD_FUNCTION_TO_ROLE`. The signer must hold the step for both the handler selector and the execution selector (`TECHNICAL_OVERVIEW.md` 4.1). The phone key must be an EOA (plain `ecrecover`). The relayer needs `EXECUTE_META_APPROVE` and `EXECUTE_META_CANCEL`. Not yet proven for our exact selectors: `[TO CONFIRM IN BUILD]` |
| (b) | Can a meta-transaction carry a deadline long enough for a lockdown the owner pre-signs? | **No, not reliably** | The deadline itself: `createMetaTxParams` takes a duration in seconds and sets `deadline = block.timestamp + duration`; I found no documented maximum (unknown). The real blocker is elsewhere. A new `SIGN_META_REQUEST_AND_APPROVE` must carry `txId == txCounter` and `nonce == signer nonce` at submission (`EngineBlox.verifySignature`; docs "Meta-transactions" points 7 and 8). Any other new request on the vault bumps `txCounter`, so a pre-signed lockdown goes stale after the next payment, whatever its deadline. There is also no "revoke all signatures" call (point 9) |
| (c) | Does BasicAccount implement ERC-1271 `isValidSignature`, which ENSIP-28 needs to list the vault? | **No** (for BasicAccount) | `contracts/core/pattern/Account.sol` shows no `isValidSignature`; its `fallback()` reverts `NotSupported`. The docs glossary says only the "Web3 (shell)" adds EIP-1271; "Base (shell)" and BasicAccount do not. Whether the Web3 shell can be minted from the official factory: `[VERIFY]` |

## 1. Install and record versions

```bash
pnpm add @bloxchain/sdk@latest @bloxchain/contracts@latest viem
pnpm ls @bloxchain/sdk @bloxchain/contracts viem   # paste the output into the README BLX-Q1 proof
```
- Research on 6 Dec found `@bloxchain/sdk` 2.0.2 (peer `viem ^2.49.4`, `@bloxchain/contracts ^2.0.0`) and `@bloxchain/contracts` 2.0.0, both published 2 Dec. Re-run `npm view` on build day; if a newer major or minor exists, use it and write the real numbers in `FEEDBACK.md`.
- Node 18.20 or later; TypeScript 5.3 or later (JSON import with `with { type: 'json' }`).
- Major 2 means catalog `createx-v1.1.0`. Mixing majors causes decode errors.

## 2. Addresses: resolve in code, never hard-code

```ts
import official from '@bloxchain/contracts/official-deployed-addresses.json' with { type: 'json' };
import { resolveOfficialNetwork, assertNetworkIsOfficial, getOfficialBasicMint, getOfficialAddress,
         basicFactorySendGasLimit } from '@bloxchain/sdk';
import { baseSepolia } from 'viem/chains';

const network = resolveOfficialNetwork(official, baseSepolia.id);   // 84532
assertNetworkIsOfficial(network);
const { factory } = getOfficialBasicMint(network);                  // BasicFactory
const guardDefs  = getOfficialAddress(network, 'GuardControllerDefinitions');
```
- Print the resolved addresses to the setup log (not to source). Compare with the repo's `official-deployed-addresses.json` and note any mismatch.
- Docs conflict seen on 6 Dec: the docs page "Deploy the Protocol" lists different addresses from the repo README and the JSON file. Trust the JSON shipped in `@bloxchain/contracts`. Logged in `FEEDBACK.md` item 10.

## 3. Mint the fleet

```ts
const f = new BasicFactory(publicClient, ownerWallet, factory, baseSepolia, basicFactorySendGasLimit(network));
// Bunker Vault, then Client Vault. Deterministic, stepped index.
const r0 = await f.cloneBloxDeterministic({ initialOwner: owner.address, broadcaster: broadcaster.address,
            recovery: RECOVERY_ADDRESS, timeLockPeriodSec: 86_400n, /* index: 0n */ }, { from: owner.address });
const bunkerVault = f.cloneAddressFromReceipt(await r0.wait())!;
await assertOwnedAccount(publicClient, bunkerVault, owner.address);
```
- `cloneBloxDeterministic` parameter shape for `index` and `salt`: `[VERIFY]` against the SDK types. Docs say default `salt = 0` and a stepped `index`; the address binds minter, index and salt. Use `cloneBlox` if the deterministic call misbehaves; the prize does not need deterministic addresses.
- `initialOwner` must equal `msg.sender`. Otherwise `RestrictedOwner`. So the owner EOA sends the mint directly. No relayer, Safe, 4337 wallet or multicall.
- Always pass `basicFactorySendGasLimit(network)`. Mint needs about 16.3M gas `[OBSERVED 6 Dec]`, against the 2^24 (16,777,216) cap: about 108k of headroom. If `eth_call` pre-flight fails, switch RPC (some public RPCs cap call gas).
- `RECOVERY_ADDRESS` is the paper key's address. The owner pastes the address into setup; the key itself never touches the machine.
- Time lock on BasicAccount: 1 to 90 days. We use the minimum, 86,400 s.
- Do not use `TestAccount` (1-second floor). It is not official and is not eligible.

## 4. Configure: guard batch, then role batch

A fresh account refuses everything. Three separate things are needed: function schema, whitelist, role grant. A whitelist is not a permission.

| Step | Batch | Actions | Detail |
|---|---|---|---|
| 1 | Guard (`GUARD_CONFIG_BATCH`) | `ADD_TARGET_TO_WHITELIST` | USDC for selector `EngineBlox.ERC20_TRANSFER_SELECTOR`. `transfer(address,uint256)` is pre-registered at init, so no `REGISTER_FUNCTION` for it |
| 2 | Role | `CREATE_ROLE('AGENT_REQUESTER')` | Max wallets 2 (guard, cfo) |
| 3 | Role | `ADD_WALLET` | guard Base key, cfo Base key |
| 4 | Role | `ADD_FUNCTION_TO_ROLE` | `AGENT_REQUESTER` gets request steps only (section 12) |
| 5 | Role | `CREATE_ROLE('REVIEWER')`, `ADD_WALLET(phone)`, `ADD_FUNCTION_TO_ROLE` | `SIGN_META_APPROVE` and `SIGN_META_CANCEL` on the withdrawal selector `[VERIFY handler selectors]` |
| 6 | Role | Built-in roles | OWNER: `SIGN_META_REQUEST_AND_APPROVE`. BROADCASTER: `EXECUTE_META_REQUEST_AND_APPROVE`, plus `EXECUTE_META_APPROVE` and `EXECUTE_META_CANCEL` for the review flow |

Exact names, copied from the research and docs:
- Guard batch: `GUARD_CONFIG_BATCH_META_SELECTOR` (handler), `GUARD_CONFIG_BATCH_EXECUTE_SELECTOR` (execution), operation type `keccak256(toHex('CONTROLLER_CONFIG_BATCH'))`, target = the account itself. Helpers: `GuardConfigActionType`, `encodeAddTargetToWhitelist`, `guardConfigBatchExecutionParams`. Submit with `guard.guardConfigBatchRequestAndApprove(signed, { from: broadcaster, gas: GAS_ENVELOPE.guardConfigBatch })`.
- Role batch: `R.ROLE_CONFIG_BATCH_META_SELECTOR` (from `RUNTIME_RBAC_FUNCTION_SELECTORS`), operation type `keccak256(toHex('ROLE_CONFIG_BATCH'))`. Helpers: `RoleConfigActionType`, `encodeAddFunctionToRole`, `roleConfigBatchExecutionParams`, `createBitmapFromActions`, `getBitValue`. `handlerForSelectors` for the ERC-20 transfer is `[G.REQUEST_AND_APPROVE_EXECUTION_SELECTOR]`.
- Enum member names for `CREATE_ROLE`, `ADD_WALLET`, `ADD_FUNCTION_TO_ROLE` in `RoleConfigActionType`: `[VERIFY]` in SDK types.
- Role-config batches cannot add wallets to OWNER, BROADCASTER or RECOVERY (`CannotModifyProtected`). The agent never gets those.
- One role may not hold both the sign half and the execute half for the same selector (`ConflictingMetaTxPermissions`). That is why the relayer and the signers are separate.
- Re-running a role batch reverts `ResourceAlreadyExists`. Read grants first. Change a grant with REMOVE plus ADD in one batch. Built-in grants may be non-revocable (`GrantNotRevocable`). For self-registered selectors `handlerForSelectors` must be the selector itself (`HandlerForSelectorMismatch`); use `resolveHandlerForSelectors`.
- Probe before use: `flowReadiness(guard, { selector, targets:[usdc], roles:[{ role, actions:[...] }] })`; require `.open === true`.
- Idempotent reference: repo `scripts/sanity-sdk/provision-account.ts` (`--dry-run`, `--offline`).

## 5. Meta-transaction signing

```ts
async function signAs(wallet, signerAddr, a) {
  const g = new GuardController(publicClient, wallet, account, baseSepolia);
  const p = await g.createMetaTxParams(account, a.handlerSelector, a.action /* TxAction */,
              a.durationSec /* a DURATION in seconds, not a timestamp */, 0n /* maxGasPrice */, signerAddr);
  const u = await g.generateUnsignedMetaTransactionForNew(signerAddr, a.target, 0n, a.gasLimit,
              a.operationType, a.executionSelector, a.executionParams, p);
  return new MetaTransactionSigner(publicClient, wallet, account, baseSepolia).signMetaTransactionWithWallet(u);
}
```
- The contract builds the EIP-712 digest. Do not use viem `signMessage` (EIP-191 prefix breaks `ecrecover`). Use `signMetaTransactionWithWallet`, or `account.sign({ hash: unsigned.message })` for an in-process key.
- For an existing pending request: `createUnsignedMetaTransactionForExisting(txId, metaTxParams)` then sign, or `createSignedMetaTransactionForExisting(txId, params, signer, key)` as in the docs.
- Agent signing: the agent's Base key signs `TxAction.SIGN_META_REQUEST_AND_APPROVE` for routine payments. The relayer submits. The agent never submits.
- Phone signing: the phone is an EOA; its meta-signature is plain `ecrecover`. The laptop builds the unsigned meta-tx and shows the digest on a QR code; the phone signs the digest with `sign({ hash })` and returns the 65-byte signature (inside the animated QR, with the ML-DSA and SLH-DSA signatures). The phone shows the decoded rows (action, target, amount, recipient, account, expiry), never only the hash. No ERC-1271: the signer must be an EOA.
- Signing details for a raw-digest signer on the phone `[VERIFY]`: the kernel sets `connect-src 'none'` (network APIs blocked), so the unsigned meta-tx must be built on the laptop and carried by QR.
- The handler selector signed must equal the function used to submit; `handlerContract` must equal the vault address.
- Nonce is per signer and sequential. Use `getSignerNonce(signer)`. Submit in order.

## 6. Execution paths

| Path | Call | Who | Time lock |
|---|---|---|---|
| One signature (routine) | `requestAndApproveExecution(signedMetaTx, { from: broadcaster })` | agent signs, relayer submits | none |
| Delayed request (sensitive) | `executeWithTimeLock(target, value, selector, params, gasLimit, operationType, { from })` | requester wallet | `releaseTime = now + 86,400 s`; record `PENDING` |
| Direct approve | `approveTimeLockExecution(txId)` | after `releaseTime` only (`BeforeReleaseTime` otherwise) | enforced |
| Meta-approve | `approveTimeLockExecutionWithMetaTx(metaTx)` | phone signs `SIGN_META_APPROVE`; relayer submits | skipped by design |
| Meta-cancel | handler name `[VERIFY]` (the SDK `createSignedMetaTransactionForExisting` with `TxAction.SIGN_META_CANCEL`) | phone signs; relayer submits | n/a |

- Security note: meta-approve collapses the time lock. The phone is the control, so the phone's key and local policy (sign only to an exit it created) matter. Say this in the demo, not only here.
- BasicFactory on Base Sepolia: `0xd0b7fb73518a6f02a06213c909ecb9f410c48da8` `[OBSERVED 6 Dec]`. The mint needs about 16.3M gas, so always pass `basicFactorySendGasLimit`.
- Headline rejection is separation of duties: the agent requests a withdrawal and then tries to approve it itself, which reverts `NoPermission`. `TargetNotWhitelisted` is the second. The vault holds a small float, because the whitelist gates target and selector, not recipient or amount.
- Spike by 12:00: check the REVIEWER mapping and the `txCounter` lockdown (a pre-signed lockdown goes stale after the next vault transaction, so sign it right before each take).
- Rejected demos: pass `{ simulationMode: 'skip', gas: 500_000n }` in the write options so the revert is mined. `'warn-only'` logs and sends. Default `'strict'` blocks locally and no tx appears.
  - `TargetNotWhitelisted`: same agent and selector, a target not on the list.
  - `NoPermission`: a fresh wallet with no role.

## 7. Reading state and checking results

```ts
await waitForTransactionAndAssertInner(publicClient, hash /* ...args per SDK */);  // throws on inner FAILED
```
- A mined outer receipt can carry an inner record `FAILED`. Assert `COMPLETED` every time (signature of `waitForTransactionAndAssertInner`: `[VERIFY]`).
- For ERC-20 `transfer`, also check a `Transfer` event or the balance. A token that returns `false` without reverting can still leave `COMPLETED`.
- Reads are permissioned. Build every reader with a wallet client, or you get `NoPermission(0x0)`. Calls named in the docs: `getFunctionWhitelistTargets(EngineBlox.ERC20_TRANSFER_SELECTOR)`, `getActiveRolePermissions(role)`, `getWalletRoles(address)`, `hasRole(hash, address)`, `getSupportedRoles()`, `getPendingTransactions()`, `getTransaction(txId)`, `getSignerNonce(signer)`, `SecureOwnable.owner()`, `getRecovery()`, `getBroadcasters()`.
- `scripts/demo/bloxchain-role-reads.ts` prints these for the judge.

## 8. Base Sepolia USDC

- Circle's testnet USDC on Base Sepolia is `0x036CbD53842c5426634e7929541eC2318f3dCF7e` `[OBSERVED 6 Dec]`. Still check it on BaseScan before whitelisting. 6 decimals.
- Get test USDC from Circle's faucet. Never assume the vault holds any until a BaseScan read says so.
- Fund the vault by sending USDC to the account address. For ETH use `call{value}`; the cold clone fails a `transfer` with the 2,300-gas stipend.

## 9. Lockdown design

Goal (kernel): at L3 the guard fires a lockdown the owner signed in advance, across the fleet. It removes routine targets and revokes the requester grant. Tighten only.

Finding: the pre-signed batch goes stale (question (b)). `txCounter` and the owner's nonce must match at the moment of submission.

| Mode | How | Use |
|---|---|---|
| A. Owner script (fallback, always works) | At L3 the guard alerts the owner (Twilio, owner's number only) and posts to HCS. The owner runs `pnpm tsx scripts/bloxchain/lockdown.ts --fleet`. It signs the guard batch (remove whitelist targets) and the role batch (remove requester wallets) for each vault with fresh `txCounter` and nonce; the relayer submits | Default for the demo and the submission |
| B. Pre-signed, fresh (demo) | The owner signs the batch minutes before the live drill, with no other request on that vault in between. The guard hands the stored blob to the relayer at L3. Works only while `txCounter` is unchanged and the deadline has not passed | Drill only. Say so on screen |
| C. Pre-signed approval of a PENDING lockdown (stretch) | The owner creates a lockdown request as `PENDING` at setup; it has a fixed `txId`. A pre-signed `SIGN_META_APPROVE` for that `txId` does not depend on `txCounter`. Needs the batch to be reachable on the delayed path, and the deadline to be long `[VERIFY both]` | Only if time allows |

Rules for all modes:
- Setup writes the blob to the encrypted store `[VERIFY schema: reuse Neon agent_keys style table]`. It is never committed.
- A leaked signature can be killed by advancing the owner's nonce with a cheap owner meta-tx, or by removing the wallet from the role (docs, Meta-transactions point 9).
- The guard never builds or signs a batch. It only forwards a blob the owner signed. If the blob is invalid, the vault rejects it. That keeps "agents pull the alarm; they never pick the exit".
- Lockdown must not remove the REVIEWER or OWNER. It removes AGENT_REQUESTER wallets and routine whitelist targets only.
- Drill inputs carry `drill: true` in every record.

## 10. The phone as REVIEWER

- Role `REVIEWER` holds the phone's ECDSA address (same key the kernel uses as the Hedera co-signer and Bloxchain reviewer). Steps: `SIGN_META_APPROVE`, `SIGN_META_CANCEL` on the withdrawal's handler and execution selectors. Relayer holds the `EXECUTE_META_*` halves.
- Local policy on the phone: sign an approve only if the transfer destination is an exit the phone created. Otherwise offer cancel.
- Fallback if (a) fails on the real contract: the OWNER role already holds `SIGN_*` for its own definitions. The owner's key (file on the laptop, script only) signs approve and cancel; the phone then acts as a display and confirm step (shows the decoded request, a human types a code), not as a signer. State this in the README if used.

## 11. The paper recovery key

- The phone PWA generates the key (WebCrypto or `viem` `generatePrivateKey`) and shows it once as words or hex to copy by hand. It is never saved, never in a QR, never logged.
- The owner types only the derived address into setup (`RECOVERY_ADDRESS`). The key is never on the laptop.
- RECOVERY can only take ownership through a time-locked ownership transfer. Do not test it live; read `getRecovery()` to prove the address.
- Proof for the README: BaseScan read of `getRecovery()` equals the address. No claim about "never digital" can be proven on-chain; say it is a procedure.

## 12. Routine and withdrawal both use `USDC.transfer`

Problem: the gate is target plus selector. Provider payments and withdrawals are the same call on the same token. If `AGENT_REQUESTER` may sign `SIGN_META_REQUEST_AND_APPROVE` on `transfer`, it can pay anyone, immediately.

| Option | What it does | Status |
|---|---|---|
| 1. Everything pending | `AGENT_REQUESTER` gets `EXECUTE_TIME_DELAY_REQUEST` only. Every transfer waits for the phone. Safe, but "routine immediate" is lost | Safe default |
| 2. Immediate for a small float | Keep routine immediate, but the Bunker Vault holds only a small operating float (the reserve is the Hedera vault). Loss is bounded by the float | Matches the kernel; weak against drain of the float |
| 3. Second target | Route routine payments through a different registered function or target (a tiny payment router `[VERIFY]` and extension is optional per the prize) so withdrawals and routine payments have different gates | Cleanest, more work |

Pick option 2 for the demo, show option 1 in the withdrawal flow, and log the gap in `FEEDBACK.md` item 2. Do not claim recipient-level control. Whether a second operation type on the same selector is allowed: `[VERIFY]`.

## 13. Identity links

| Link | How | Note |
|---|---|---|
| ERC-8004 entry | Put the vault address in the agent's registration file / metadata (`[VERIFY field name]`) in the IdentityRegistry `0x8004A818BFB912233c491871b3d84c89A494BD9e` | Kernel address |
| ENS `addr` | Do not set an extra `addr` to the vault. Only the owner sets `addr` | Kernel rule |
| ENS text record | Set a plain text record on the agent subname pointing at the vault (`bloxchain.vault` is our own key, not a standard) | Owner-set |
| ENSIP-28 `accounts[...]` | Needs an EIP-712 consent signed by the account. Contract accounts use ERC-1271. BasicAccount has no `isValidSignature` (question (c)), so **the vault cannot be listed through ENSIP-28 consent** unless the Web3 shell can be minted `[VERIFY]` | Say this plainly; list EOAs only |
| ENSIP-26 `agent-context` | Mention the vault address in the context text as an unverified claim | Fallback |

## 14. Stretch: PQ-gated release

- Idea: a release that is valid only with an ML-DSA signature checked on-chain by the existing verifier on Base Sepolia, `0x092c5d82069de997E34Ce2505CA7D5042f3721ef`.
- Its ABI is unverified `[VERIFY]`: read the verified source on BaseScan before any call.
- Gate fit: Bloxchain gates by target and selector, so the verifier or a small wrapper would have to be the whitelisted target; extending the account is not needed. Treat as stretch only. Do not claim on-chain PQ enforcement for the vault itself (kernel "Honest limits").

## 15. Gas and cost (estimates, measure and replace)

| Action | Estimate | Note |
|---|---|---|
| Mint (each vault) | about 16.2M gas, cap 16,777,216 | measured in research on Base Sepolia |
| Guard batch, role batch | `GAS_ENVELOPE.guardConfigBatch` etc. | use the SDK constants, record actual |
| Routine payment | 300,000 gas limit per the SDK example | actual lower |
| Rejected tx with `skip` | set `gas: 500_000n`; reverted tx still pays gas used | |
| Rough cost | At an assumed 0.01 gwei, 16.2M gas is about 0.00016 ETH; two vaults plus batches under 0.001 ETH `[TO CONFIRM IN BUILD]` | fund the owner and relayer from a faucet |

## 16. Failure modes and gotchas

| Symptom | Cause | Fix |
|---|---|---|
| `RestrictedOwner` at mint | sender is not `initialOwner` | owner EOA sends directly |
| Mint out of gas | contract wallet, or no gas limit | `basicFactorySendGasLimit(network)` |
| `NoPermission` after whitelisting | role batch missing | whitelist is not a permission |
| `NoPermission(0x0)` on a read | reader has no wallet client | build with wallet client |
| `TargetNotWhitelisted` | token not listed for that selector | add to whitelist |
| `ResourceAlreadyExists` | role batch re-run | read, then REMOVE plus ADD |
| Signature invalid | EIP-191 prefix | sign the contract digest |
| `MetaTxExpired` | duration too short | `createMetaTxParams` takes a duration |
| `InvalidNonce` or txId mismatch | another tx moved the nonce or `txCounter` | re-read and re-sign |
| `ConflictingMetaTxPermissions` | one role has sign and execute halves | split roles |
| `BeforeReleaseTime` | direct approve inside 1 day | use meta-approve |
| Outer receipt ok, nothing moved | inner `FAILED` | `waitForTransactionAndAssertInner` |
| Rejected tx not on explorer | `strict` simulation blocked it | `simulationMode:'skip'` |
- Public RPCs may cap `eth_call` gas; use another RPC if mint pre-flight fails.
- Bloxchain cannot deploy on Tachi (mint over its 1M per-tx cap). Not our network.
- Audit: Nethermind NM_0828 covers `contracts/core/` only. BasicAccount and BasicFactory are outside that report. Say so; do not claim "audited account".
- Never deploy our own copy or use `TestAccount` for the submission.
