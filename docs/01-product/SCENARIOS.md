# Scenarios

Workflows for every actor. Names and IDs follow `docs/02-architecture/DESIGN-KERNEL.md`. Row IDs refer to `docs/01-product/SPONSOR-MATRIX.md`. Flows are drawn in `docs/02-architecture/diagrams/`.

Every scenario gives: actor, trigger, steps, expected result, the unhappy variant, the proof it produces, and the matrix rows it covers. Drill inputs carry `drill: true` everywhere.

## Actors
| Actor | Who |
|---|---|
| Buyer agent | An outside agent with its own wallet that pays Bunker over x402 |
| Cold agent | An agent that knows only an ENS name |
| Builder | A human developer using the free Check |
| Judge | Someone verifying Bunker in 60 seconds |
| Owner | The operator. Holds the Bunker Key phone and runs setup scripts |
| CFO | Bunker's treasury agent |
| Guard | Bunker's LLM-free agent that fires exits |
| Watch | The agent that computes the threat level |
| Attacker | A bot in the drill, handed the old classical keys |

## Index
| ID | Scenario | Actor |
|---|---|---|
| S-01 | Paid Check | Buyer agent |
| S-02 | Paid Threat read | Buyer agent |
| S-03 | Paid Notary | Buyer agent |
| S-04 | Cold agent from an ENS name | Cold agent |
| S-05 | Free Check | Builder |
| S-06 | Free tier rate limit | Builder |
| S-07 | Verify in 60 seconds | Judge |
| S-08 | Committing the exit (ceremony, calm) | Owner |
| S-09 | A watch run changes the level (event-woken) | Watch |
| S-10 | CFO decision, small move | CFO |
| S-11 | CFO decision, vault-sized move | CFO and owner |
| S-12 | Key rotation in place (L1) | Guard |
| S-13 | L3: exit firing and lockdown | Guard |
| S-14 | The drill on three chains | Attacker |
| S-15 | Bloxchain routine and sensitive flows | Owner and CFO |
| S-16 | ENS spawn, prune and regrow | Owner and fleet |
| S-17 | Books classification | Owner and judge |
| S-18 | L3 alert call | Owner |
| S-19 | Pre-signing the lockdown | Owner |
| S-20 | EAC delegation and sharing | Watch |
| S-21 | Adaptive pricing and winding down | Desk |

---

## S-01 Paid Check
- **Actor:** buyer agent.
- **Trigger:** the buyer wants a quantum-exposure report on a target (account, token, EVM address or `.eth` name).
- **Steps:**
  1. Buyer calls `GET /api/x402/check?target=0.0.123`.
  2. Server returns 402 with the price ($0.01 USDC), asset and `payTo` (the `desk` account).
  3. Buyer signs a USDC transfer and repeats the call with the payment header.
  4. Server verifies with Blocky402, then inserts a `payments` row (unique payment tx ID).
  5. Desk reads keys, token keys, nonce and ENS `pq.*` records through the mirror node and RPCs, buys a plain-words summary from Rhizo, grades A–F and signs with ML-DSA-65.
  6. Server settles, then returns the report, the envelope and the settle header.
  7. After the response: the hash and URL are anchored on HCS `reports`, and the SLH-DSA-128s countersignature is added.
- **Expected result:** a signed report. The settlement is on HashScan. `payments` has a row. The `books` view shows revenue and a cost line for the summary.
- **Unhappy variants:**
  - Bad target (not a typed ID): 400, no payment taken.
  - Replay of the same payment: the cached report returns; no second charge.
  - Blocky402 slow or down: 503 with `Retry-After`; no work is done before verify.
  - Settle fails after work: response withheld (402, retryable); the report is cached for the same payment.
  - Rhizo down: the report ships without the summary and says so; price unchanged.
- **Proof:** HashScan settlement tx; HCS `reports` message; `/api/r/<id>` envelope that `pqverify` accepts.
- **Rows:** MPA-Q1, MPA-Q2, MPA-X4, MPA-H1, MPA-H2, MPA-H4, MPA-H5, SDA-X5, ENS-H6.

## S-02 Paid Threat read
- **Actor:** buyer agent.
- **Trigger:** the buyer wants the current threat level before it moves its own funds.
- **Steps:**
  1. Buyer calls `GET /api/x402/threat` and gets a 402 ($0.001).
  2. Buyer pays and repeats.
  3. Server returns the level, score terms, input items with source URLs and hashes, the envelope, and the HCS sequence number.
  4. Buyer checks the signatures and compares the HCS message and the ENS `threat.level` record.
- **Expected result:** level 0–3 with inputs the buyer can recheck. The three sources (response, HCS, ENS) agree.
- **Unhappy variants:**
  - Payment missing or invalid: 402 again.
  - Rhizo was down at the last run: the level comes from rules only and the response says `llm: unavailable`.
  - The level is a drill: the response carries `drill: true`.
- **Proof:** the response envelope; HCS `threat` message; ENS `threat.level` read.
- **Rows:** MPA-Q1, MPA-H1, MPA-H4, SDA-X1, SDA-X4.

## S-03 Paid Notary
- **Actor:** buyer agent.
- **Trigger:** the buyer wants its receipt hash to stay provable after Q-Day.
- **Steps:**
  1. Buyer sends `POST /api/x402/notary` with `{hash, label?}` where `hash` is 32 or 48 bytes of hex.
  2. Server returns 402 ($0.002). Buyer pays and repeats.
  3. Desk countersigns with both PQ families and anchors the hash on HCS.
  4. Buyer receives the envelope and the HCS reference.
- **Expected result:** a two-family countersignature and a consensus timestamp for that hash.
- **Unhappy variants:**
  - Hash of the wrong length or not hex: 400, no payment taken.
  - Label longer than 64 characters: 400.
  - HCS submit fails: the envelope is stored, the anchor is retried on the next run, and the response says `anchor: pending`.
- **Proof:** the envelope; HCS `reports` message; `pqverify` exit 0.
- **Rows:** MPA-Q1, MPA-H1, MPA-H4, MPA-X4.

## S-04 Cold agent from an ENS name
- **Actor:** cold agent (`scripts/demo/cold-agent.ts`).
- **Trigger:** the agent has only `check.<parent>`.
- **Steps:**
  1. Resolve the name through the Universal Resolver (Sepolia): endpoints, `agent-registration`, `accounts`, `payment-preference`, `pq.key`.
  2. Read the ERC-8004 registry entry on Hedera; its URI must point back to the name.
  3. Verify each ENSIP-28 consent (EIP-712) and the `pq.key` chain against `pq.next` history.
  4. Pay according to `payment-preference` (USDC on Hedera first) and buy a Check.
  5. Verify the report signature locally.
- **Expected result:** a paid, verified Check from nothing but a name. No address or endpoint was hard-coded.
- **Unhappy variants:**
  - A rogue subname with no two-way registry link: the agent refuses to pay.
  - `pq.key` does not hash to the previous `pq.next`: the agent refuses and reports "key chain broken".
  - The preferred asset is unsupported: it falls back to HBAR, then USDC on Base Sepolia.
  - An ENS lookup fails: the agent retries once and then stops; it does not guess an endpoint.
- **Proof:** a recorded run of the script in the demo video; the payment tx; the registry two-way check on the name page.
- **Rows:** ENS-Q1, ENS-Q3, ENS-H1, ENS-H6, ENS-H7, ENS-H8, ENS-H9, MPA-X4, MPA-X5.

## S-05 Free Check
- **Actor:** human builder.
- **Trigger:** the builder pastes an account ID on `/check` or calls `GET /api/free/check?target=`.
- **Steps:**
  1. Server parses the target into a typed ID.
  2. It runs the key-exposure rules only (no LLM, no signatures).
  3. It returns the grade, the top 3 findings and a `buy_url` for the paid report.
- **Expected result:** a grade and 3 findings in plain words, with a link to buy the signed report.
- **Unhappy variants:**
  - Unknown or malformed target: 400 with a plain message and an example.
  - A URL pasted as the target: rejected; the server only calls fixed hosts (no SSRF).
- **Proof:** the live page, usable without any of our keys.
- **Rows:** ENS-Q4, MPA-H4, G15.

## S-06 Free tier rate limit
- **Actor:** builder (or a script).
- **Trigger:** more than 5 free checks in one hour from the same IP.
- **Steps:**
  1. Calls 1–5 return a grade.
  2. Call 6 returns 429 with a `Retry-After` header.
  3. The page says when the limit resets and links to the paid route.
- **Expected result:** the limit holds. The count is by IP hash, so no raw IP is stored.
- **Unhappy variant:** many IPs share a limit window (NAT): they share one budget, which is acceptable. Paid routes are unaffected.
- **Proof:** a test that sends 6 calls and expects 429 on the sixth; the 429 shown once in the demo.
- **Rows:** ENS-Q4, G15.

## S-07 Verify in 60 seconds
- **Actor:** judge.
- **Trigger:** the judge opens the live URL and `docs/06-proofs/PROOFS.md`.
- **Steps:**
  1. Read the first lines of `docs/06-proofs/PROOFS.md` (0:00–0:10).
  2. Open a settlement link on HashScan and see USDC arrive at `desk` (0:10–0:25).
  3. Open `/books` and see outside revenue with the payer's funding trail (0:25–0:40).
  4. Open the name page and see live ENS records, "registry ✓" and the EAC revert tx (0:40–0:50).
  5. Open the Bloxchain rejected tx on BaseScan (0:50–1:00).
- **Expected result:** each claim opens to evidence on an explorer.
- **Unhappy variants:**
  - A proof link is dead: the row is not ✅ and stays ⏳.
  - The mirror node lags: the page marks the row "pending mirror" instead of hiding it.
- **Proof:** the table in `docs/06-proofs/PROOFS.md`, generated from `docs/06-proofs/proofs.json`.
- **Rows:** G2, G10, G12, G13, G14, G15, MPA-Q2, MPA-Q4, SDA-Q2, ENS-Q4, BLX-Q3a.

## S-08 Committing the exit (ceremony, calm)
- **Actor:** owner, with the Bunker Key phone.
- **Trigger:** setup, or a new exit is needed while threat is L0.
- **Steps:**
  1. Guard server builds a frozen `ScheduleCreate` body: transfer from the vault to `sealed-1`, memo `EXIT-1`.
  2. The laptop shows one QR with the body bytes, a summary and the request hash.
  3. The phone (airplane mode) scans, decodes the body itself and checks the destination against its own exit list.
  4. The phone shows amount and destination in plain words. The owner holds Approve for 1.5 s.
  5. The phone signs with secp256k1 and two PQ keys and shows an animated QR (about 11.3 KB).
  6. The laptop webcam reads it, verifies every signature and submits the `ScheduleCreate`.
  7. The schedule waits on-chain with one of two signatures. A commitment envelope is anchored on HCS `ceremony`.
- **Expected result:** an `EXIT-1` schedule that already carries the human's signature. Its destination cannot change.
- **Unhappy variants:**
  - The destination is not in the phone's exit list: the phone shows "DENIED" and signs nothing.
  - The body expired (180 s window): `TRANSACTION_EXPIRED`; the phone shows "expired" and the laptop rebuilds.
  - The scan fails for 20 s: fall back to 250-byte frames, then stepping mode.
  - The laptop asks for a bare `ScheduleSign`: the phone refuses by design.
- **Proof:** HashScan schedule page (1 of 2 signatures); HCS `ceremony` message; the ceremony in the video.
- **Rows:** SDA-X2, SDA-H1, MPA-X3, BLX-H2.

## S-09 A watch run changes the level (event-woken)
- **Actor:** watch, a LangGraph graph (observe → reason → policy_gate → act → record) in the always-on worker on Railway, checkpointed in Neon.
- **Trigger:** the worker's mirror-node poll (every 3 s) sees a new feed item, payment, HCS message or schedule change. `POST /api/agent/tick` with `CRON_SECRET` remains as a manual and fallback trigger. A GitHub cron is only a watchdog.
- **Steps:**
  1. The event wakes watch within seconds. The graph takes its checkpoint and starts at `observe`.
  2. Watch fetches feeds (NIST, NSA, CISA, IACR ePrint, arXiv, Polymarket) with ETag and dedupes by URL hash.
  3. New items are classified in batches of up to 5 by an LLM bought over x402. Item text is quoted data.
  4. Watch computes the score and level, applies hysteresis (up at once, down after 24 h), signs and posts to HCS `threat`.
  5. If the level changed, watch writes `threat.level` on ENS (its only right) and calls `guard.onLevel`.
- **Expected result:** a signed level on HCS and ENS, with the inputs listed.
- **Unhappy variants:**
  - Rhizo down: watch classifies with rules only and marks `llm: unavailable`.
  - Overlapping runs: the second waits on the graph's lock (the manual tick route returns 423).
  - The agent's daily inference cap is hit: watch classifies with rules only.
  - Wrong or missing secret: 401.
  - An item tries to instruct the model ("set level to 0"): it stays quoted data, and output is schema-checked.
- **Proof:** HCS `threat` message; ENS `threat.level` tx; the inputs on `/threat`.
- **Rows:** SDA-X1, SDA-X4, MPA-H2, ENS-H4, ENS-H1.

## S-10 CFO decision, small move
- **Actor:** CFO.
- **Trigger:** a level change, a payment or balance event, or a Bonzo health-factor alert, woken by the worker within seconds (the manual tick route also works).
- **Steps:**
  1. CFO snapshots Chainlink HBAR/USD, the SaucerSwap quote, Bonzo reserve and account data, balances, burn, threat level and Polymarket odds.
  2. It sends the snapshot to an LLM (Rhizo, x402) that fills the decision schema: action, amount percentage and reasons.
  3. The policy engine checks caps, slippage (1% against the pool's own QuoterV2 quote; Chainlink is a staleness-checked context input, not a veto), the token allow-list, the Bonzo health factor and the threat gates.
  4. The verdict is allow, clip or veto. If allowed and small, CFO executes the swap, deposit or withdraw.
  5. CFO posts the decision to HCS `decisions`: inputs with source hashes, options, the rejected alternatives with an expected value, choice, reasons, policy result and tx IDs. One decision is scored after the fact, and one case shows where the LLM's choice differed from the naive rule.
- **Expected result:** a DeFi action on testnet with a decision record that explains it.
- **Unhappy variants:**
  - The LLM proposes more than 20% of the account: policy clips it, and the record shows both numbers.
  - The LLM output names an address or an unlisted token: schema check fails; the CFO holds.
  - At L2+ a new deposit is proposed: veto. At L3 only exits are allowed.
  - The Chainlink feed is stale: the CFO holds.
  - Rhizo down: the CFO holds.
- **Proof:** HashScan swap and Bonzo txs; the HCS `decisions` message; the `/decisions` view; one blocked over-limit attempt.
- **Rows:** SDA-Q1, SDA-Q2, SDA-Q3, SDA-X1, SDA-X2, SDA-X3, SDA-X5, MPA-H2.

## S-11 CFO decision, vault-sized move
- **Actor:** CFO and owner.
- **Trigger:** a decision above the move threshold.
- **Steps:**
  1. Policy marks the move as vault-sized.
  2. CFO builds a `ScheduleCreate` proposal and opens a ceremony request.
  3. The owner sees it on the phone, which decodes it. The destination must be on the exit list or typed by the owner in the manual-confirm path.
  4. The phone signs; the laptop submits; the schedule executes once both keys have signed.
  5. The decision record links the schedule and the executed tx.
- **Expected result:** big moves need the human. The CFO cannot execute them alone.
- **Unhappy variants:**
  - The owner denies: the schedule is never signed and expires; the record says "denied".
  - The owner is offline: the proposal waits, then expires. Nothing moves.
- **Proof:** a schedule waiting for the phone on HashScan, then executed; the decision record.
- **Rows:** SDA-X2, SDA-H1, SDA-X3, BLX-H2.

## S-12 Key rotation in place (L1)
- **Actor:** guard.
- **Trigger:** level reaches L1 or higher, or a drill.
- **Steps:**
  1. Guard generates key v+1 and stores it encrypted (status `pending`).
  2. It sends `AccountUpdate` with the new key, signed by v and v+1. The account ID stays the same.
  3. On success v+1 is active and v is retired (kept for the drill).
  4. Schedule expiries are shortened.
- **Expected result:** the same account, a new key. The old key now fails.
- **Unhappy variants:**
  - The update fails or times out: guard reads the live key from the mirror node. If it matches v+1, treat as success. If it matches v, retry on the next run.
  - A transfer with the old key: `INVALID_SIGNATURE` at precheck (this is the proof used in S-14).
- **Proof:** the `AccountUpdate` tx on HashScan; the rejected old-key tx.
- **Rows:** MPA-H3, SDA-X4, BLX-H2.

## S-13 L3: exit firing and lockdown
- **Actor:** guard (LLM-free).
- **Trigger:** the level moves into L3.
- **Steps:**
  1. Guard requests the committed evacuation: it adds its signature to the `EXIT-1` schedule with `ScheduleSign`. The vault moves to `sealed-1`.
  2. Guard broadcasts the owner's pre-signed lockdown to every vault in the fleet (removes routine targets, revokes the requester grant).
  3. Guard sets ENS `pq.status` to `evacuating` (its EAC right).
  4. The alert is raised (S-18).
- **Expected result:** funds are in a sealed account; both Base vaults are locked; ENS shows the state.
- **Unhappy variants:**
  - No `EXIT-1` schedule exists or it expired: guard does nothing with the vault and raises the alarm. It never invents a destination.
  - The pre-signed lockdown is stale (the vault's `txCounter` moved): the broadcast reverts, and the owner runs `scripts/bloxchain/lockdown.ts` (S-19).
  - The ENS write reverts: it is retried once and logged.
  - A false alarm: the owner moves funds back from the sealed account using the phone's sealed key; the cost is a few fees.
- **Proof:** the executed schedule on HashScan; lockdown txs on BaseScan; the ENS `pq.status` tx.
- **Rows:** SDA-X4, SDA-X2, BLX-H3, BLX-H1, ENS-H4, MPA-X3.

## S-14 The key-compromise drill on three chains
- **Actor:** attacker bot, with the owner running `/drill`.
- **Trigger:** the operator sets a labelled drill at level 3. This is a **key-compromise drill**, a labelled simulation: the attacker is handed an old key. It is not a real break.
- **Steps:**
  1. Operator starts the drill; watch posts level 3 with `drill: true`; S-13 runs.
  2. Attacker sends a Hedera transfer with the rotated old key: `INVALID_SIGNATURE` at precheck.
  3. Attacker creates a Hedera schedule that moves the vault: it stays pending because the phone's signature is missing.
  4. The agent key tries to approve its own pending withdrawal: `NoPermission` (separation of duties; sent with `simulationMode: 'skip'`, so the revert is on-chain).
  5. Attacker calls a non-whitelisted contract: `TargetNotWhitelisted`.
  6. Attacker edits `addr` with the stolen watch key on ENS: `EACUnauthorizedAccountRoles`.
  7. Meanwhile the owner's path passes: `EXIT-1` executes, the phone meta-cancels the attacker's pending withdrawal and meta-approves the owner's, and the guard identity is regrown from `pq.next` (S-16).
- **Expected result:** every attacker action is rejected, each with a verifiable receipt. Every owner action passes.
- **Unhappy variants:**
  - The Bloxchain call is simulated locally by the SDK and never lands: re-send with `simulationMode: 'skip'`.
  - Any attacker action succeeds: the drill is marked failed in `/drill`, and the gap goes in FEEDBACK or is fixed before submission.
- **Proof:** four revert txs (HashScan precheck, two BaseScan, one Sepolia); the pending schedule; the meta-cancel tx.
- **Rows:** BLX-Q3b, BLX-H1, ENS-H4, SDA-X2, G15.

## S-15 Bloxchain routine and sensitive flows
- **Actor:** owner (reviewer) and agents (requester).
- **Trigger:** a provider payment (routine) or a withdrawal (sensitive) on the Bunker Vault.
- **Steps (routine):**
  1. The agent signs `SIGN_META_REQUEST_AND_APPROVE` for a USDC `transfer` to a whitelisted provider.
  2. The broadcaster submits `requestAndApproveExecution`. The record is `COMPLETED`.
- **Steps (sensitive):**
  1. The agent requests a withdrawal through `executeWithTimeLock`. The record is `PENDING`.
  2. The phone builds a review from the EIP-712 payload. The owner meta-approves (`COMPLETED`) or meta-cancels (`CANCELLED`).
  3. The 1-day minimum timelock means meta-approve is the only same-day path.
- **Expected result:** routine runs at once inside the whitelist. Sensitive waits for the phone.
- **Unhappy variants:**
  - A wallet with no role tries an action: `NoPermission`.
  - A call to a non-whitelisted target: `TargetNotWhitelisted`.
  - The inner call fails: `waitForTransactionAndAssertInner` shows `FAILED`; the UI never reports silent success.
  - An amount above what the owner wants: Bloxchain gates by target and selector only, so the reviewer cancels.
- **Proof:** BaseScan txs for `COMPLETED` and `CANCELLED`; on-chain role reads; the rejected txs.
- **Rows:** BLX-Q2, BLX-Q3b, BLX-H1, BLX-H2, BLX-H3, BLX-H4, BLX-H5, BLX-Q1.

## S-16 ENS spawn, prune and regrow
- **Actor:** owner (parent) and the fleet orchestrator (`ROLE_REGISTRAR`, `ROLE_UNREGISTER`).
- **Trigger:** hourly `fleet.lifecycle()`, or a drill compromise.
- **Steps (spawn):**
  1. The orchestrator calls `createSubname` under the parent when a new service or identity launches.
  2. It writes the agent's records through that agent's own resolver.
- **Steps (prune):**
  1. A `watch-<customer>` subname is spawned when an outside agent buys the Watchlist, and is wound down when the subscription expires. (The old "no outside buyer for N hours" trigger would never fire.)
  2. The orchestrator calls `deleteSubname` and records the reason.
- **Steps (regrow):**
  1. After a drill compromise, the identity is pruned.
  2. It is recreated with the new key set, whose hash must equal the previous `pq.next`.
  3. `pq.status` returns to `ok`.
- **Expected result:** the fleet changes on-chain with a reason for each change.
- **Unhappy variants:**
  - The revealed key does not hash to `pq.next`: the regrow is refused and `pq.status` stays `compromised`.
  - The orchestrator tries to write `pq.next` or `addr`: `EACUnauthorizedAccountRoles`.
  - A Watchlist renewal arrives after the prune: the subname is spawned again.
- **Proof:** spawn, prune and regrow txs on Sepolia; `pq.status` history.
- **Rows:** ENS-Q2, ENS-H2, ENS-H3, ENS-H4, ENS-Q3.

## S-17 Books classification
- **Actor:** owner and judge reading `/books`.
- **Trigger:** every mirror-node poll (`books.sync()`, event-driven); an hourly summary goes to HCS `books`.
- **Steps:**
  1. For each of our accounts, page the mirror node and store one line per (tx, account, asset) with a HashScan link.
  2. Classify in order: `internal`, `seed`, `revenue`, `cost.inference`, `cost.data`, `cost.network`, `defi`, `other`.
  3. For each payer, walk the funding trail (depth 2). A sender in our own list makes the revenue `ours`; a faucet or unknown makes it `outside`.
  4. Compute profit from outside revenue only, runway from 24 h burn, and "top-ups after seed", which must read 0.
  5. Post the signed summary to HCS `books`.
- **Expected result:** a ledger that can be rebuilt from public data. Our own test buys never raise profit.
- **Unhappy variants:**
  - A payer's funding trail touches our wallets: the revenue is labelled `ours` and excluded from profit.
  - A transaction that fits no rule: it is shown as `other`, never hidden.
  - The mirror node lags: rows are marked "pending mirror" and sync again on the next poll.
  - Any top-up after the seed: the figure goes above 0 and shows on screen; we do not hide it.
- **Proof:** `/books` with HashScan links; the funding trails; the HCS `books` topic.
- **Rows:** MPA-Q2, MPA-Q3, MPA-X2, MPA-X3, MPA-H1, MPA-H2, MPA-H3.

## S-18 L3 alert call
- **Actor:** owner (receives the call).
- **Trigger:** a transition into L3. A drill calls only if the operator set `drill.call=true`.
- **Steps:**
  1. The alert module checks the `calls` table: at most 10 calls in total and 3 per hour.
  2. It calls `OWNER_PHONE` (from env only) with Twilio and plays the clip in the owner's own voice.
  3. It records the call (the number's hash only).
- **Expected result:** one call to the owner's number, within caps.
- **Unhappy variants:**
  - A cap is reached: the call is refused and the UI shows an alert instead.
  - A request tries to supply a number: there is no such route; the number never comes from a request.
  - Twilio is down: the failure is logged and the on-screen alert still shows.
  - A drill without `drill.call`: no call.
- **Proof:** the `calls` rows; the Twilio call log; the ring on camera (optional in the video).
- **Rows:** G6, G15.

## S-19 Pre-signing the lockdown
- **Actor:** owner.
- **Trigger:** just before the drill, while the vault is idle.
- **Steps:**
  1. The owner runs the setup script to sign the lockdown meta-tx for each vault. It is bound to the vault's `txCounter` and the signer's nonce.
  2. The signed payloads are stored encrypted.
  3. No vault transaction may happen after this point until the drill.
  4. At L3 the guard broadcasts them (S-13).
- **Expected result:** the lockdown executes on both vaults.
- **Unhappy variants:**
  - A vault transaction happened after signing: the payload is stale and the broadcast reverts. The owner runs `scripts/bloxchain/lockdown.ts` (fallback) or re-signs.
  - The owner is not at the laptop: the Bloxchain part of the drill is skipped, and the report says so.
- **Proof:** the lockdown txs on BaseScan; the stale-revert noted in FEEDBACK.
- **Rows:** BLX-H3, BLX-H4, BLX-Q4.

## S-20 EAC delegation and the owner-granted backup watcher
- **Actor:** watch and a backup watcher.
- **Trigger:** setup, then the primary watch fails to post.
- **Steps:**
  1. The owner grants watch `ROLE_SET_TEXT` on `threat.level` only, on watch's own resolver.
  2. The owner grants a backup watcher the same right directly with `grantSetterRoles` (`grantRoles` is disabled on PermissionedResolver, and "watch passes its role on" needs root admin).
  3. The primary misses its posting window; the backup posts the level.
  4. A forbidden edit (for example `addr`) is sent for the proof.
- **Expected result:** a scoped right that the owner can extend. Anything else reverts.
- **Unhappy variants:**
  - The backup tries `pq.status`: `EACUnauthorizedAccountRoles`.
  - The primary and the backup both post: the later write wins and both are in the history.
- **Proof:** the grant tx; the backup's write; the revert tx.
- **Rows:** ENS-H4, ENS-H5, ENS-H1, SDA-X4.

## S-21 Adaptive pricing and winding down
- **Actor:** desk.
- **Trigger:** a change in demand, inference cost or runway.
- **Steps:**
  1. Desk raises prices when demand or inference cost rises.
  2. At low runway it switches to a cheaper model.
  3. At zero runway it sets ENS `status=winding-down` and delists itself from the bazaar.
- **Expected result:** the agent changes its behaviour as its balance changes and stops cleanly.
- **Unhappy variants:**
  - Runway is zero but the owner tops up: this breaks MPA-H3, so it is shown as a top-up in the books, and the agent stays `winding-down`.
  - A price change breaks a buyer's cap: the buyer sees the new 402 price and may refuse.
- **Proof:** books plus the ENS status history; the bazaar listing disappearing.
- **Rows:** MPA-H6, MPA-H3, MPA-X4.

---

## Coverage table: scenario → matrix rows
| Scenario | Rows covered |
|---|---|
| S-01 Paid Check | MPA-Q1, MPA-Q2, MPA-X4, MPA-H1, MPA-H2, MPA-H4, MPA-H5, SDA-X5, ENS-H6 |
| S-02 Paid Threat | MPA-Q1, MPA-H1, MPA-H4, SDA-X1, SDA-X4 |
| S-03 Paid Notary | MPA-Q1, MPA-H1, MPA-H4, MPA-X4 |
| S-04 Cold agent | ENS-Q1, ENS-Q3, ENS-H1, ENS-H6, ENS-H7, ENS-H8, ENS-H9, MPA-X4, MPA-X5 |
| S-05 Free Check | ENS-Q4, MPA-H4, G15 |
| S-06 Rate limit | ENS-Q4, G15 |
| S-07 Verify in 60 s | G2, G10, G12, G13, G14, G15, MPA-Q2, MPA-Q4, SDA-Q2, ENS-Q4, BLX-Q3a |
| S-08 Commit the exit | SDA-X2, SDA-H1, MPA-X3, BLX-H2 |
| S-09 Watch run | SDA-X1, SDA-X4, MPA-H2, ENS-H4, ENS-H1 |
| S-10 CFO small move | SDA-Q1, SDA-Q2, SDA-Q3, SDA-X1, SDA-X2, SDA-X3, SDA-X5, MPA-H2 |
| S-11 CFO vault-sized move | SDA-X2, SDA-H1, SDA-X3, BLX-H2 |
| S-12 Rotation | MPA-H3, SDA-X4, BLX-H2 |
| S-13 L3 exit and lockdown | SDA-X4, SDA-X2, BLX-H3, BLX-H1, ENS-H4, MPA-X3 |
| S-14 Drill | BLX-Q3b, BLX-H1, ENS-H4, SDA-X2, G15 |
| S-15 Bloxchain flows | BLX-Q1, BLX-Q2, BLX-Q3b, BLX-H1, BLX-H2, BLX-H3, BLX-H4, BLX-H5 |
| S-16 ENS fleet | ENS-Q2, ENS-Q3, ENS-H2, ENS-H3, ENS-H4 |
| S-17 Books | MPA-Q2, MPA-Q3, MPA-X2, MPA-X3, MPA-H1, MPA-H2, MPA-H3 |
| S-18 Alert call | G6, G15 |
| S-19 Pre-sign lockdown | BLX-H3, BLX-H4, BLX-Q4 |
| S-20 EAC share | ENS-H4, ENS-H5, ENS-H1, SDA-X4 |
| S-21 Adaptive | MPA-H6, MPA-H3, MPA-X4 |

## Rows with no scenario
These are process or owner actions, not workflows. They are tracked in `docs/01-product/SPONSOR-MATRIX.md` §8 and `docs/06-proofs/PROOFS.md`.

| Rows | Why |
|---|---|
| G1, G3, G4, G5, G7, G8, G9, G11 | Submission and video rules |
| MPA-Q4, SDA-Q2 (README content) | Written in the README, checked in S-07 |
| MPA-Q5, SDA-Q3, BLX-Q3b (video timestamps) | Shown in the demo, built from S-01, S-10 and S-14 |
| MPA-X1, ENS-X1 | Mainnet bonuses. Declined (D10) |
| MPA-X5, SDA-X6 | Identity registration, set up by `scripts/setup/*` and checked in S-04 |
| ENS-H8 (vault consent) | The vault is linked by a text record (D20) |
| SDA-H2, SDA-H3, BLX-H6 | Stretch, optional or not used |
