# Bloxchain (ParticleCS): governed vaults for Bunker's agents

Prize: "Best Governed Agentic App with Bloxchain Protocol" ($1,750). Network: Base Sepolia (84532).
Status legend: ⬜ not done · ⏳ waiting for a proof (tx or link) · ✅ proven. Nothing below is proven until its `⏳ PROOF:` slot is filled with a BaseScan link.
Canonical names live in `docs/02-architecture/DESIGN-KERNEL.md`; if this page disagrees, the kernel wins. Build steps: `INTEGRATION.md`. Feedback: root `FEEDBACK.md`.

## 1. Why Bloxchain

| Point | What it means for Bunker |
|---|---|
| The rules sit in the account | Whitelist, role grants and the review step are contract state. A stolen agent key cannot skip the checks, because the contract checks them, not our server. What it can still do is bounded by a small float (see the honest limit below). |
| Humans and agents share authority | The agent only requests. A phone (human) reviews. A relayer submits. No single key holds unchecked control. |
| Pre-committed exits map onto whitelist plus review | Kernel rule: "Agents can pull the alarm. They can never pick the exit." The whitelist is the list of allowed targets; a withdrawal waits as PENDING until the phone approves or cancels it. |

Honest limit: Bloxchain gates by target contract and selector, not by amount or recipient. `USDC.transfer` to anyone is one rule. See "Known gap" below and root `FEEDBACK.md`.

## 2. Actors

| Actor | Can do | Cannot do | Key lives |
|---|---|---|---|
| OWNER | Sign config batches (guard, role), sign the lockdown, approve ownership changes. Setup scripts only. | Pay gas for batches (broadcaster does); run at runtime | Owner wallet `0x2D1633390D55b96Ae51Dc49b419163Ff7b969e41`. Key read from a file path by setup scripts; never printed |
| BROADCASTER | Submit signed meta-transactions, pay gas | Sign anything on behalf of another role; sign and execute the same selector (`ConflictingMetaTxPermissions`) | Relayer key on the server (Neon `agent_keys`, AES-256-GCM) |
| RECOVERY | Take ownership through a time-locked transfer in an emergency | Anything else | Paper key. Generated on the phone, copied by hand, never digital |
| Runtime `AGENT_REQUESTER` | Request only: sign `SIGN_META_REQUEST_AND_APPROVE` or `EXECUTE_TIME_DELAY_REQUEST` on allowed selectors | Approve, cancel, change roles or whitelist, touch OWNER, BROADCASTER or RECOVERY | guard's and cfo's Base keys (server, encrypted) |
| Runtime `REVIEWER` | Meta-approve and meta-cancel pending withdrawals (`SIGN_META_APPROVE`, `SIGN_META_CANCEL`) | Request, broadcast, change policy | Bunker Key phone, ECDSA key, offline PWA at `/key` |

Open check: the REVIEWER mapping is `[VERIFY]` in the kernel. Docs say permissions are per step and per selector, so it should work (see INTEGRATION.md, question (a)). A spike by 12:00 checks the REVIEWER mapping and the `txCounter` lockdown (a pre-signed lockdown goes stale after the next vault transaction).

## 3. Fleet

| Vault | Purpose | Minted by |
|---|---|---|
| Bunker Vault | Bunker's own operating float and provider payments | BasicFactory `cloneBloxDeterministic`, index 0 |
| Client Vault | Labelled demo client, opted in | BasicFactory `cloneBloxDeterministic`, index 1 |

Both are `BasicAccount` clones. Addresses come from `resolveOfficialNetwork` → `getOfficialBasicMint` in code.
At L3 the guard asks the relayer to submit the lockdown batch for each vault in the fleet: it removes the routine whitelist targets and revokes the requester grant, so every vault stops paying at once. The owner pre-signs this at setup `[VERIFY: see INTEGRATION.md, question (b); fallback is the owner running scripts/bloxchain/lockdown.ts]`.
The guard can tighten. The code gives it no way to loosen or choose a destination. The loss on Base is bounded by a small float, because the whitelist gates target and selector, not recipient or amount.

The lockdown is pre-signed, so it must be signed right before each filmed take. The owner-script fallback (`scripts/bloxchain/lockdown.ts`) is filmed once.

## 4. Flows

### 4.1 Routine (immediate)
```mermaid
sequenceDiagram
  participant A as AGENT_REQUESTER (cfo)
  participant R as Relayer (BROADCASTER)
  participant V as Bunker Vault
  participant U as USDC (whitelisted target)
  A->>A: sign SIGN_META_REQUEST_AND_APPROVE (EIP-712 digest from contract)
  A->>R: signed meta-tx
  R->>V: requestAndApproveExecution
  V->>V: check role step, handler+execution selector, whitelist
  V->>U: transfer(provider, amount)
  V-->>R: inner record COMPLETED
```

### 4.2 Sensitive (PENDING, then approve or cancel)
```mermaid
sequenceDiagram
  participant A as AGENT_REQUESTER
  participant V as Bunker Vault
  participant P as REVIEWER (Bunker Key phone)
  participant R as Relayer
  A->>V: executeWithTimeLock (withdrawal)
  V-->>V: record PENDING (releaseTime = now + 1 day minimum)
  alt phone approves
    P->>R: signed SIGN_META_APPROVE (skips the wait by design)
    R->>V: approveTimeLockExecutionWithMetaTx
    V-->>R: COMPLETED
  else phone cancels
    P->>R: signed SIGN_META_CANCEL
    R->>V: meta-cancel
    V-->>R: CANCELLED
  end
```
The direct `approveTimeLockExecution` needs 1 day on BasicAccount. Same-day settle is only possible by meta-approve.

### 4.3 Rejected (lands on-chain)
The headline rejection is **separation of duties**: the agent that requested a withdrawal tries to approve its own pending withdrawal and gets `NoPermission`. The second is `TargetNotWhitelisted`.

```mermaid
sequenceDiagram
  participant A as AGENT_REQUESTER (agent key)
  participant X as Attacker (stolen agent key)
  participant V as Bunker Vault
  A->>V: request a withdrawal (PENDING), then try to approve it itself, simulationMode skip
  V-->>A: revert NoPermission (tx mined, status failed)
  X->>V: payout to non-whitelisted contract, simulationMode skip
  V-->>X: revert TargetNotWhitelisted (tx mined, status failed)
```
The SDK simulates first in `strict` mode and would block these locally. We send with `simulationMode:'skip'` and an explicit gas limit so the revert has a BaseScan link.

### 4.4 Lockdown (threat level L3)
```mermaid
sequenceDiagram
  participant W as watch (threat L3)
  participant G as guard
  participant R as Relayer
  participant B as Bunker Vault
  participant C as Client Vault
  W->>G: HCS threat message, level 3
  G->>R: submit lockdown batch (owner-signed at setup)
  R->>B: guard batch: remove routine targets, role batch: revoke requester
  R->>C: same batch
  B-->>G: COMPLETED
  C-->>G: COMPLETED
  G->>G: set ENS pq.status=evacuating, call owner
```
If the pre-signed batch is stale or its deadline passed, the owner runs `scripts/bloxchain/lockdown.ts` instead.

### 4.5 Request state machine
```mermaid
stateDiagram-v2
  [*] --> PENDING: executeWithTimeLock
  [*] --> EXECUTING: requestAndApproveExecution (no wait)
  PENDING --> EXECUTING: approve (after releaseTime) or meta-approve (any time)
  PENDING --> CANCELLED: cancel or meta-cancel
  EXECUTING --> COMPLETED: guarded call succeeded
  EXECUTING --> FAILED: guarded call reverted
  COMPLETED --> [*]
  FAILED --> [*]
  CANCELLED --> [*]
```
There is no APPROVED status. A mined outer receipt can hold an inner `FAILED` record, so we assert the inner status.

## 5. Requirements

Prize text is quoted word for word from `research/sources/ethglobal-prizes-particlecs.md`; the H rows are the "Directions to explore" lines.

| ID | Requirement (verbatim) | How | Code path | Proof |
|---|---|---|---|---|
| BLX-Q1 | "Build with the latest public @bloxchain/contracts and @bloxchain/sdk using the current official deployment addresses" | Install npm `latest` on build day, pin and record versions; resolve addresses in code, none hard-coded | `packages/bloxchain/src/network.ts`, root `package.json` | ⏳ PROOF:BLX-Q1 |
| BLX-Q2 | "Deploy on any officially supported network with at least one governed Account" | BasicAccount "Bunker Vault" minted by BasicFactory on Base Sepolia | `packages/bloxchain/src/fleet.ts`, `scripts/setup/bloxchain-mint.ts` | ⏳ PROOF:BLX-Q2 |
| BLX-Q3a | "Submit a public GitHub repo (setup, architecture, and explorer/tx links)" | This README plus INTEGRATION.md; BaseScan link per action in section 6 | `docs/05-sponsors/bloxchain/README.md` | ⏳ PROOF:BLX-Q3a |
| BLX-Q3b | "a 2–4 minute demo video showing both an allowed and a rejected action enforced on-chain" | Allowed: requester pays whitelisted provider, `COMPLETED`. Rejected: the agent approving its own pending withdrawal (`NoPermission`, headline) and `TargetNotWhitelisted`, both sent with `simulationMode:'skip'` | `packages/bloxchain/src/requests.ts`, `scripts/demo/bloxchain-allowed-rejected.ts` | ⏳ PROOF:BLX-Q3b |
| BLX-Q4 | "Include a root-level `FEEDBACK.md` in that repository, complete the Bloxchain Builder Feedback Form with your repo URL and the link to that file, and note Form completion in your submission write-up" | Root `FEEDBACK.md` written from real friction; owner fills the form and the write-up says so | `/FEEDBACK.md` (repo root) | ⏳ PROOF:BLX-Q4 |
| BLX-H1 | "Go beyond a single bot holding one key or off-chain checks that can be bypassed." | Rules in the account; stolen agent key still reverts | `packages/bloxchain/src/guard.ts` | ⏳ PROOF:BLX-H1 |
| BLX-H2 | "Multi-actor Accounts: Split permissions across agents, automated checks, or humans so no single key holds unchecked control." | Five actors (section 2); on-chain role reads | `packages/bloxchain/src/roles.ts`, `scripts/demo/bloxchain-role-reads.ts` | ⏳ PROOF:BLX-H2 |
| BLX-H3 | "Coordinated Account fleets: Multiple governed Accounts working together across treasuries, markets, or autonomous services." | Optional: Client Vault next to Bunker Vault; lockdown hits both | `packages/bloxchain/src/fleet.ts`, `packages/bloxchain/src/lockdown.ts` | ⏳ PROOF:BLX-H3 (optional) |
| BLX-H4 | "Review-before-settle flows: Routine operations run under pre-approved rules while sensitive actions wait on hold to be reviewed, approved, or cancelled." | Routine immediate; withdrawals PENDING then meta-approve or meta-cancel by the phone | `packages/bloxchain/src/review.ts` | ⏳ PROOF:BLX-H4 |
| BLX-H5 | "Composable stacks: Pair Bloxchain's on-chain guardrails with DeFi protocols, agent identity, payment rails." | Vault in the ERC-8004 entry and ENS records; x402 buyers on Base pay into the vault (stretch) | `packages/ens/src/identity-links.ts`, `packages/bloxchain/src/identity.ts` | ⏳ PROOF:BLX-H5 |
| BLX-H6 | "Extending an Account contract is optional and not required to win." | Not extended: official BasicAccount clones only | none | ✅ by design |

Known gap (shown honestly): the allowlist gates the token contract, not the `to` address, and not the amount. Amount limits come from the reviewer cancelling. Routine and withdrawal both use `USDC.transfer`; INTEGRATION.md section 12 explains how we keep them apart and what is still open.

## 6. Judge's 60-second check

| Step | Link | Expect |
|---|---|---|
| 1. The governed account | `https://sepolia.basescan.org/address/<BUNKER_VAULT>` ⏳ PROOF:BLX-Q2 | Contract, EIP-1167 clone of the official BasicAccount |
| 2. The allowed tx | `https://sepolia.basescan.org/tx/<ALLOWED_TX>` ⏳ PROOF:BLX-Q3b | USDC `Transfer` event to a provider; inner record `COMPLETED` |
| 3. Rejected: agent approves its own pending withdrawal (headline) | `https://sepolia.basescan.org/tx/<REJECT_ROLE_TX>` ⏳ PROOF:BLX-Q3b | Failed tx, revert `NoPermission` |
| 4. Rejected: wrong target | `https://sepolia.basescan.org/tx/<REJECT_TARGET_TX>` ⏳ PROOF:BLX-H1 | Failed tx, revert `TargetNotWhitelisted` |
| 5. Pending then approved or cancelled | `https://sepolia.basescan.org/tx/<PENDING_TX>`, `<APPROVE_TX>`, `<CANCEL_TX>` ⏳ PROOF:BLX-H4 | PENDING then COMPLETED, and PENDING then CANCELLED |
| 6. On-chain role reads | `npx tsx scripts/demo/bloxchain-role-reads.ts` ⏳ PROOF:BLX-H2 | Prints owner, broadcaster, recovery, and the two runtime roles with their wallets. Reads need a wallet client (views are permissioned) |
| 7. Same account in the sponsor UI | `https://bloxchain.app` (open the vault) ⏳ PROOF:BLX-Q3b | Policies, Approvals, History match the above |
