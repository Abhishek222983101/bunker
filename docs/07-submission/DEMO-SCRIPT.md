# Bunker demo script (one video, 3:45)

Plan of record for the submission video. Names, IDs and rules come from `docs/02-architecture/DESIGN-KERNEL.md`. Beat order follows ARCH §21, reordered by drama as the owner asked. Row IDs are in `docs/01-product/SPONSOR-MATRIX.md`.

**Total runtime: 3:45** (225 s). The rule is 3:30 to 3:50 (ETHGlobal and Bloxchain accept 2 to 4 min, Hedera up to 5).

## How the video is shot
- The owner records the laptop screen at 1080p with their own voice. No TTS, no music with text, no speed-up.
- The airplane-mode phone appears in two ways: the laptop webcam (the phone in the owner's hand), and scrcpy as a mirrored window. The phone never records.
- Anything that waits (settlement, QR loop, block time) is cut out in the edit, never sped up. The rules allow cutting waiting.
- Every number on screen is live or labelled. Drill screens carry a "DRILL" banner. Our own test purchases carry the label "ours".
- Mainnet is not used. Everything is testnet.

## Segment budget

| # | Segment | Start | End | Seconds |
|---|---|---|---|---|
| 1 | Problem hook | 0:00 | 0:20 | 20 |
| 2 | The rule and the cast | 0:20 | 0:30 | 10 |
| 3 | A paid Check over x402 | 0:30 | 1:00 | 30 |
| 4 | The books | 1:00 | 1:20 | 20 |
| 5 | The CFO decides | 1:20 | 1:48 | 28 |
| 6 | ENS: cold agent and an EAC revert | 1:48 | 2:12 | 24 |
| 7 | Bloxchain: allowed and rejected | 2:12 | 2:32 | 20 |
| 8 | The offline Bunker Key ceremony | 2:32 | 3:00 | 28 |
| 9 | The Q-Day drill across 3 chains | 3:00 | 3:30 | 30 |
| 10 | Verify it yourself | 3:30 | 3:45 | 15 |
| | **Total** | | | **225 = 3:45** |

## The script

`<PARENT>` is the ENS parent name picked in phase E1 (placeholder `bunkerdesk.eth`). `<LIVE_URL>` is the deployed app. Counts marked `<N>` are read live from the screen on the day. Do not say a number you cannot see.

| Time | Screen (what is shown) | Voice-over (the owner's words) | Proof on screen | Matrix rows |
|---|---|---|---|---|
| 0:00–0:08 | Slide 1, three lines only: "30 Nov: new lattice cryptanalysis papers", "2 Dec: NSA says accelerate PQC now", "3 Dec: NIST says accelerate aggressively". Owner's face is not needed | "This week the NSA and NIST told everyone to move to post-quantum crypto faster. New papers say lattices are less safe than we thought." | The three headlines, each with its source URL in small type | G8 |
| 0:08–0:15 | `/` economy map from the last 1,500 Blocky402 settlements (a labelled "mirror" tag). Nodes coloured by quantum-exposure grade. Zoom on one node | "This is the agent economy on Hedera. Every key on this map is public. Agents sign all day. They hold money. Nobody reads the research for them." | Source tag `mirror` on the map; a "verify" chip to the mirror node | G8 |
| 0:15–0:20 | Back to the Bunker landing page with the live threat badge | "I'm Bunker. A small company of agents. We move first, and we get paid to help other agents move." | Live level badge with source tag | G8 |
| 0:20–0:30 | Slide 2, four bullets at most: "Agents can pull the alarm.", "They can never pick the exit.", "Humans commit exits while calm.", "Two PQ signature families." Then the cast strip: watch, desk, cfo, guard, and the phone | "One rule. Agents can pull the alarm. They can never pick the exit. A human commits every exit while things are calm. Four agents and one phone." | None needed. This slide is the only text slide | G8 |
| 0:30–0:38 | Terminal beside the browser. The buyer agent calls `GET /api/x402/check?target=0.0.429274` on `<LIVE_URL>` and prints the `402` with `payTo` and price 10000 (USDC, 6 decimals). The on-screen label names the buyer: an outside team's agent if one has paid (name it, with its account ID), otherwise the test buyer, labelled "ours" | "An agent asks for a Check on the testnet USDC token. The server answers 402. Payment required. One cent." | Terminal output showing `402`; buyer label ("outside: `<account>`" or "ours") | MPA-Q1, MPA-Q5 |
| 0:38–0:46 | The paid call returns. `/check` report view: grade **F**, finding "single ED25519 supply key", actions in plain words. Panel shows "ML-DSA-65 3,309 B · SLH-DSA-128s 7,856 B" | "The agent pays in USDC over x402. It gets a report. Grade F. One classical key can mint this token. The report is signed twice, with two different kinds of math." | Report JSON with envelope; signature size panel | MPA-Q5, MPA-H4 |
| 0:46–0:54 | HashScan page of the settlement transaction (Blocky402 fee payer `0.0.7162784`), desk account credited in the token transfers | "Here is the settlement on HashScan. The desk account got paid for work." | HashScan settlement link (earning) | MPA-Q1, MPA-Q5 |
| 0:54–1:00 | HashScan: Bunker's outbound USDC to Rhizo (the inference seller) and the HCS `reports` message for this Check | "To write the plain-words summary, Bunker bought inference from Rhizo. Also over x402. Earning and spending, from its own account." | HashScan outbound tx (spending); HCS `reports` message | MPA-Q1, MPA-Q5, MPA-H2 |
| 1:00–1:08 | `/books`: the table split into "outside" and "ours" columns. Click one payer to open its funding trail | "These are the books. Built from the mirror node, not from our logs. Our own test buys are labelled ours. They do not count as profit." | `/books` with funding trail; HashScan link on each row | MPA-Q2, MPA-Q3, MPA-X2 |
| 1:08–1:14 | Same page: cost lines by category (inference, data, network). Profit line and outside revenue `<X>` USDC from `<N>` payers, read from the screen | "Outside revenue is `<X>` dollars from `<N>` payers. Costs are inference and fees. Profit is the difference." | Cost categories each with a HashScan link | MPA-Q2, MPA-H2 |
| 1:14–1:20 | Same page, bottom strip: runway in days, "top-ups after seed: 0". Then the HCS `books` topic on HashScan | "Runway is `<D>` days. Top-ups after the first seed: zero. The ledger is also posted to HCS, signed." | "Top-ups after seed: 0" row; HCS `books` topic | MPA-H3, MPA-X3 |
| 1:20–1:28 | `/threat` with the banner "DRILL INPUT" and the level moving to L2. The inputs list (advisories, papers, Polymarket odds) with timestamps | "Now the threat level rises. This input is a drill and it says so. The CFO reads the level, the Chainlink price, the odds and its own runway." | "drill: true" label; inputs with source URLs and times | SDA-X1, SDA-Q3 |
| 1:28–1:38 | `/decisions`: the CFO record. Action, three reasons, the policy result (allow, clip or veto) and the rule version. One blocked over-limit attempt below it. Then the decision message on HCS `decisions` | "The CFO fills a fixed form. Action, reasons, confidence. Rules can veto it. It never writes an address. Here it was clipped by the cap. And here is a move over the limit that the rules blocked." | HCS `decisions` message; the blocked attempt row | SDA-Q3, SDA-X2, SDA-X3 |
| 1:38–1:48 | HashScan: the SaucerSwap V2 swap tx and the Bonzo withdraw tx, each linked from the decision record | "Then it acts. A swap on SaucerSwap. A withdraw from Bonzo. Each transaction links back to the decision that caused it." | Two HashScan txs, linked from the record | SDA-Q1, SDA-Q3, SDA-X4 |
| 1:48–1:56 | Terminal: `scripts/demo/cold-agent.ts` started with only `check.<PARENT>`. It prints the endpoints it resolved (MCP, A2A, web), then "registry ✓" | "Now a cold agent. It knows one thing: a name. It resolves the name on ENS. Endpoints for MCP and A2A. A link to its ERC-8004 entry." | Terminal transcript; ENS app page for the name | ENS-Q1, ENS-H1, ENS-H6, ENS-H7 |
| 1:56–2:04 | Same terminal: "consents ✓" for each account, `pq.key` checked against history, `payment-preference` read, then the agent pays USDC on Hedera and verifies the report locally | "It checks each account's signed consent. It reads the payment preference: USDC on Hedera first. It pays, and it verifies the report itself. No hard-coded values." | Terminal: consents, payment preference, verified report | ENS-Q1, ENS-Q3, ENS-H8, ENS-H9 |
| 2:04–2:12 | Sepolia Etherscan: the failed transaction where the `watch` key tried to set `addr` on the guard's resolver, with `EACUnauthorizedAccountRoles`. Next to it, the allowed `threat.level` write by the same key | "The watch agent may write the threat level. Only that. When its key tries to change an address, the chain says no. That revert is the proof." | Etherscan reverted tx; allowed `threat.level` tx | ENS-H4, ENS-Q1 |
| 2:12–2:18 | `/fleet`: the two Base Sepolia vaults (Bunker Vault, Client Vault) and the five actors with their on-chain role reads | "On Base Sepolia, Bunker's float sits in a Bloxchain vault. Five actors. The agent can only request. A phone reviews." | Role reads; BaseScan account links | BLX-H2, BLX-H3, BLX-Q2 |
| 2:18–2:25 | BaseScan: the allowed payment, a whitelisted USDC transfer to a provider, inner record `COMPLETED`, with the `Transfer` event | "Allowed: the agent pays a whitelisted provider. It runs at once." | BaseScan tx with `Transfer` event | BLX-Q3b, BLX-H4 |
| 2:25–2:32 | BaseScan: two reverted txs sent with simulation off: `TargetNotWhitelisted` (non-whitelisted contract) and `NoPermission` (wallet with no role) | "Rejected: a call to a contract that is not whitelisted. And a wallet with no role. Both reverted on-chain. The rules live in the account." | Two BaseScan reverted txs | BLX-Q3b, BLX-H1 |
| 2:32–2:38 | Split screen. Left: `/ceremony` with one QR and a countdown. Right: the webcam, owner's hand holding the phone in airplane mode (status bar visible) scanning the QR. Phone number never in frame | "Now the Bunker Key. This phone is in airplane mode. It cannot send anything. It scans the request." | Phone airplane-mode icon in frame; `connect-src 'none'` is stated in the README | SDA-X2, SDA-H1 |
| 2:38–2:46 | scrcpy window of the phone: the request in plain words, "Move `<amount>` ℏ from vault to sealed-1 (exit 1, never used)". Owner holds Approve for 1.5 s. SLH-DSA progress bar | "It shows what it will sign, in plain words. The destination is an exit I made while calm. I hold Approve. It signs with three keys." | Phone screen: plain-words request | SDA-X2, SDA-H1 |
| 2:46–2:54 | The phone shows the animated QR. The webcam reads it on the laptop, a progress bar fills. Banner: "ECDSA 64 B · ML-DSA-65 3,309 B · SLH-DSA-128s 7,856 B". The laptop checks all three signatures. (The loop is cut to one pass in the edit; no speed-up) | "The answer comes back as an animated QR. About eleven kilobytes. That is the cost of post-quantum. The laptop verifies every signature." | Signature-size banner; "verified" state on `/ceremony` | SDA-X2, SDA-H1 |
| 2:54–3:00 | HashScan: schedule `EXIT-1` pending, 1 of 2 signatures present (the phone's), destination fixed to sealed-1 | "The exit is now committed on Hedera. It waits. It can only go to sealed-1. An agent can pull the alarm. It cannot change the destination." | HashScan schedule page | SDA-X2, SDA-H1 |
| 3:00–3:06 | `/drill` with a full-width banner: "DRILL: the attacker is handed the old ECDSA keys". Level jumps to L3 (label "drill: true") | "Now the drill. It is labelled. I hand the attacker bot the old keys. ECDSA has fallen. Level three." | DRILL banner; level L3 with `drill: true` | BLX-Q3b |
| 3:06–3:14 | Step list with proof chips: guard fires `EXIT-1` (HashScan: executed, vault to sealed-1), lockdown broadcast to both vaults (BaseScan), ENS `pq.status=evacuating`. The owner's own phone rings on the desk; its screen is covered so the number is not visible. The alert clip plays in the owner's voice | "The guard fires the exit I committed. It locks down both vaults. It flips the ENS status. And it calls me. That is my own phone, my own voice on the clip." | HashScan executed schedule; lockdown BaseScan tx; ENS status | BLX-H3, ENS-H4 |
| 3:14–3:22 | Attacker panel, five attempts, each with proof: Hedera `INVALID_SIGNATURE`; schedule to the attacker stays pending forever (HashScan); Base `NoPermission`; Base `TargetNotWhitelisted`; ENS `EACUnauthorizedAccountRoles` | "The attacker tries three chains. Hedera: invalid signature. Base: no permission, target not whitelisted. ENS: the role is missing. Rejected, with links." | Five rejected attempts, each with an explorer link | BLX-Q3b, BLX-H1, ENS-H4 |
| 3:22–3:30 | Side by side: attacker column all red; owner column green. The phone meta-cancels the attacker's pending withdrawal, then meta-approves the owner's. The guard identity is regrown from `pq.next` | "My path still passes. The phone cancels the attacker's withdrawal and approves mine. The guard is regrown from the key I committed before." | BaseScan `PENDING` to `CANCELLED` and `PENDING` to `COMPLETED`; ENS `pq.key` matches old `pq.next` | BLX-H4, ENS-H3 |
| 3:30–3:38 | `/proofs` on `<LIVE_URL>`, filtered by track. Click one row open to an explorer | "Don't trust me. Verify it yourself. Every claim here has a link on the proofs page." | `/proofs` page with working explorer links | ENS-Q4 |
| 3:38–3:45 | Terminal: the Rust verifier `pqverify` checks one signed report, exit 0. Then the end card: `<LIVE_URL>`, `<REPO_URL>`, "testnet only", "drills are labelled" | "A second verifier, written in Rust, checks the same signatures. All of it is testnet. All drills are labelled. Bunker moves first." | `pqverify` exit 0; end card with live URL and repo | ENS-Q4, G8 |

## (a) Coverage table

Every matrix row that needs the video or a demo moment, with where it appears. Durations are in the table above.

| Row | What the video must show | Timestamp |
|---|---|---|
| G3 | Length 2 to 4 min (this cut: 3:45) | whole video |
| G4 | Exported at no less than 720p (record at 1080p) | whole video |
| G5 | No speed-up; waiting is cut, not accelerated | whole video (see the cut notes at 2:46) |
| G6 | Owner's own voice; no TTS; no music with text | whole video |
| G7 | Laptop capture plus webcam; the phone never records | whole video; phone at 2:32–3:00 |
| G8 | Intro at most 20 s; slides at most 4 bullets | 0:00–0:30 |
| MPA-Q1 | Agent earns and spends from its own account | 0:30–1:00 |
| MPA-Q5 | Earning and spending on video | 0:30–1:00 |
| MPA-Q2 | Ledger with HashScan links | 1:00–1:14 |
| MPA-Q3 | Outside versus ours, with funding trail | 1:00–1:08 |
| MPA-X2 | Outside payers named | 1:00–1:08 |
| MPA-H2 | Pays for inference, data and compute | 0:54–1:14 |
| MPA-H3 | Top-ups after seed: 0 | 1:14–1:20 |
| MPA-X3 | Ledger on HCS | 1:14–1:20 |
| MPA-H4 | Service agent: sells research and data | 0:38–0:46 |
| SDA-Q1 | Decides and executes a DeFi action | 1:38–1:48 |
| SDA-Q3 | Decision, then the action | 1:20–1:48 |
| SDA-X1 | Reacts to live data | 1:20–1:28 |
| SDA-X2 | Guardrails and human approval | 1:28–1:38 (blocked attempt); 2:32–3:00 (phone approval) |
| SDA-X3 | HCS decision audit trail | 1:28–1:38 |
| SDA-X4 | Multiple agents coordinating | 1:38–1:48 (cfo, watch level, guard in the drill) |
| SDA-H1 | Treasury move approved by the phone via a Schedule | 2:32–3:00 |
| ENS-Q1 | Cold agent: name only to a paid, verified Check | 1:48–2:04 |
| ENS-Q3 | No hard-coded values | 1:56–2:04 |
| ENS-H1 | Find, verify and pay by name | 1:48–2:04 |
| ENS-H6 | MCP and A2A endpoints from ENS | 1:48–1:56 |
| ENS-H7 | Registry link ✓ | 1:48–1:56 |
| ENS-H8 | Accounts with signed consent | 1:56–2:04 |
| ENS-H9 | Payment preference followed | 1:56–2:04 |
| ENS-H4 | EAC: one allowed write, one revert | 2:04–2:12; 3:14–3:22 |
| ENS-H3 | Regrow from `pq.next` | 3:22–3:30 |
| ENS-Q4 | Live URL shown (the live demo itself is the proof; video alone does not qualify) | 3:30–3:45 |
| BLX-Q2 | Governed account on an official network | 2:12–2:18 |
| BLX-Q3b | Allowed and rejected action, on-chain | 2:18–2:32; 3:14–3:22 |
| BLX-H1 | Rules in the account; stolen key still reverts | 2:25–2:32; 3:14–3:22 |
| BLX-H2 | Multi-actor roles | 2:12–2:18 |
| BLX-H3 | Fleet locked down together | 2:12–2:18; 3:06–3:14 |
| BLX-H4 | Review-before-settle | 2:18–2:25; 3:22–3:30 |

Rows that are not on video and are proven elsewhere: G1, G2, G9 to G15, MPA-Q4, SDA-Q2, BLX-Q1, BLX-Q3a, BLX-Q4 (form), and the ENS and Hedera X rows that are on-chain only. The matrix keeps those.

## (b) Pre-flight checklist (before recording)

Run the dry run at 19:00 and record from 19:30, per BUILD-PLAN §V. Do not start recording until every box is ticked.

- [ ] `pnpm sponsor:check --strict` exits 0 (every G and Q row has a working proof URL).
- [ ] `<LIVE_URL>` is deployed and `/api/health` returns `{ok:true}`.
- [ ] At least one Check has settled today. If an outside team's agent has paid, its row is in `/books` under "outside". If none has, the buy in the video is the test buyer and the screen label says "ours".
- [ ] `/books` shows "top-ups after seed: 0".
- [ ] A real decision record exists on HCS `decisions` with a linked swap and a Bonzo withdraw. Know the HashScan links.
- [ ] A drill input at L2 can be set from `/drill` and expires.
- [ ] The cold-agent script runs end to end from the name only (`scripts/demo/cold-agent.ts`).
- [ ] A reverted EAC tx exists on Sepolia Etherscan and an allowed `threat.level` tx exists next to it.
- [ ] BaseScan tabs ready: allowed `COMPLETED` tx, `TargetNotWhitelisted` tx, `NoPermission` tx.
- [ ] The Bunker Key phone: PWA installed while online, PIN set, paper words written, then airplane mode. Screen brightness up, auto-lock off. scrcpy mirror works.
- [ ] The ceremony was rehearsed on camera once (planned 16:30). The webcam reads the animated QR in the room's light.
- [ ] A fresh `EXIT-1` is not yet committed for the take, or a spare ceremony is ready, so the committing ceremony happens on camera.
- [ ] Lockdown pre-signed **just before the drill take** (`pnpm blox:presign-lockdown`). It goes stale after any vault transaction (it is bound to `txCounter`), so do not run any other vault transaction between pre-sign and the drill. The fallback is `scripts/bloxchain/lockdown.ts`, run by the owner.
- [ ] Twilio: the alert clip is the owner's own voice recording. Calls are capped (10 total, 3 per hour), so plan the number of takes. The call goes to the owner's own phone only, with `drill.call=true` set. Cover the phone's screen.
- [ ] `pqverify` builds and exits 0 on one real report.
- [ ] Browser: a clean profile, only the pre-opened tabs (see (c)), notifications off, bookmarks bar hidden.
- [ ] The slides (two) exist, each with at most 4 bullets.
- [ ] Microphone tested, quiet room, no echo.

## (c) Recording checklist

- [ ] Laptop screen capture at 1080p. Export at 720p or higher (plan: 1080p).
- [ ] Own voice. No text to speech. No AI voiceover. No music over text.
- [ ] Not filmed on a phone. The phone appears only as a subject (webcam or scrcpy).
- [ ] Final length 3:30 to 3:50 (this plan: 3:45). Check the exported file, not the timeline.
- [ ] No speed-up anywhere. Cut waiting instead.
- [ ] No secrets or `.env` on screen. No key files, no `KEY_ENCRYPTION_KEY`, no operator token.
- [ ] The owner's phone number is never visible: not in the call screen, not in Twilio, not in a terminal, not in logs. Cover or crop the call screen.
- [ ] Shell history hidden: a fresh shell, `HISTFILE=/dev/null`, a clear prompt, and the commands pre-typed in a script or pasted from a note not visible on screen.
- [ ] Drill labels visible in every drill frame: the "DRILL" banner and `drill: true`.
- [ ] Our own test purchases are labelled "ours" on screen.
- [ ] Tabs pre-opened in this order: `<LIVE_URL>` home, `/check`, HashScan settlement, `/books`, `/threat`, `/decisions`, HashScan swap and Bonzo txs, ENS app name page, Sepolia Etherscan revert, `/fleet`, BaseScan (allowed, two rejected), `/ceremony`, `/drill`, HashScan schedule, `/proofs`.
- [ ] No mainnet anywhere on screen.
- [ ] Say "testnet" at least once out loud.
- [ ] Save the raw recording and the exported file. Note the timestamp of each segment for SUBMISSION.md.

## (d) Cut list (drop in this order if the cut runs long)

Each item saves the seconds shown. Never cut a Q row's moment: MPA-Q5, SDA-Q3 and BLX-Q3b stay.

1. Slide 2 cast strip (keep the rule line): saves about 4 s.
2. 0:08–0:15 economy map: shorten to one pass: saves about 4 s.
3. 1:08–1:14 cost-lines beat: merge into the books line: saves about 6 s.
4. 1:14–1:20 HCS `books` topic: drop the HashScan topic view, keep "top-ups after seed: 0": saves about 3 s.
5. 2:12–2:18 `/fleet` roles: show only the two vault addresses: saves about 3 s.
6. 3:38–3:45 `pqverify` beat: drop, end on `/proofs`: saves about 7 s.
7. The alert call at 3:06–3:14: keep only the ring and one second of the clip (cut order item 2 in BUILD-PLAN §6): saves about 3 s.
8. 1:48–1:56 and 1:56–2:04: compress the cold-agent walk into one 12 s take: saves about 4 s.

The ceremony and the drill are the WOW moments. Cut them last.

## (e) Fallbacks for live steps

A fallback is always a real earlier run of the same step, shown with its real links and a small on-screen tag "recorded earlier run, `<date and time>`". Never a staged or mocked run.

| Live step | How it can fail | Fallback |
|---|---|---|
| Paid Check at 0:30–1:00 | Facilitator slow or down; USDC association missing | Show the earlier real settlement: the report JSON and its HashScan link from `docs/06-proofs/PROOFS.md`. Say "this ran earlier today" |
| Outside buyer | No outside team has paid yet | Use the test buyer and label it "ours". Say it out loud. Do not call this outside revenue |
| Books page | Mirror node lag | Show the last synced page and its "synced at" time |
| CFO decision at 1:20–1:48 | LLM or DEX quote fails | Open the earlier real decision record with its linked swap and withdraw. Tag it with the date |
| Drill input at L2 | Tick not running | Set the level from `/drill` (operator route). The input is already labelled drill |
| Cold agent at 1:48–2:12 | Resolver slow or a record missing | Run the saved transcript of the last good run from `scripts/demo/cold-agent.ts`, with the real settlement link |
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
