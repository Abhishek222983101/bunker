# Bunker demo script (one video, 3:50)

Plan of record for the submission video. Names, IDs and rules come from `docs/02-architecture/DESIGN-KERNEL.md`. Beat order follows ARCH §21, reordered as a story: one live autonomous loop first, the drill last. Row IDs are in `docs/01-product/SPONSOR-MATRIX.md`.

**Total runtime: 3:50** (230 s). The rule is 3:30 to 3:50 (ETHGlobal and Bloxchain accept 2 to 4 min, Hedera up to 5), so the hard ceiling of 4:00 keeps 10 s of room.

## How the video is shot
- The owner records the laptop screen at 1080p with their own voice. No TTS, no music with text, no speed-up.
- The airplane-mode phone appears in two ways: the laptop webcam (the phone in the owner's hand), and scrcpy as a mirrored window. The phone never records.
- Anything that waits (settlement, QR loop, block time) is cut out in the edit, never sped up. The rules allow cutting waiting.
- Every number on screen is live or labelled. Drill screens carry a "DRILL" banner. Our own test purchases carry the label "ours".
- Mainnet is not used. Everything is testnet.

## Segment budget

The video opens on one live autonomous loop and ends with the drill. The drill and the honest-limits beat get the last 60 s.

| # | Segment | Start | End | Seconds |
|---|---|---|---|---|
| 1 | One live loop: the pain, then a payment lands and the agents wake | 0:00 | 0:25 | 25 |
| 2 | The rule | 0:25 | 0:33 | 8 |
| 3 | The paid Check, signed twice | 0:33 | 0:56 | 23 |
| 4 | The books and a Watchlist alert | 0:56 | 1:14 | 18 |
| 5 | The CFO decides (and one decision scored) | 1:14 | 1:44 | 30 |
| 6 | ENS: cold agent and an EAC revert | 1:44 | 2:02 | 18 |
| 7 | Bloxchain: allowed and rejected | 2:02 | 2:18 | 16 |
| 8 | The offline Bunker Key ceremony | 2:18 | 2:46 | 28 |
| 9 | The key-compromise drill across 3 chains, and the honest limits | 2:46 | 3:42 | 56 |
| 10 | Verify it yourself | 3:42 | 3:50 | 8 |
| | **Total** | | | **230 = 3:50** |

## The script

`<PARENT>` is the ENS parent name picked in phase E1 (placeholder `bunkerdesk.eth`). `<LIVE_URL>` is the deployed app. Counts marked `<N>` are read live from the screen on the day. Do not say a number you cannot see. The spec-reading voice-over of the first draft (three headline slides, the economy map) is cut: the PQ sources live in the README, with `[VERIFY]` tags to open before filming.

| Time | Screen (what is shown) | Voice-over (the owner's words) | Proof on screen | Matrix rows |
|---|---|---|---|---|
| 0:00–0:08 | `/agents`: the four agent graphs (observe → reason → policy_gate → act → record), idle, with the label "worker live, last poll `<N>` s ago" | "Before an agent pays or swaps, who can mint, freeze or wipe this token, or move this account's money? Today nobody checks. Bunker does, and it is always on." | Worker heartbeat label; source tag on the page | G8 |
| 0:08–0:25 | Terminal beside `/agents`. The buyer agent calls `GET /api/x402/check?target=0.0.429274` on `<LIVE_URL>` and prints the `402` with `payTo` and price 10000 (USDC, 6 decimals), then pays. The label names the buyer: an outside team's agent if one has paid (with its account ID), otherwise the test buyer, labelled "ours". The payment lands on the mirror node. Within seconds the `desk` graph nodes light up on `/agents`, then `watch` and `cfo` wake on the same event | "An agent asks for a Check on testnet USDC. The server says 402, one cent. It pays. Nobody scheduled anything: the payment landed, the worker saw it on the mirror node, and the desk, watch and CFO graphs woke within seconds." | Terminal `402`; buyer label; the graph nodes lighting up with timestamps | MPA-Q1, MPA-Q5, SDA-X4 |
| 0:25–0:33 | Slide, four bullets at most: "Agents can pull the alarm.", "They can never pick the exit.", "Humans commit exits while calm.", "The vault needs the phone." Then the cast strip: watch, desk, cfo, guard, and the phone | "One rule. Agents can pull the alarm. They can never pick the exit. A human commits every exit while things are calm. Four agents and one phone." | None needed. This is the only text slide | G8 |
| 0:33–0:41 | `/check` report view: grade **F**, finding "single ED25519 supply key", actions in plain words. Panel shows "ML-DSA-65 3,309 B · SLH-DSA-128s 7,856 B" | "Grade F. One classical key can mint this token. The report is signed twice, with two kinds of math. Those signatures are evidence of what we said and when, not on-chain enforcement." | Report JSON with envelope; signature size panel | MPA-Q5, MPA-H4 |
| 0:41–0:48 | HashScan page of the settlement transaction (Blocky402 fee payer `0.0.7162784`), desk account credited in the token transfers | "Here is the settlement on HashScan. The desk account got paid for work." | HashScan settlement link (earning) | MPA-Q1, MPA-Q5 |
| 0:48–0:56 | HashScan: Bunker's outbound USDC to Rhizo (the inference seller) and the HCS `reports` message for this Check | "To write the plain-words summary, Bunker bought inference from Rhizo, also over x402. Earning and spending, from its own account." | HashScan outbound tx (spending); HCS `reports` message | MPA-Q1, MPA-Q5, MPA-H2 |
| 0:56–1:06 | `/books`: "outside" and "ours" columns; click one payer to open its funding trail. Cost lines by category. Outside revenue `<X>` USDC from `<N>` payers, read from the screen | "These are the books, built from the mirror node, not our logs. Our own test buys are labelled ours and do not count as profit. Outside revenue is `<X>` dollars from `<N>` payers." | `/books` with funding trail; HashScan link on each row | MPA-Q2, MPA-Q3, MPA-X2, MPA-H2 |
| 1:06–1:14 | The Watchlist: an account from the exposure leaderboard (graded F) has a 24 h Watchlist ($0.05). An alert message on HCS, with its sequence number. Bottom strip: "top-ups after seed: 0", runway `<D>` days | "A team graded F bought a Watchlist. When its key changes, the alert goes over HCS. Top-ups after the first seed: zero." | HCS alert message; "Top-ups after seed: 0" row | MPA-H3, MPA-X3 |
| 1:14–1:20 | `/threat` with the banner "DRILL INPUT" and the level moving to L2. The inputs list (advisories, papers, Polymarket odds) with timestamps. The `cfo` graph wakes on the HCS level message | "The threat level rises. This input is a drill and it says so. The CFO wakes on the event and reads the level, the pool quote, the odds and its own runway." | "drill: true" label; inputs with source URLs and times | SDA-X1, SDA-Q3 |
| 1:20–1:30 | `/decisions`: the CFO record. Action, reasons, the **rejected alternatives with an expected value**, the policy result (slippage against the pool's own quote) and the rule version. One blocked over-limit attempt. One case where the LLM's choice differed from the naive rule | "The CFO fills a fixed form: the action, what it rejected and why, the expected value. Rules can veto it. It never writes an address. Here the model chose differently from the naive rule, and here a move over the limit was blocked." | HCS `decisions` message; the blocked attempt row | SDA-Q3, SDA-X2, SDA-X3 |
| 1:30–1:38 | The same page, one past decision scored after the fact: expected `<E>`, actual `<A>`, from a real earlier run | "And one earlier decision, scored after the fact. Expected this, got that." | The scored decision with its HCS link | SDA-X3, SDA-Q3 |
| 1:38–1:44 | HashScan: the SaucerSwap V2 swap tx and the Bonzo withdraw tx, each linked from the decision record | "Then it acts. A swap on SaucerSwap, a withdraw from Bonzo, each linked back to its decision." | Two HashScan txs, linked from the record | SDA-Q1, SDA-Q3, SDA-X4 |
| 1:44–1:56 | Terminal: `scripts/demo/cold-agent.ts` started with only `check.<PARENT>`. It prints the endpoints (MCP, A2A, web), "registry ✓", "consents ✓", `pq.key` checked against history, the payment preference, then pays USDC on Hedera and verifies the report locally | "A cold agent knows one thing: a name. It resolves the endpoints on ENS, checks the signed consents and the key history, follows the payment preference, pays, and verifies the report itself." | Terminal transcript; ENS app page for the name | ENS-Q1, ENS-Q3, ENS-H1, ENS-H6, ENS-H7, ENS-H8, ENS-H9 |
| 1:56–2:02 | Sepolia Etherscan: the failed transaction where the `watch` key tried to set `addr`, with `EACUnauthorizedAccountRoles`. Next to it, the allowed `threat.level` write by the same key | "The watch agent may write the threat level. Only that. When its key tries to change an address, the chain says no." | Etherscan reverted tx; allowed `threat.level` tx | ENS-H4, ENS-Q1 |
| 2:02–2:06 | `/fleet`: the two Base Sepolia vaults and the five actors with their on-chain role reads | "On Base Sepolia, Bunker's float sits in a Bloxchain vault. Five actors. The agent can only request. A phone reviews." | Role reads; BaseScan account links | BLX-H2, BLX-H3, BLX-Q2 |
| 2:06–2:10 | BaseScan: the allowed payment, a whitelisted USDC transfer, inner record `COMPLETED`, with the `Transfer` event | "Allowed: a whitelisted provider is paid at once." | BaseScan tx with `Transfer` event | BLX-Q3b, BLX-H4 |
| 2:10–2:18 | BaseScan: two reverted txs sent with simulation off. First, the agent tries to approve its own pending withdrawal: `NoPermission`. Second, a non-whitelisted contract: `TargetNotWhitelisted` | "Rejected: the agent that asked for a withdrawal tries to approve it itself. No permission. Separation of duties, enforced on-chain. And a call to a contract that is not whitelisted. This vault holds a small float, because the whitelist gates the contract, not the recipient." | Two BaseScan reverted txs | BLX-Q3b, BLX-H1 |
| 2:18–2:24 | Split screen. Left: `/ceremony` with one QR and a countdown. Right: the webcam, the owner's hand holding the phone in airplane mode (status bar visible) scanning the QR. Phone number never in frame | "Now the Bunker Key. This phone is in airplane mode and its page blocks network APIs. It scans the request." | Phone airplane-mode icon in frame; the CSP stated in the README | SDA-X2, SDA-H1 |
| 2:24–2:32 | scrcpy window of the phone: the request in plain words, "Move `<amount>` ℏ from vault to sealed-1 (exit 1, never used)". The owner holds Approve for 1.5 s. SLH-DSA progress bar | "It shows what it will sign, in plain words. The destination is an exit I made while calm. I hold Approve." | Phone screen: plain-words request | SDA-X2, SDA-H1 |
| 2:32–2:40 | The phone shows the animated QR. The webcam reads it on the laptop, a progress bar fills. Banner: "ECDSA 64 B · ML-DSA-65 3,309 B · SLH-DSA-128s 7,856 B". The laptop checks all three signatures. (The loop is cut to one pass in the edit; no speed-up) | "The answer is an animated QR, about eleven kilobytes. That is the cost of post-quantum signatures. The chain enforces the ECDSA one; the other two are evidence." | Signature-size banner; "verified" state on `/ceremony` | SDA-X2, SDA-H1 |
| 2:40–2:46 | HashScan: schedule `EXIT-1` pending, 1 of 2 signatures present (the phone's), destination fixed to sealed-1 | "The exit is committed on Hedera. It waits, and it can only go to sealed-1." | HashScan schedule page | SDA-X2, SDA-H1 |
| 2:46–2:52 | `/drill` with a full-width banner: "KEY-COMPROMISE DRILL (simulation): the attacker is handed an old key". Level jumps to L3 (label "drill: true") | "Now the key-compromise drill. It is a labelled simulation: I hand the attacker bot an old key. Level three." | DRILL banner; level L3 with `drill: true` | BLX-Q3b |
| 2:52–3:04 | Step list with proof chips: guard fires `EXIT-1` (HashScan: executed, vault to sealed-1), lockdown broadcast to both vaults (BaseScan), ENS `pq.status=evacuating`. The owner's phone rings on the desk; its screen is covered. The alert clip plays in the owner's voice | "The guard fires the exit I committed, locks down both vaults, flips the ENS status, and calls me. My own phone, my own voice on the clip." | HashScan executed schedule; lockdown BaseScan tx; ENS status | BLX-H3, ENS-H4 |
| 3:04–3:20 | Attacker panel, five attempts, each with proof: Hedera `INVALID_SIGNATURE`; a schedule to the attacker stays pending (HashScan); Base `NoPermission`; Base `TargetNotWhitelisted`; ENS `EACUnauthorizedAccountRoles` | "The attacker tries three chains. Hedera: invalid signature, and the schedule waits for a phone signature it will never get. Base: no permission, target not whitelisted. ENS: the role is missing. Rejected, with links." | Five rejected attempts, each with an explorer link | BLX-Q3b, BLX-H1, ENS-H4 |
| 3:20–3:30 | Side by side: attacker column all red; owner column green. The phone meta-cancels the attacker's pending withdrawal, then meta-approves the owner's. The guard identity is regrown from `pq.next` | "My path still passes. The phone cancels the attacker's withdrawal and approves mine. The guard is regrown from the key I committed before." | BaseScan `PENDING` to `CANCELLED` and `PENDING` to `COMPLETED`; ENS `pq.key` matches old `pq.next` | BLX-H4, ENS-H3 |
| 3:30–3:42 | One slide, the honest limits, four bullets: "The agents cannot pick destinations.", "Hedera: the vault needs the phone. Base: loss bounded by a small float.", "PQ signatures are evidence; on-chain enforcement is classical until Hedera ships PQ keys.", "Sealed accounts are the quantum-safe-at-rest part." | "What this proves, and what it does not. Agents cannot pick destinations. On Hedera the vault needs my phone. On Base the loss is bounded by a small float. The post-quantum signatures are evidence; the chain still enforces ECDSA until Hedera ships post-quantum keys. Only the sealed accounts are quantum-safe at rest." | The slide; no claims beyond it | G8 |
| 3:42–3:50 | `/proofs` on `<LIVE_URL>`, one row opened to an explorer. Then the end card: `<LIVE_URL>`, `<REPO_URL>`, "testnet only", "drills are labelled" | "Don't trust me. Every claim has a link on the proofs page. All of it is testnet, and all drills are labelled." | `/proofs` page with working explorer links; end card | ENS-Q4, G8 |

## (a) Coverage table

Every matrix row that needs the video or a demo moment, with where it appears. Durations are in the table above.

| Row | What the video must show | Timestamp |
|---|---|---|
| G3 | Length 2 to 4 min (this cut: 3:50) | whole video |
| G4 | Exported at no less than 720p (record at 1080p) | whole video |
| G5 | No speed-up; waiting is cut, not accelerated | whole video (see the cut notes at 2:32) |
| G6 | Owner's own voice; no TTS; no music with text | whole video |
| G7 | Laptop capture plus webcam; the phone never records | whole video; phone at 2:18–2:46 |
| G8 | Intro at most 20 s (the pain line, 0:00–0:08); slides at most 4 bullets | 0:00–0:08; slides at 0:25–0:33 and 3:30–3:42 |
| MPA-Q1 | Agent earns and spends from its own account | 0:08–0:25; 0:33–0:56 |
| MPA-Q5 | Earning and spending on video | 0:08–0:56 |
| MPA-Q2 | Ledger with HashScan links | 0:56–1:06 |
| MPA-Q3 | Outside versus ours, with funding trail | 0:56–1:06 |
| MPA-X2 | Outside payers named | 0:56–1:06 |
| MPA-H2 | Pays for inference, data and compute | 0:48–1:06 |
| MPA-H3 | Top-ups after seed: 0 | 1:06–1:14 |
| MPA-X3 | Ledger on HCS | 1:06–1:14 |
| MPA-H4 | Service agent: sells research and data | 0:33–0:41 |
| SDA-Q1 | Decides and executes a DeFi action | 1:38–1:44 |
| SDA-Q3 | Decision, then the action | 1:14–1:44 |
| SDA-X1 | Reacts to live data | 1:14–1:20 |
| SDA-X2 | Guardrails and human approval | 1:20–1:30 (blocked attempt); 2:18–2:46 (phone approval) |
| SDA-X3 | HCS decision audit trail (with a scored decision) | 1:20–1:38 |
| SDA-X4 | Multiple agents coordinating | 0:08–0:25 (desk, watch and cfo wake on one event); 1:38–1:44; guard in the drill |
| SDA-H1 | Treasury move approved by the phone via a Schedule | 2:18–2:46 |
| ENS-Q1 | Cold agent: name only to a paid, verified Check | 1:44–1:56 |
| ENS-Q3 | No hard-coded values | 1:44–1:56 |
| ENS-H1 | Find, verify and pay by name | 1:44–1:56 |
| ENS-H6 | MCP and A2A endpoints from ENS | 1:44–1:56 |
| ENS-H7 | Registry link ✓ | 1:44–1:56 |
| ENS-H8 | Accounts with signed consent | 1:44–1:56 |
| ENS-H9 | Payment preference followed | 1:44–1:56 |
| ENS-H4 | EAC: one allowed write, one revert | 1:56–2:02; 3:04–3:20 |
| ENS-H3 | Regrow from `pq.next` | 3:20–3:30 |
| ENS-Q4 | Live URL shown (the live demo itself is the proof; video alone does not qualify) | 3:42–3:50 |
| BLX-Q2 | Governed account on an official network | 2:02–2:06 |
| BLX-Q3b | Allowed and rejected action, on-chain | 2:06–2:18; 3:04–3:20 |
| BLX-H1 | Rules in the account; stolen key still reverts | 2:10–2:18; 3:04–3:20 |
| BLX-H2 | Multi-actor roles | 2:02–2:06 |
| BLX-H3 | Fleet locked down together | 2:02–2:06; 2:52–3:04 |
| BLX-H4 | Review-before-settle | 2:06–2:10; 3:20–3:30 |

Rows that are not on video and are proven elsewhere: G1, G2, G9 to G15, MPA-Q4, SDA-Q2, BLX-Q1, BLX-Q3a, BLX-Q4 (form), and the ENS and Hedera X rows that are on-chain only. The matrix keeps those.

## (b) Pre-flight checklist (before recording)

Run the dry run at 19:00 and record from 19:30, per BUILD-PLAN §V. Do not start recording until every box is ticked.

- [ ] `pnpm sponsor:check --strict` exits 0 (every G and Q row has a working proof URL).
- [ ] `<LIVE_URL>` is deployed and `/api/health` returns `{ok:true}`.
- [ ] The Railway worker is live: `/agents` shows a fresh poll time, and a test payment lights the desk, watch and cfo nodes within seconds.
- [ ] A scored past decision exists (expected versus actual), and one Watchlist alert is on HCS.
- [ ] Every `[VERIFY]` fact on a slide or in the voice-over (the NSA and NIST quotes, the lattice-paper date, the Polymarket market) was checked against its primary URL today.
- [ ] At least one Check has settled today. If an outside team's agent has paid, its row is in `/books` under "outside". If none has, the buy in the video is the test buyer and the screen label says "ours".
- [ ] `/books` shows "top-ups after seed: 0".
- [ ] A real decision record exists on HCS `decisions` with a linked swap and a Bonzo withdraw. Know the HashScan links.
- [ ] A drill input at L2 can be set from `/drill` and expires.
- [ ] The cold-agent script runs end to end from the name only (`scripts/demo/cold-agent.ts`).
- [ ] A reverted EAC tx exists on Sepolia Etherscan and an allowed `threat.level` tx exists next to it.
- [ ] BaseScan tabs ready: allowed `COMPLETED` tx, `TargetNotWhitelisted` tx, and the `NoPermission` tx from the agent approving its own pending withdrawal.
- [ ] The Bunker Key phone: PWA installed while online, PIN set, paper words written, then airplane mode. Screen brightness up, auto-lock off. scrcpy mirror works.
- [ ] The ceremony was rehearsed on camera once (planned 16:30). The webcam reads the animated QR in the room's light.
- [ ] A fresh `EXIT-1` is not yet committed for the take, or a spare ceremony is ready, so the committing ceremony happens on camera.
- [ ] Lockdown pre-signed **right before each take** (`pnpm blox:presign-lockdown`), not once for the day. It goes stale after any vault transaction (it is bound to `txCounter`), so do not run any other vault transaction between pre-sign and the take.
- [ ] The owner-script fallback (`scripts/bloxchain/lockdown.ts`) was filmed once, so a stale pre-signed batch does not end a take.
- [ ] Twilio: the alert clip is the owner's own voice recording. Calls are capped (10 total, 3 per hour), so plan the number of takes. The call goes to the owner's own phone only, with `drill.call=true` set. Cover the phone's screen.
- [ ] `pqverify` builds and exits 0 on one real report.
- [ ] Browser: a clean profile, only the pre-opened tabs (see (c)), notifications off, bookmarks bar hidden.
- [ ] The slides (two) exist, each with at most 4 bullets.
- [ ] Microphone tested, quiet room, no echo.

## (c) Recording checklist

- [ ] Laptop screen capture at 1080p. Export at 720p or higher (plan: 1080p).
- [ ] Own voice. No text to speech. No AI voiceover. No music over text.
- [ ] Not filmed on a phone. The phone appears only as a subject (webcam or scrcpy).
- [ ] Final length 3:30 to 3:50 (this plan: 3:50; never over 4:00). Check the exported file, not the timeline.
- [ ] No speed-up anywhere. Cut waiting instead.
- [ ] No secrets or `.env` on screen. No key files, no `KEY_ENCRYPTION_KEY`, no operator token.
- [ ] The owner's phone number is never visible: not in the call screen, not in Twilio, not in a terminal, not in logs. Cover or crop the call screen.
- [ ] Shell history hidden: a fresh shell, `HISTFILE=/dev/null`, a clear prompt, and the commands pre-typed in a script or pasted from a note not visible on screen.
- [ ] Drill labels visible in every drill frame: the "DRILL" banner and `drill: true`.
- [ ] Our own test purchases are labelled "ours" on screen.
- [ ] Tabs pre-opened in this order: `<LIVE_URL>` home, `/agents`, `/check`, HashScan settlement, `/books`, the Watchlist alert on HCS, `/threat`, `/decisions`, HashScan swap and Bonzo txs, ENS app name page, Sepolia Etherscan revert, `/fleet`, BaseScan (allowed, two rejected), `/ceremony`, `/drill`, HashScan schedule, `/proofs`.
- [ ] No mainnet anywhere on screen.
- [ ] Say "testnet" at least once out loud.
- [ ] Save the raw recording and the exported file. Note the timestamp of each segment for SUBMISSION.md.

## (d) Cut list (drop in this order if the cut runs long)

Each item saves the seconds shown. Never cut a Q row's moment: MPA-Q5, SDA-Q3 and BLX-Q3b stay.

1. 0:25–0:33 cast strip (keep the rule line): saves about 3 s.
2. 1:30–1:38 scored past decision: fold it into one sentence on the decision page: saves about 5 s.
3. 2:02–2:06 `/fleet` roles: show only the two vault addresses: saves about 2 s.
4. 1:06–1:14 Watchlist beat: keep only the HCS alert row: saves about 4 s.
5. 3:42–3:50: drop the `pqverify` run if it is in the cut; end on `/proofs`: saves about 3 s.
6. The alert call at 2:52–3:04: keep only the ring and one second of the clip: saves about 3 s.
7. 1:44–1:56 cold-agent walk: show only the name, the pay and the verify lines: saves about 4 s.

Never cut the 0:08–0:25 live loop, the ceremony, the drill or the honest-limits slide.

The live loop, the ceremony and the drill are the WOW moments. Cut them last.

## (e) Fallbacks for live steps

A fallback is always a real earlier run of the same step, shown with its real links and a small on-screen tag "recorded earlier run, `<date and time>`". Never a staged or mocked run.

| Live step | How it can fail | Fallback |
|---|---|---|
| Paid Check at 0:08–0:56 | Facilitator slow or down; USDC association missing | Show the earlier real settlement: the report JSON and its HashScan link from `docs/06-proofs/PROOFS.md`. Say "this ran earlier today" |
| Outside buyer | No outside team has paid yet | Use the test buyer and label it "ours". Say it out loud. Do not call this outside revenue |
| Books page | Mirror node lag | Show the last synced page and its "synced at" time |
| CFO decision at 1:14–1:44 | LLM or DEX quote fails | Open the earlier real decision record with its linked swap and withdraw. Tag it with the date |
| Live loop at 0:08–0:25 | Worker down or slow to wake | Call `/api/agent/tick` (the manual fallback) and say so. Or show the earlier real run on `/agents` with its timestamps, tagged with the date |
| Drill input at L2 | Worker not running | Set the level from `/drill` (operator route). The input is already labelled drill |
| Cold agent at 1:44–1:56 | Resolver slow or a record missing | Run the saved transcript of the last good run from `scripts/demo/cold-agent.ts`, with the real settlement link |
| EAC revert | Fresh revert not landing | Show the mined revert from P4.8 on Sepolia Etherscan |
| Bloxchain allowed or rejected | RPC error, mint or role drift | Show the earlier BaseScan txs recorded by P5.7 and P5.8 |
| Ceremony: webcam cannot read the animated QR | Light, glare, QR size | Use the scrcpy window as the QR source (`getDisplayMedia` path from the B0.4 spike). If that fails, show the recorded earlier ceremony and its HashScan schedule |
| Ceremony: request window expired (180 s) | Slow hand | Rebuild the request on `/ceremony` and scan again. Cut the dead time in the edit |
| Schedule view | Mirror lag | Show the earlier `EXIT-1` schedule page from P6.5 |
| Lockdown broadcast | Stale pre-signed batch | The owner runs `scripts/bloxchain/lockdown.ts` on camera, or show the earlier lockdown tx from P5.10 |
| Alert call | Twilio cap or network | Skip the ring and show the `calls` row. Or play the clip alone. State what happened |
| Attacker attempts | One attempt fails to land | Show its earlier real tx from the drill rehearsal; the other four stay live |
| Phone review (cancel then approve) | Reviewer mapping issue | Show the earlier PENDING to CANCELLED and PENDING to COMPLETED from P6.7. If V10 flagged the digest as unverifiable, say so in the voice-over |
| `pqverify` | Build or CI issue | Drop the beat (cut list item 6) |
