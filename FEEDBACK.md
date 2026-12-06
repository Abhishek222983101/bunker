# FEEDBACK.md: Bloxchain Builder Feedback (Bunker)

Bloxchain Builder Feedback Form: ⬜ to complete (https://forms.gle/DKkTisEkeEeh7nay7)
Repo URL and a link to this file go in the form. The submission write-up will say "Bloxchain Builder Feedback Form completed" once done.

**Status of the evidence (6 Dec 2026):** every item below was checked against the live build on Base Sepolia (chain 84532). Each claim has a BaseScan link, or says plainly that we did not test it. Raw timeline: [`docs/05-sponsors/bloxchain/SESSION-LOG.md`](docs/05-sponsors/bloxchain/SESSION-LOG.md). Build notes: [`docs/04-build/lanes/bloxchain.md`](docs/04-build/lanes/bloxchain.md).

**Versions installed and used** (printed by `scripts/bloxchain/proofs.ts` from the installed package.json files): `@bloxchain/sdk` 2.0.2, `@bloxchain/contracts` 2.0.0 (protocol 1.1.0), `viem` 2.58.10. Official factory `0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8` ([BaseScan](https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8)), resolved in code with `resolveOfficialNetwork(official, 84532)`. Nothing is hard-coded.

**What we built on it:** two BasicAccount clones: Bunker Vault [`0xf7E6…9be6`](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) and Client Vault (demo) [`0x215F…4c6f`](https://sepolia.basescan.org/address/0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f); five actors (OWNER, BROADCASTER, RECOVERY, AGENT_REQUESTER, REVIEWER); a USDC whitelist; PENDING withdrawals that the Bunker Key phone cancels or approves; a lockdown the guard fires.

## Items

| # | Item | Severity | Outcome in build |
|---|---|---|---|
| 1 | 1-day minimum timelock | High for hackathons and agents | Confirmed. Meta-approve is the same-day path |
| 2 | Gating by target and selector, not amount or recipient | High | Confirmed by design. Loss bounded by a small float |
| 3 | Strict simulation hides reverts by default | Medium | Confirmed. Two mined reverts with `simulationMode: 'skip'` |
| 4 | Factory mint gas near the cap | Medium | Confirmed, but headroom is about 620k, not 108k |
| 5 | `initialOwner` must be `msg.sender` | Low | Consistent with build; revert not re-tested |
| 6 | Permissioned view reads | Medium | Confirmed in practice (reads need a role address) |
| 7 | Inner `FAILED` inside a mined receipt | Medium | Pattern confirmed; no inner `FAILED` hit live |
| 8 | No post-quantum signer option | Medium (for us) | Unchanged. PQ stays off-chain |
| 9 | No ERC-1271 on BasicAccount | Medium (for us) | Source read; worked around by extending (item 17, BLX-H6): our `BunkerAccount` has it, the vaults still do not |
| 10 | Docs: stale addresses and scattered names | Low to Medium | Partly re-checked; see item |
| 11 | Pre-signed meta-tx goes stale | **Corrected: Medium** | **Docs wrong in our version.** Bound to owner nonce and deadline, not `txCounter` |
| 12 | `generateUnsignedMetaTransactionForNew` overwrites `nonce` | Medium | New. Workaround in code |
| 13 | BROADCASTER and OWNER have no grant on a token `transfer` | Medium | New. First run gives `NoPermission` |
| 14 | Grants needed on two selectors; sign and execute can't share a role | Low | New |
| 15 | Role views return selector hashes only | Low | New |
| 16 | An offline signer can't verify what a digest approves | Medium (for us) | New. Phone shows "Unverifiable" |
| 17 | Extending BasicAccount (clone source, library linking, storage) | Low | New. Worked first time; see item |

### 1. 1-day minimum timelock
- **What happened:** BasicAccount accepts a timelock of 1 to 90 days. We minted both vaults with 86,400 s. A request made with `executeWithTimeLock` sits `PENDING` for a day, so a direct approve cannot finish in a one-day build.
- **Repro:** mint with the official factory ([Bunker Vault mint](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d), timelock 86,400 s), request a 1 USDC withdrawal ([PENDING](https://sepolia.basescan.org/tx/0xbf812a3bb4bc8a57e8c84fa5c8f148938033e899c4df5fc1adb88333a34f3fb7)).
- **Workaround that works:** REVIEWER meta-approve and meta-cancel skip the wait by design. PENDING then CANCELLED: [cancel](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19). PENDING then COMPLETED: [approve](https://sepolia.basescan.org/tx/0x154e2beaecc757031bfbb08bb0912c7eb71afd27c399e3aff5616b7e837f3b59) (second request [PENDING](https://sepolia.basescan.org/tx/0x4726515fbfd9370203a629b4c5aad852b79e3818b68e64bb911fd03aa227c555)). These ran with the dev reviewer key; the phone version is in item 16 and in the proof table.
- **Not tested:** the direct `approveTimeLockExecution` before `releaseTime` (docs say it reverts `BeforeReleaseTime`). We never called it.
- **Impact:** a "timelock" and a "same-day review" are two different things. The quickstart does not say that meta-approve is the same-day path.
- **Suggestion:** a shorter floor on testnets for the official factory, or a clearly labelled sandbox account. Say in the quickstart that meta-approve is the same-day path.

### 2. Gating by target and selector, not by amount or recipient
- **What happened:** the whitelist lists the token contract per selector. `USDC.transfer` to any address is one rule. Provider payments and withdrawals are the same call, so one selector cannot give them different policies. There is no on-chain amount limit.
- **Repro:** read back `getFunctionWhitelistTargets(transfer)` on both vaults (= USDC). Allowed routine payment: [0.5 USDC, inner `COMPLETED`](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2). The requester holds both `SIGN_META_REQUEST_AND_APPROVE` (immediate) and `EXECUTE_TIME_DELAY_REQUEST` (PENDING) on `transfer`.
- **Workaround:** the Bunker Vault holds only a float (3.5 USDC after the proof runs; the Client Vault 1.9 USDC), so a stolen requester key can pay anyone up to the float and no more. Withdrawals of the real reserve are PENDING and the phone decides.
- **Impact:** this is the main gap between "rules in the account" and "rules a treasury needs". The payment in the proof went to a stand-in address (the owner wallet); the whitelist has no recipient field to test.
- **Suggestion:** optional per-selector argument rules (recipient allowlist, max amount per call or per day) as a guard extension, or an official example router that adds caps.

### 3. Strict simulation hides reverts by default
- **What happened:** the SDK pre-flights with `simulateContract` in `strict` mode. A rejected action throws locally and never reaches the chain, so there is no explorer link. With `{ simulationMode: 'skip', gas }` the revert is mined.
- **Repro and proof:** we run strict first (it names the error), then send with `skip`. Agent approves its own pending withdrawal: [`NoPermission`](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76). Transfer on a non-whitelisted token (the OP-stack WETH predeploy `0x4200…0006`, never funded): [`TargetNotWhitelisted`](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7). After lockdown a routine request also reverts: [`NoPermission`](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3). The drill's attacker bot repeats the first two ([c](https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd), [d](https://sepolia.basescan.org/tx/0x9cc67a2d11150ef706e6dabb9f4b928e82772a6d13fccc945a2e2532855284a4)).
- **Impact:** the prize asks for a rejected action "enforced on-chain". The default path cannot show that. We found the option by reading the SDK source.
- **Suggestion:** put `simulationMode` next to the rejected step in the first-action docs. Return the decoded revert name in all modes.

### 4. Factory mint gas near the cap
- **What happened:** the mint costs about 16.2M gas against the 2^24 (16,777,216) cap on Base Sepolia.
- **Measured:** 16,156,001 (Bunker Vault) and 16,156,013 (Client Vault), so headroom is about 620k gas. Our pre-build note said about 108k; that was wrong.
- **Proof:** [Bunker mint](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d), [Client mint](https://sepolia.basescan.org/tx/0xb758bd7f37e14c658448584ea1cd2977c5d842d71df0839a228febd29b6a697d). `basicFactorySendGasLimit(network)` sets the limit.
- **Impact:** any contract wallet, relayer or multicall that adds gas can break the mint. A capped RPC `eth_call` fails the pre-flight and looks like a contract error.
- **Suggestion:** state the cap and headroom in the mint docs. Add an SDK error that says "gas cap" instead of a generic revert.

### 5. `initialOwner` must be `msg.sender`
- **What happened:** per the docs the factory reverts `RestrictedOwner` otherwise. In the build the owner wallet mints both vaults (owner = owner wallet), so this was never in our way. We did not trigger the revert.
- **Impact:** a relayer or Safe cannot mint a vault for a user. Right for security, awkward for an agent that onboards clients.
- **Suggestion:** an optional signed "mint on behalf" path with the same owner binding.

### 6. Permissioned view reads
- **What happened:** registry views need a caller that holds a role. Our helper context is `{ pub, vault, readAs }` where `readAs` is any role holder. A plain public client or the BaseScan "Read contract" tab is not enough.
- **Proof:** the role read-back in `scripts/bloxchain/proofs.ts` (needs a script). Docs say a view reverts `NoPermission(0x0)` otherwise; we did not capture that revert.
- **Impact:** a judge cannot read roles from the explorer. Our on-chain role proof needs the script.
- **Suggestion:** make role and whitelist reads public views (the state is on-chain anyway), or add a public summary getter.

### 7. Inner `FAILED` inside a mined receipt
- **What happened:** the outer transaction can succeed while the inner record is `FAILED`. We assert the inner status on every action (`readInnerOutcomes`, `waitForTransactionAndAssertInner`), and our artefact log stores both, for example "success / inner COMPLETED" and "reverted / inner NoPermission".
- **Not hit live:** we never produced an inner `FAILED` record. The pattern is from the docs.
- **Impact:** a green BaseScan status does not prove the action.
- **Suggestion:** emit a failure event with the revert data, or surface the inner status on the explorer.

### 8. Post-quantum signers
- **What happened:** meta-transaction signers are EOAs checked with plain `ecrecover`. A role cannot require an ML-DSA or other PQ signature.
- **Impact:** Bunker is about post-quantum exits. The vault's authority is classical today. We say so on every surface and anchor PQ signatures off-chain (the phone signs ECDSA, ML-DSA-65 and SLH-DSA-128s for Hedera exits). An on-chain PQ verifier (stretch `PQGate`) was not built.
- **Suggestion:** a pluggable signer scheme per role (a verifier-contract hook), so a role can require an on-chain PQ check.

### 9. ERC-1271 on BasicAccount
- **What happened:** `Account.sol` has no `isValidSignature`; `fallback()` reverts `NotSupported` (source read, 6 Dec). We did not call `isValidSignature` on the deployed vault.
- **Impact:** ENSIP-28 account consent needs ERC-1271 for contract accounts, so the vault cannot be listed in ENS `accounts[...]` through a consent. We link it with text records instead (`agent-context`, `vault.base`; decision D20). `vault.base` was skipped at first and written to ENS after `BLOX_BUNKER_VAULT` was set (ens-records rerun).
- **Suggestion:** say plainly in the account docs which shell has 1271, and whether the Web3 shell can be minted from the official factory. Consider 1271 on BasicAccount, validating owner meta-signatures.

### 10. Docs: addresses and scattered names
- **What happened:** at research time the "Deploy the Protocol" page and the repo README showed different BasicFactory addresses, and the meta-tx page mixes `signMessage` advice with a warning against it.
- **In build:** we never copied an address from a page. `resolveOfficialNetwork` read the package JSON: factory `0xd0B7…8Da8`, BasicAccount `0xcD82…7402`, catalog `createx-v1.1.0`, and that factory is the one that minted our vaults. We did not re-compare the docs page after install.
- **Impact:** a builder who copies from the page can use a wrong address. The prize asks for "current official deployment addresses".
- **Suggestion:** generate the docs address tables from the JSON at build time. Add one page: role, step, selector, handler, per flow.

### 11. Pre-signed meta-transactions: the docs describe `txCounter`, the contracts use the nonce
- **What the docs say:** a pre-signed request-and-approve must carry `txId == txCounter`, so any other request on the vault makes it stale.
- **What we saw [OBSERVED]:** in `@bloxchain/contracts` 2.0.0 a request-and-approve signature carries `txId = 0` (`EngineBlox._verifyNewMetaTxSignature`: "The signed txId MUST be 0"). The signature is bound to the signer's **nonce** and the **deadline**. Our test: sign a blob, let the vault process an unrelated routine request, then fire the blob. It still executed.
- **Repro:** blob signed, then [routine tx](https://sepolia.basescan.org/tx/0x97d1c1c383a0860696a424b589598c42ebd8a8d64134110246f2f1866210551d), then lockdown ([guard batch](https://sepolia.basescan.org/tx/0x5082424896ee75d4596a6cbc91dc776d8008345cc4b10b1ff173504f4cc7b9af), [role batch](https://sepolia.basescan.org/tx/0x5963bb14cfd7dafea3fa0440d123edfcc015ad3459897b0a271e34f9cfd425b5)). It goes stale only when the OWNER's nonce moves: [`InvalidNonce`, mined](https://sepolia.basescan.org/tx/0xaeeb55989f1d46fb176f6528838c1b86638fa4699f067652d8fe4c8faf3897db).
- **Our decision:** D44. We re-sign right before each filmed take. The guard path stores the blob AES-GCM sealed and `broadcast-presigned.ts` fires it; it ran end to end ([mode B](https://sepolia.basescan.org/tx/0xbb354d94f583419a6ab3c64f996b676ba074a472974e93e7bedf7860f7e95307)). Re-arming the Client Vault is itself an owner meta-tx, so it stales any older blob.
- **Impact:** better than the docs say, but an unrelated owner action still kills a stored emergency blob.
- **Suggestion:** fix the docs and SDK README (they still say `txId == txCounter`). Add an optional "valid until nonce" mode or a tighten-only role nonce, so an owner's routine meta-tx does not kill the emergency blob.

### 12. `generateUnsignedMetaTransactionForNew` overwrites `params.nonce`
- **What happened:** the helper sets `params.nonce` to the signer's current nonce. Signing a second batch ahead of time (nonce n+1) therefore needs the digest recomputed client-side.
- **Workaround:** `withNonce` in our code. The EIP-712 typed-data hash equals the contract digest (`digestMatchesTypedData` is true in every run).
- **Suggestion:** accept a `nonce` argument.

### 13. BROADCASTER and OWNER have no grant on a token `transfer` by default
- **What happened:** a first run gets `NoPermission` on the relayer. The fix is `ADD_FUNCTION_TO_ROLE(BROADCASTER_ROLE, transfer, EXECUTE_META_*)`, which is allowed (only wallet changes on protected roles are blocked).
- **Proof:** the grant is part of the owner-signed batches ([Bunker grant-broadcaster](https://sepolia.basescan.org/tx/0x9ed88b345d1d0b7cfedc50ab61575c822384a58b95ebc77ea6ed0d1581ffade8), [Client grant-broadcaster](https://sepolia.basescan.org/tx/0x1af54a26ecdc44a63dbf17df121e5383006add44823c01ffe12cedf877956f4a)).
- **Suggestion:** say this on the "first governed action" page.

### 14. Grants are needed on two selectors; sign and execute halves cannot share a role
- **What happened:** every grant is needed on both the execution selector and the handler selector. A role may not mix a sign half and an execute half on one selector (`ConflictingMetaTxPermissions`), so we have separate relayer (execute) and signer roles. Permissions aggregate across a wallet's roles.
- **Impact:** a lot of ceremony before the first action works. The result is clean separation of duties.
- **Suggestion:** one page: role, step, selector, handler, for each flow.

### 15. Role views return selector hashes only
- **What happened:** `getActiveRolePermissions` returns `functionSelector` hashes, so we map them to names by hand for our actor table.
- **Suggestion:** a selector-name registry in the SDK.

### 16. An offline signer cannot verify what a digest approves
- **What happened:** for a review, our offline phone receives only the EIP-712 digest and signs it RAW with `sign({hash})`, 65 bytes r||s||v, no EIP-191 prefix. That works ([rehearsal cancel](https://sepolia.basescan.org/tx/0x3c1892fe3df1c28f87fa50b2ded3e1f5ae4c6700d8b9ab7455be7c73284bc7cc)). But the phone cannot tell that the digest binds the withdrawal on screen, so it shows "Unverifiable". Cancel needs the hold gesture; approve also needs typing the last 4 hex characters of the digest.
- **Proof:** the ceremony flow with a simulated phone (test seed) on both paths: [meta-cancel](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801), [meta-approve](https://sepolia.basescan.org/tx/0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5). REVIEWER was moved from the dev key to the real phone's address on both vaults ([Bunker](https://sepolia.basescan.org/tx/0x60b8aa37e8e453ac5357048bde20a724841f07a04230d394f9e10a3077cb75c8), [Client](https://sepolia.basescan.org/tx/0x2f161755a55be389bc7f710d23b9665ef3532c8998aacc1d33daeb5f5b6d9417)). A review with the real phone is an owner on-camera step and is not recorded yet.
- **Suggestion:** a documented way to show the request fields next to the digest (a typed-data preview, or a short request hash the contract can emit).

## What worked well
- The "first governed action" page is a real skeleton: mint, configure, one allowed, one rejected. We followed it and every step landed ([allowed](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2), [rejected](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7)).
- A runtime role can hold meta-approve and meta-cancel: REVIEWER signs, the BROADCASTER relays. Proven twice: [cancel](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19), [approve](https://sepolia.basescan.org/tx/0x154e2beaecc757031bfbb08bb0912c7eb71afd27c399e3aff5616b7e837f3b59).
- Clear separation of duties (OWNER, BROADCASTER, RECOVERY, runtime roles) and the agent-assisted guide that says to give an agent a requester-only role. The agent that requested a withdrawal cannot approve it.
- The contract builds the EIP-712 digest, so there is no digest mismatch bug on our side.
- Official addresses ship as a JSON file with helpers: `resolveOfficialNetwork`, `getOfficialBasicMint`, `assertOwnedAccount`.
- Named errors (`TargetNotWhitelisted`, `NoPermission`, `InvalidNonce`, `ConflictingMetaTxPermissions`) plus `explainError` (names the revert with decoded args), `readInnerOutcomes` and `resolveHandlerForSelectors` make failures easy to read.
- The role and whitelist batches are atomic: one owner-signed batch revoked a dev key and added the phone in the same transaction.
- The hosted app shows Policies, Approvals and History for the same account, useful for a demo.

## Asks
1. Correct the `txId == txCounter` wording in the docs and SDK README (item 11), and consider a "valid until nonce" mode for tighten-only emergency actions.
2. Optional per-selector rules for recipient and amount (item 2).
3. Public role and whitelist views, or a public summary getter (item 6).
4. Put `simulationMode: 'skip'` next to the first rejected step (item 3).
5. A `nonce` argument on `generateUnsignedMetaTransactionForNew` (item 12).
6. Say which Account shell has ERC-1271 (item 9).

### 17. Extending BasicAccount: what worked, what was friction
- **What worked:** `contract BunkerAccount is BasicAccount` compiled first time with the artifacts' own settings (0.8.35, viaIR, optimizer 200, osaka); adding two members cost 682 bytes (runtime 21,776 of 24,576). The `BasicFactory` artifact takes its implementation in the constructor, so a custom account needs no fork: deploy our implementation, deploy the official factory bytecode around it, `cloneBlox`. ERC-1271 was five lines on top of `owner()`. Deployed on Base Sepolia on the first run: `isValidSignature(owner sig)` returns `0x1626ba7e`, a stranger and a wrong message return `0xffffffff`. This closes item 9 for our own account (ENSIP-28 consent can now be signed by the vault).
- **Friction:** (1) BasicAccount's constructor disables initializers, so it can only be a clone source; this is documented in the NatSpec but not on the "extend" docs page, and a direct `new` + `initialize` reverts. (2) Compiling from source needs the four library addresses (`EngineBlox` and three `*Definitions`); `linkReferences` lists them but nothing says "take them from `official-deployed-addresses.json`", and with solc-js you link the placeholders yourself. (3) A new storage variable must sit after the base layout; there is no storage-gap or namespaced-storage guidance for derived accounts. (4) The `setPqCommitment` path is owner-only and skips the timelock because adding a governed function means registering a function schema; a worked example of a custom governed function would help.
- **Suggestion:** a short "Extending BasicAccount" page with the clone-source pattern, the library-linking recipe, and a custom governed function example; ship `isValidSignature` in BasicAccount behind the owner check.
- **Proof:** https://sepolia.basescan.org/address/0xb87c7324004f54ABEfF58EFc16f683e05C6e3c82 (clone), set commitment https://sepolia.basescan.org/tx/0xfd2a86d12a5822cd8c91a4be41d28176c1c517a15ff05eebad3bf81e2500d85f.

## Build notes
One row per session. The full timeline with every link is in [`docs/05-sponsors/bloxchain/SESSION-LOG.md`](docs/05-sponsors/bloxchain/SESSION-LOG.md).

| Date (IST) | What | Items |
|---|---|---|
| 6 Dec, early | Read docs, contracts and SDK; designed the vault fleet, roles and flows | 9, 10, 11 (as first read) |
| 6 Dec ~12:22 to ~12:27 | Minted both vaults, configured guard and roles, funded floats, allowed and rejected actions, review cancel and approve, lockdown spike | 1, 2, 3, 4, 11, 12, 13 |
| 6 Dec ~12:43 | REVIEWER moved from the dev key to the real phone address on both vaults | 16 |
| 6 Dec ~14:52 | Drill: attacker bot and lockdown with re-arm | 3, 11 |

## Other partners' feedback
- Hedera: `docs/05-sponsors/hedera/FEEDBACK.md`
- ENS: `docs/05-sponsors/ens/FEEDBACK.md`
