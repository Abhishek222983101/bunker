# Bunker design kernel: the canonical names, IDs and rules

Version 1, 6 Dec 2026, 08:30 IST.
- If code or another doc disagrees with this file, this file wins until `docs/04-build/DECISIONS.md` records a change.
- Labels: `[VERIFY]` means check during the build; `[UNVERIFIED]` means not yet checked against the live network or docs.

## One line
When the math under the agent economy starts to crack, Bunker's agents move first, and get paid to help every other agent move.

## The safety rule: pre-committed exits
**Agents can pull the alarm. They can never pick the exit.**
- **Humans commit every exit while things are calm:**
  - evacuation destinations (the sealed accounts);
  - the lockdown rule set;
  - the next key set (`pq.next`).

  Each commitment is signed with two post-quantum (PQ) signature families and anchored on HCS and ENS.
- **Under threat, an agent may only trigger an exit that was committed in advance.** It is tighten-only: an agent never writes a destination, loosens a rule or picks a successor key.
- **Result (accurate claim):**
  - Pre-committed exits make the *agents* unable to pick destinations.
  - On Hedera the vault needs the phone co-signature.
  - On Base the loss is bounded by a small float (Bloxchain gates target and selector, not recipient or amount).
  - PQ signatures (ML-DSA-65 + SLH-DSA-128s) are attestations and evidence. On-chain enforcement is classical ECDSA until Hedera ships PQ keys.
  - The sealed (hollow, never-signed) accounts are the one quantum-safe-at-rest part.
  - Key rotation is hygiene, not quantum protection.

## Threat levels (0–3)
| Level | Meaning | Automatic response |
|---|---|---|
| L0 calm | No credible new evidence | The CFO optimises runway and yield |
| L1 elevated | New credible evidence | Hot keys rotate in place (Hedera `AccountUpdate`, same account ID). Schedule expiries shorten |
| L2 high | Official urgency or a sharp rise in market odds | The CFO de-risks: withdraws from Bonzo, raises the USDC runway, tightens caps. Bloxchain withdrawals take the review path only |
| L3 critical | A break is likely or observed (canary) | **1.** The ceremony for the evacuation schedule signed in advance (vault → sealed) is requested. **2.** The guard fires the Bloxchain lockdown the owner signed in advance, across the vault fleet. **3.** ENS `pq.status=evacuating`. **4.** The owner is called (Twilio, owner's number only) |

**Inputs:**
- official advisories (NIST, NSA, CISA);
- cryptanalysis papers (IACR ePrint; arXiv cs.CR and quant-ph), classified by an LLM bought over x402 (Rhizo);
- Polymarket Q-Day odds;
- canary status.

Drill inputs carry `drill: true` in every record, screen and HCS message.

## Agents (each has its own Hedera account, ENS subname and resolver)
| Agent | ENS subname | Hedera account | Role | Money |
|---|---|---|---|---|
| desk | `check.<parent>`, `notary.<parent>` | `desk` (ECDSA, hot) | Sells Check, Notary and Threat over x402. `payTo` for all revenue | Earns USDC; pays HCS fees |
| watch | `watch.<parent>` | `watch` (ECDSA, hot) | Computes the threat level, signs it, posts it to HCS `threat`, writes ENS `threat.level` | Pays Rhizo inference over x402 |
| cfo | `cfo.<parent>` | `cfo` (ECDSA, hot) | DeFi decisions: SaucerSwap V2 swaps, Bonzo deposit and withdraw, plus one small borrow it guards against liquidation. Posts to HCS `decisions` | Pays Rhizo; trades within caps |
| guard | `guard.<parent>` | `guard` (ECDSA, hot) | Rotates keys, requests evacuation, triggers the Bloxchain lockdown, sets ENS `pq.status`, runs drills | Gas only |
| key (human) | `key.<parent>` | none (phone) | The Bunker Key: an offline phone that approves ceremonies | none |

**Subname tokens** are held by the owner wallet. Agents hold only resolver text roles.

**Parent name:** `<parent>` is picked in phase E1 (`bunkerdesk.eth`, confirmed by the owner 6 Dec), on Sepolia ENSv2. Only the parent name lives in config; everything else resolves live.

## Hedera (testnet)
**Agent keys.**
- `desk`, `watch`, `cfo` and `guard` use ECDSA secp256k1 hot keys.
- The keys are stored encrypted in the Neon table `agent_keys` with AES-256-GCM; the master key `KEY_ENCRYPTION_KEY` lives in env.
- Each key is rotated in place: `AccountUpdate` signed by both the old and the new key.

**Vault.**
- The `vault` key is a KeyList with threshold 2 of {guard key, Bunker Key phone ECDSA key}.
- The vault holds the reserve and moves only through a Schedule.

**Sealed accounts.**
- `sealed-1` and `sealed-2` are hollow accounts, created by sending HBAR to an EVM alias whose key exists only on the phone.
- They have never signed, so their public key has never been revealed; only its hash is public. Shor's algorithm needs a public key.
- They are the evacuation destinations.

**Pre-signed evacuation schedule.**
- At setup, the guard creates `ScheduleCreate(Transfer vault → sealed-1)` with the memo `EXIT-1` and signs it.
- It executes when the phone adds its signature (`ScheduleSign`). The destination cannot change after creation.

**Seed.**
- One labelled HBAR transfer from the owner's existing testnet operator (`0.0.11332739`), plus 5 USDC from `0.0.11333306`.
- No top-ups after the seed (MPA-H3).

**HCS topics.** `threat`, `reports`, `decisions`, `books`, `ceremony`. Each submit key is the posting agent's key.

**Assets.**
- USDC testnet `0.0.429274` (6 decimals): the x402 revenue asset. The DeFi USDC is a different token, `0.0.5449` (see DeFi).
- Facilitator: Blocky402 testnet `https://api.testnet.blocky402.com` (fee payer `0.0.7162784`).
- SDK: `@hiero-ledger/sdk` **2.90.1, pinned**, because `@x402/hedera` 2.33.0 pins it.

**DeFi (CFO).** The CFO holds two USDCs: `0.0.429274` (x402 revenue) and `0.0.5449` / `0x0000000000000000000000000000000000001549` (SaucerSwap and Bonzo) `[OBSERVED 6 Dec]`.
- SaucerSwap V2 SwapRouter `0.0.1414040`, QuoterV2 `0.0.1390002`, WHBAR `0.0.15058`.
- Bonzo LendingPool `0.0.4999355` (an Aave v2 fork, called directly).
- Bonzo reserves: XSAUCE, USDC (5449), KARATE, HBARX, SAUCE, WHBAR. No WHBAR → 429274 pool exists. WHBAR → 5449 exists only at fee 3000 `[OBSERVED 6 Dec]`.
- Chainlink HBAR/USD testnet feed `0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a`: a staleness-checked **context** input. The testnet pool price is about 3.5× off Chainlink (100 HBAR → 1.41 USDC vs $0.0496), so Chainlink is never a veto.
- **Slippage rule:** ≤ 1% against the pool's own QuoterV2 quote. Chainlink deviation is shown and logged, not used as a veto.

**Identity.**
- ERC-8004 IdentityRegistry `0x8004A818BFB912233c491871b3d84c89A494BD9e` (`0.0.7919997`) on the Hedera testnet; Sepolia has the same address and is the fallback.
- HCS-14 UAID inside an HCS-11 profile (account memo).
- `/.well-known/ucp`.

## Paid routes (x402 v2, `hedera:testnet`, payTo = `desk`, asset USDC)
| Route | Price | Returns |
|---|---|---|
| `GET /api/x402/threat` | $0.001 | Current level, inputs, signatures, HCS sequence number |
| `GET /api/x402/check?target=` | $0.01 | Quantum-exposure report for a Hedera account, HTS token, EVM address or ENS name: grade A–F and actions. Signed with ML-DSA-65 now and SLH-DSA-128s shortly after (async); anchored on HCS `reports` |
| `POST /api/x402/notary` | $0.002 | Two-family countersignature plus an HCS anchor for a 32- or 48-byte hash |

**Free routes:**
- `GET /api/free/check?target=` returns the grade only, unsigned and rate-limited.
- The MCP server at `/api/mcp` offers free teaser tools and points to the paid routes.

**Discovery:**
- Blocky402 bazaar (`declareDiscoveryExtension`);
- `/.well-known/ucp`;
- `/.well-known/agent.json` and `/.well-known/agent-card.json` (A2A);
- `/llms.txt`;
- ENSIP-26 endpoints.

## ENS (Sepolia ENSv2)
**Records on every agent subname:**

| Record | Standard |
|---|---|
| `agent-context`, `agent-endpoint[mcp\|a2a\|web]` | ENSIP-26 |
| `agent-registration[<ERC-7930 of the ERC-8004 registry on Hedera testnet>][<agentId>] = "1"` | ENSIP-25 |
| `accounts[...]` with an EIP-712 consent per account | ENSIP-28 |
| `payment-preference`: USDC on Hedera first, then HBAR, then USDC on Base Sepolia | ENSIP-31 |
| `addr(60)` (EVM) and `addr(3030)` (Hedera) | address records |

**Custom PQ records:**

| Record | Content |
|---|---|
| `pq.alg` | `ml-dsa-65+slh-dsa-sha2-128s` |
| `pq.key` | sha256 of the public keys, plus a URL |
| `pq.next` | sha256 commitment to the next key set; only the owner sets it |
| `pq.status` | `ok` \| `rotating` \| `evacuating` \| `succeeded` \| `compromised` |
| `threat.level` | `0`–`3` |

**Who may edit which record (Enhanced Access Control, EAC):**
- `watch` may set only `threat.level`.
- `guard` may set only `pq.status` and `pq.key`. A revealed key is valid only if it hashes to the previous `pq.next`.
- Only the owner sets `addr`, `payment-preference` and `pq.next`.
- A forbidden edit reverts with `EACUnauthorizedAccountRoles`; that revert is a proof.
- Each agent has its own resolver, because resolver roles cannot be scoped per name.

**Fleet.**
- A UserRegistry under the parent. The orchestrator holds `ROLE_REGISTRAR` and `ROLE_UNREGISTER`.
- It spawns names, spawns a `watch-<customer>` subname when an outside agent buys the Watchlist, prunes it on expiry, and regrows a name from `pq.next` after a drill compromise.

**Key ENSv2 Sepolia addresses:**
- ETHRegistrar `0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3`.
- UniversalResolver proxy `0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe`.
- MockUSDC (registration fee) `0x240b0316df57887dbbe58b586508b19e633a14aa`.
- The others are listed in `research/sponsors/ens.md`.

## Bloxchain (Base Sepolia 84532)
**Packages:** `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0.

**Fleet:**
- `Bunker Vault`: a small operating float for routine provider payments. Loss is bounded by the float; the reserve is the Hedera vault.
- `Client Vault`: a labelled demo client.
- Both are BasicAccount clones from BasicFactory, using the official addresses resolved in code (`resolveOfficialNetwork` → `getOfficialBasicMint`).

**Roles:**

| Role | Holder |
|---|---|
| OWNER | The owner's wallet `0x2D1633390D55b96Ae51Dc49b419163Ff7b969e41`. It must be `msg.sender` at mint and is used by setup scripts only, which read the key from a file path and never print it |
| BROADCASTER | A relayer key on the server |
| RECOVERY | A paper key, generated on the phone and copied by hand; it has never been digital |
| Runtime `AGENT_REQUESTER` | The guard's and the cfo's Base keys; request only |
| Runtime `REVIEWER` | The Bunker Key phone's ECDSA key; meta-approve and meta-cancel [VERIFY the permission mapping] |

**Flows:**
- **Routine:** a whitelisted target and selector (`USDC.transfer` to providers) runs immediately: `SIGN_META_REQUEST_AND_APPROVE` → `requestAndApproveExecution`.
- **Sensitive:** withdrawals go `executeWithTimeLock` → `PENDING`. The phone then meta-approves (`COMPLETED`) or meta-cancels (`CANCELLED`). The timelock minimum is 1 day, so meta-approve is the only way to settle the same day.
- **Rejected:** these proofs are sent with `simulationMode: 'skip'` so the revert lands on-chain:
  - `TargetNotWhitelisted`: the attacker uses the stolen agent key to call a contract that is not whitelisted.
  - `NoPermission`: a wallet with no role tries an action.
- **Threat-adaptive:** at L3 the guard broadcasts a lockdown across the fleet. It removes the routine targets and revokes the requester grant.
  - **Constraint (checked 6 Dec):** a meta-tx is bound to the vault's `txCounter` and the signer's nonce, so a lockdown signed at setup goes stale after the next vault transaction.
  - **So:** the owner pre-signs the lockdown just before the drill (it stays valid while the vault is idle). The fallback is `scripts/bloxchain/lockdown.ts`, run by the owner.
  - **FEEDBACK** asks for a nonce-independent, tighten-only emergency action.
- **Known gap (FEEDBACK):** Bloxchain gates by target and selector, not by amount or recipient.
- **No ERC-1271 on BasicAccount (checked 6 Dec):** the vault cannot carry an ENSIP-28 signed consent, so ENS links it by a text record (`agent-context` and `vault.base`).

## Bunker Key (a phone PWA at `/key`, offline)
**What it holds:**
- one ECDSA secp256k1 key (Hedera co-signer and Bloxchain reviewer);
- one ML-DSA-65 key and one SLH-DSA-SHA2-128s key;
- the sealed-account keys;
- the list of exits it created.

**How it talks to the laptop:**
- **Laptop → phone:** one QR code carrying the request: `ScheduleSign` body bytes, a decoded summary and the request hash.
- **Phone → laptop:** an animated QR code (bc-ur fountain codes), about 11.3 KB: ECDSA signature (64 B), ML-DSA-65 signature (3,309 B), SLH-DSA-128s signature (7,856 B) and metadata.

**Local policy:** the phone signs a transfer only if its destination is an exit it created. It shows the amount and destination in plain words.

**No network:** the `/key` route sets the CSP `connect-src 'none'`, which blocks network APIs (fetch, XHR, WebSocket) even when the phone is online. That alone is not "offline by construction". Airplane mode, `default-src 'self'` and `form-action 'none'` complete it.

## Repo layout (code paths named in all docs)
```
apps/web            Next.js 16: UI, API routes (x402 seller, MCP), Bunker Key PWA at /key
apps/worker         always-on agent runtime on Railway: LangGraph graphs, mirror-node events (ARCH §25)
packages/core       types, zod schemas, PQ envelopes (sign/verify), threat model, grading, config
packages/hedera     client, key manager, HCS, schedules, mirror node, books, x402 seller/buyer, DeFi
packages/ens        viem ENSv2: records, EAC, UserRegistry, ERC-8004 + ERC-7930, ENSIP-28 consent
packages/bloxchain  @bloxchain/sdk wrappers: fleet mint, roles, guard, requests, review, lockdown
packages/agents     LangGraph graphs: runtime/, watch/, market/ (lane E), cfo/ (lane C), desk/, llm/ (lane A), guard; prompts; policies
crates/pqverify     Rust: an independent ML-DSA/SLH-DSA verifier CLI (+ optional WASM signer)
contracts/          stretch: Solidity PQGate on Base Sepolia (Foundry)
scripts/            setup/* (owner-run, reads key files by path), demo/*, ops/*
docs/05-sponsors/<x>/       README (overview + proof table), INTEGRATION (end to end), FEEDBACK
```

## Measured on 6 Dec
Setup: Node 22.23.2 (the project now needs 22.23.4 or newer for Agent Kit), Intel i5-13420H, `@noble/post-quantum` 0.7.1.

| Algorithm | Keygen | Sign | Verify | Signature | Public key |
|---|---|---|---|---|---|
| ML-DSA-65 | 1.44 ms | 6.35 ms | 1.34 ms | 3,309 B | 1,952 B |
| SLH-DSA-SHA2-128s | 171 ms | **1,291 ms** | 1.71 ms | 7,856 B | 32 B |
| SLH-DSA-SHA2-128f | 2.57 ms | 60.9 ms | 4.70 ms | 17,088 B | 32 B |
| SLH-DSA-SHAKE-128s | 1,042 ms | 7,927 ms | 7.34 ms | 7,856 B | 32 B |
| secp256k1 (for comparison) | — | 0.40 ms | — | 64 B | 33 B |

## Honest limits
- Hedera, Base and ENS keys are classical today. Our PQ signatures are evidence and approvals; they are enforced on-chain only where a verifier exists. Hedera's native PQ keys are planned for 2027.
- The **key-compromise drill** is a labelled simulation: the attacker bot is handed an old key.
- The threat level is a judgement, not a proof. The canary is the only proof, and it fires late.
