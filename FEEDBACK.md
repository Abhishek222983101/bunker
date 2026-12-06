# FEEDBACK.md: Bloxchain Builder Feedback (Bunker)

Bloxchain Builder Feedback Form: ⬜ to complete (https://forms.gle/DKkTisEkeEeh7nay7)
Repo URL and a link to this file go in the form. The submission write-up will say "Bloxchain Builder Feedback Form completed" once done.

Status of the evidence: items below come from reading the docs, the contracts and the SDK on 6 Dec 2026 and from first-pass design. Anything not yet seen on a live transaction is marked `[TO CONFIRM IN BUILD]`. Replace each with a BaseScan link when proven.
Versions used: `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0 at research time `[TO CONFIRM IN BUILD: record the installed versions]`.

## Items

| # | Item | Severity |
|---|---|---|
| 1 | 1-day minimum timelock | High for hackathons and agents |
| 2 | Gating by target and selector, not amount or recipient | High |
| 3 | Strict simulation hides reverts by default | Medium |
| 4 | Factory mint gas near the cap | Medium |
| 5 | `initialOwner` must be `msg.sender` | Low |
| 6 | Permissioned view reads | Medium |
| 7 | Inner `FAILED` inside a mined receipt | Medium |
| 8 | No post-quantum signer option | Medium (for our use) |
| 9 | No ERC-1271 on BasicAccount | Medium (for our use) |
| 10 | Docs: stale addresses and scattered names | Low to Medium |
| 11 | Pre-signed meta-tx goes stale (`txCounter`, nonce) | High (for pre-signed lockdown) |

### 1. 1-day minimum timelock
- **What happened:** BasicAccount accepts a timelock of 1 to 90 days. Direct `approveTimeLockExecution` before `releaseTime` reverts `BeforeReleaseTime`. In a one-day build the direct approve can never complete.
- **Evidence:** docs "Deploy the Protocol" (Time lock: 1 day to 90 days); `sdk-core-patterns` ("Approving before `releaseTime` reverts"). The teaching `TestAccount` has a 1-second floor but is not official.
- **Impact:** Review-before-settle can only be shown by meta-approve (which skips the wait) or by cancel. That works, but it is less obvious that a "timelock" and a "same-day review" are two different things. `[TO CONFIRM IN BUILD: live PENDING then COMPLETED and PENDING then CANCELLED]`
- **Suggestion:** Allow a shorter floor on testnets for the official factory, or ship an official "sandbox" account on testnets (clearly labelled). Document in the quickstart that meta-approve is the same-day path.
- **Severity:** High for hackathons and agent use.

### 2. Gating by target and selector, not by amount or recipient
- **What happened:** The whitelist lists the token contract per selector. `USDC.transfer` to any address is one rule. Provider payments and withdrawals are the same call, so they cannot be given different policies on one selector. Amount limits do not exist on-chain.
- **Evidence:** docs "first governed action" ("The allowlist gates the token contract, not the `to` address encoded in `transfer`"). Our design needed a float limit and a reviewer who cancels over-limit requests.
- **Impact:** A requester allowed to pay immediately can pay anyone. We bound loss by keeping a small float in the vault and routing withdrawals through the pending path. `[TO CONFIRM IN BUILD]`
- **Suggestion:** Optional per-selector argument rules (recipient allowlist, max amount per call or per day) as a guard extension; or an official example router that adds caps.
- **Severity:** High. It is the main gap between "rules in the account" and "rules a treasury needs".

### 3. Strict simulation hides reverts by default
- **What happened:** The SDK pre-flights with `simulateContract` in `strict` mode. A rejected action throws locally and never reaches the chain, so there is no explorer link.
- **Evidence:** SDK `BaseStateMachine.executeWriteContract` (research read of the repo). To get a mined revert, pass `{ simulationMode: 'skip', gas: 500_000n }`.
- **Impact:** The prize asks for a rejected action "enforced on-chain". The default path cannot show that. We found the option only by reading the source. `[TO CONFIRM IN BUILD: BaseScan links for TargetNotWhitelisted and NoPermission]`
- **Suggestion:** Put `simulationMode` in the first-action docs next to the rejected step. Return the decoded revert name from the SDK in all modes.
- **Severity:** Medium.

### 4. Factory mint gas near the cap
- **What happened:** The mint uses about 16.2M gas against the 2^24 (16,777,216) cap on Base Sepolia, which leaves about 108k gas of headroom.
- **Evidence:** research file gotchas; `basicFactorySendGasLimit(network)` exists to set it. Sepolia L1 needs about 76.7M with a 100M send limit. `[TO CONFIRM IN BUILD: measured gas for both vaults]`
- **Impact:** Any contract wallet, relayer or multicall breaks the mint. Some public RPCs cap `eth_call` gas, so the pre-flight fails and looks like a contract error.
- **Suggestion:** State the cap and headroom in the mint docs; add an SDK preflight error that says "gas cap" instead of a generic revert.
- **Severity:** Medium.

### 5. `initialOwner` must be `msg.sender`
- **What happened:** The factory reverts `RestrictedOwner` if the sender is not the initial owner.
- **Evidence:** docs "Official mint rules"; troubleshooting table.
- **Impact:** A relayer or Safe cannot mint a vault for a user. For a fleet it means the same owner EOA mints every vault. Correct for security, awkward for an agent that onboards clients.
- **Suggestion:** An optional signed "mint on behalf" path (owner signs, a relayer sends), with the same owner binding.
- **Severity:** Low.

### 6. Permissioned view reads
- **What happened:** Registry views revert `NoPermission(0x0)` without a wallet client.
- **Evidence:** docs "first governed action" step 7; research gotchas.
- **Impact:** A judge or auditor cannot read roles with a plain public client or a block explorer "Read contract" tab. Our "on-chain role reads" proof needs a script.
- **Suggestion:** Make role and whitelist reads public views (they hold no secrets, since the state is on-chain anyway), or add a separate public summary getter.
- **Severity:** Medium.

### 7. Inner `FAILED` inside a mined receipt
- **What happened:** The outer tx can succeed while the inner record is `FAILED` or the token returned `false`.
- **Evidence:** docs "Core patterns" (a `FAILED` record means the guarded call reverted after approval); "first governed action" step 8 (a token that returns `false` can still leave `COMPLETED`).
- **Impact:** A green BaseScan status does not prove the action. We assert inner status with `waitForTransactionAndAssertInner` and check the `Transfer` event. `[TO CONFIRM IN BUILD]`
- **Suggestion:** Emit a clear failure event with the revert data; mark the outer tx as failed or surface the inner status on the explorer.
- **Severity:** Medium.

### 8. Post-quantum signers
- **What happened:** Meta-transaction signers are EOAs checked with plain `ecrecover`. There is no way to require an ML-DSA or other PQ signature on a role.
- **Evidence:** docs "Core patterns" (plain `ecrecover`); research gotchas (owner meta-signers must be EOAs).
- **Impact:** Our project is about post-quantum exits. The vault's authority is classical today. We state this as an honest limit and anchor PQ signatures off-chain. A stretch uses an existing ML-DSA verifier on Base Sepolia `[VERIFY ABI]`.
- **Suggestion:** A pluggable signer scheme per role (an ERC-1271-style or verifier-contract hook), so a role can require an on-chain PQ check.
- **Severity:** Medium for us; low for most users today.

### 9. ERC-1271 on BasicAccount
- **What happened:** BasicAccount has no `isValidSignature`. The glossary says only the "Web3 shell" adds EIP-1271.
- **Evidence:** `contracts/core/pattern/Account.sol` (no `isValidSignature`; `fallback()` reverts `NotSupported`); docs glossary, "Web3 (shell)". `[TO CONFIRM IN BUILD: call isValidSignature on the deployed vault and record the revert]`
- **Impact:** ENSIP-28 account consent needs ERC-1271 for contract accounts, so the vault cannot be listed in ENS `accounts[...]` through consent. We link the vault by plain text and agent-context instead.
- **Suggestion:** Say plainly in the account docs which shell has 1271, and whether the Web3 shell is mintable from the official factory. Consider 1271 on BasicAccount, validating owner meta-signatures.
- **Severity:** Medium.

### 10. Docs
- **What happened:** The "Deploy the Protocol" page lists BasicFactory and other addresses that differ from the repo README and `official-deployed-addresses.json`. The meta-tx page mixes `signMessage` raw advice with a warning against `signMessage`. Handler selector names for meta-approve and meta-cancel are hard to find in one place.
- **Evidence:** docs page vs repo README on 6 Dec 2026 (different BasicFactory addresses). `[TO CONFIRM IN BUILD: re-compare after install]`
- **Impact:** A builder who copies from the docs page gets a wrong or old address. The prize asks for "current official deployment addresses", so this matters.
- **Suggestion:** Generate the docs address tables from the JSON at build time. Add one page: role, step, selector, handler, for each flow.
- **Severity:** Low to Medium.

### 11. Pre-signed meta-transactions go stale
- **What happened:** A new `SIGN_META_REQUEST_AND_APPROVE` must carry `txId == txCounter` and the signer's current nonce. Any other request on the vault changes the counter, so a batch signed in advance becomes invalid whatever its deadline. There is no revoke-all call.
- **Evidence:** `EngineBlox.verifySignature` (`validateTransactionId`, `validateNonce`); docs "Meta-transactions" points 7 to 9. `[TO CONFIRM IN BUILD: submit a pre-signed batch after a second request and record the revert]`
- **Impact:** Our "owner pre-signs a lockdown at setup" design does not hold. The fallback is an owner-run script. See `docs/05-sponsors/bloxchain/INTEGRATION.md` section 9.
- **Suggestion:** An optional "any txId" or "valid until nonce" mode for tighten-only policies, or a standing emergency role that can only remove permissions.
- **Severity:** High for pre-signed emergency actions.

## What worked well
- The "first governed action" page is a real skeleton: mint, configure, one allowed, one rejected. `[TO CONFIRM IN BUILD]`
- Clear separation of duties (OWNER, BROADCASTER, RECOVERY, runtime roles) and the agent-assisted guide that says to give an agent a requester-only role.
- The contract builds the EIP-712 digest, so there is no digest mismatch bug on our side.
- Official addresses ship as a JSON file with helpers (`resolveOfficialNetwork`, `getOfficialBasicMint`).
- Named errors (`TargetNotWhitelisted`, `NoPermission`, `RestrictedOwner`) and `flowReadiness` make failures easy to read.
- The hosted app shows Policies, Approvals and History for the same account, useful for a demo.

## Live build notes (template)
Add one block per session, newest first. Each claim needs a tx or file link.

```
### YYYY-MM-DD HH:MM IST
- Did:
- Worked:
- Friction (what, evidence, time lost):
- Maps to item #:
- Proof link (BaseScan or file):
```

### 2026-12-06
- Did: read docs and contracts; designed vault fleet, roles, flows.
- Friction: found the docs address mismatch (item 10), the `txCounter` staleness (item 11), no 1271 (item 9).
- Proof link: ⏳ none yet `[TO CONFIRM IN BUILD]`

## Other partners' feedback
- Hedera: `docs/05-sponsors/hedera/FEEDBACK.md`
- ENS: `docs/05-sponsors/ens/FEEDBACK.md`
