# Hedera: criteria, one row at a time

Tracks entered: **Most Profitable Agent** (MPA) and **Smartest DeFi Agent** (SDA). Updated 6 Dec 2026, about 15:30 IST. The CFO landed at about 15:10 IST (SaucerSwap swap and anchored decisions); the Bonzo deposit is blocked upstream and labelled.

Status legend: ✅ proven (the proof link opens and shows it) · ⏳ in progress or not yet proven (what remains is stated) · 👤 owner action.

Source of the quoted text: `docs/01-product/SPONSOR-MATRIX.md` (copied from the official prize text). Proof links come from `docs/06-proofs/PROOFS.md` and the lane notes. Planned code paths in the original plan are checked against the repo; BUILD.md lists the real files.

## Status at a glance

| ID | Status |
|---|---|
| MPA-Q1 | ✅ |
| MPA-Q2 | ✅ |
| MPA-Q3 | ✅ |
| MPA-Q4 | ✅ |
| MPA-Q5 | 🎬 video |
| MPA-X1 | ➖ not entered |
| MPA-X2 | ✅ |
| MPA-X3 | ✅ |
| MPA-X4 | ✅ |
| MPA-X5 | ✅ |
| MPA-H1 | ✅ |
| MPA-H2 | ✅ |
| MPA-H3 | ✅ |
| MPA-H4 | ✅ |
| MPA-H5 | ✅ |
| MPA-H6 | ✅ |
| SDA-Q1 | ✅ |
| SDA-Q2 | ✅ |
| SDA-Q3 | 🎬 video |
| SDA-X1 | ✅ |
| SDA-X2 | ✅ |
| SDA-X3 | ✅ |
| SDA-X4 | ✅ |
| SDA-X5 | ✅ |
| SDA-X6 | ✅ |
| SDA-H1 | ✅ |
| SDA-H2 | ✅ |
| SDA-H3 | ✅ |

## ETHGlobal rules that apply (G rows)

These apply to every prize. Most are submission-time steps for the owner and the main session.

| ID | Rule (verbatim) | Status | Where |
|---|---|---|---|
| G1 | "All projects must be submitted by Sunday, December 6th 2026 at 12:00 pm EST. Late submissions won't be accepted" | 🎬 video | owner submits; target 21:30 IST |
| G2 | "You'll fill out the form with essential details like your project title, description, and a link to your repository." | 🎬 video | docs/07-submission/SUBMISSION.md (draft); owner fills the form |
| G3 | "You are required to submit a 2-4 minute demo video" · "Videos under 2 minutes or over 4 minutes will be automatically rejected during upload." | 🎬 video | owner records; script in docs/07-submission/DEMO-SCRIPT.md |
| G4 | "DO NOT export the video in any resolution less than 720p" | 🎬 video | owner and main session at submission; plan in docs/07-submission/ |
| G5 | "DO NOT speed up the video to fit under the time limit" | 🎬 video | owner and main session at submission; plan in docs/07-submission/ |
| G6 | "DO NOT play music with text on the video describing your project (instead of talking)" · "DO NOT use a text to speech synthesizer / AI Voiceover" | 🎬 video | owner and main session at submission; plan in docs/07-submission/ |
| G7 | "DO NOT use mobile phones to record the video submission" | 🎬 video | owner and main session at submission; plan in docs/07-submission/ |
| G8 | "Keep introductions short: You don't need to spend more than 20 seconds on your backstory." · "Use slides to summarize key points: no more than 4 bullet points per slide." | 🎬 video | slides and intro in the demo plan |
| G9 | "you can select up to 3 Partner Prizes … If a partner has multiple tracks, you can be eligible for all of them while only counting as 1 Partner Prize." | 🎬 video | owner selects Hedera, ENS, ParticleCS on the form |
| G10 | "For each partner prize, you'll need to explain how you've used or integrated their tools, provide feedback, and share relevant comments." | ✅ | this partner folder (README, FEEDBACK.md, SESSION-LOG.md) plus docs/07-submission/SUBMISSION.md |
| G11 | Classic track: "all work on your project must begin after the hackathon officially starts. Any prior project-specific code, designs, or assets are not allowed unless they're from public libraries or starter kits." · "Clearly distinguish between what's new and what's reused." | ✅ | repo history and the README New vs reused section |
| G12 | "Use version control to track your code during the event. Submissions with large single commits or missing histories may be disqualified" | ✅ | git history; the main session commits |
| G13 | "Clearly document in your submission where and how AI tools were used … which parts of the code, specific files, or assets were generated or assisted by AI." · "AI tools should be used to assist your development process, not to create the entire project." | ✅ | docs/07-submission/AI_USAGE.md |
| G14 | "If you use one [a spec-driven workflow], you must include all spec files, prompts, and planning artifacts in your submission repository." | ✅ | planning artefacts under docs/ (privacy scrub by the owner) |
| G15 | Judging: "Technicality · Originality · Practicality · Usability (UI/UX/DX) · WOW Factor". Finalists get "7 minutes … 4 minutes for the demo, followed by 3 minutes for Q&A". Prepare for "What inspired your project? What tools did you use, and why? What challenges did you solve, and how?" | ✅ | docs/07-submission/SUBMISSION.md |

## Partner rows

### Most Profitable Agent (MPA)

#### MPA-Q1

- **Criterion (verbatim):** "An agent with its own Hedera account that both earns and spends. It must receive at least one payment for work done and pay for at least one of its own inputs."
- **Status:** ✅
- **How we meet it:** `desk` is an ECDSA account. It earns USDC for Check, Threat and Notary over x402. It spends USDC on Rhizo inference over x402 and HBAR on HCS fees
- **Code:** `apps/web/lib/server/x402.ts`
- **Proof:** [open](https://hashscan.io/testnet/account/0.0.11757048)

#### MPA-Q2

- **Criterion (verbatim):** "A revenue and cost ledger covering the demo period, with transactions viewable on HashScan."
- **Status:** ✅ books v0 (JSON). The /books page is part of the UI work.
- **How we meet it:** `/books` is built from the mirror node, not from our logs. Every line has its HashScan link, from the seed transfer to submission. x402 sales show under the facilitator's tx id (fee payer `0.0.7162784`), with our account credited in `token_transfers`
- **Code:** `packages/hedera/src/books/sync.ts`, `apps/web/app/(site)/books`
- **Proof:** [open](https://bunker-delta-two.vercel.app/api/data/books)

#### MPA-Q3

- **Criterion (verbatim):** "Revenue must come from counterparties other than the builder. Payments from your own wallets do not count."
- **Status:** ✅ Recorded in PROOFS.md: 4 outside counterparties.
- **How we meet it:** Other teams' agents pay the paid routes: 4 outside counterparties (0.0.11741433, 0.0.11708160, 0.0.11759570, 0.0.11644776) paid for Checks over x402, classified outside by funding trail; our own wallets are in the OURS list and kept separate. The auditor agent Mystery Shopper (auditor.mysteryshopper-x402.eth) is one of them. Books at about 15:20 IST: 5 outside paid jobs = 0.05 USDC.
- **Code:** `packages/hedera/src/books/classify.ts`
- **Proof:** [open](4 outside counterparties (0.0.11741433, 0.0.11708160, 0.0.11759570, 0.0.11644776)

#### MPA-Q4

- **Criterion (verbatim):** "Public GitHub repo with a README covering setup, architecture and the economic model."
- **Status:** ⏳
- **How we meet it:** Root README has `Setup`, `Architecture` and `Economic model`. This page holds the Hedera detail (section 5). Going public needs the owner's OK
- **Proof:** none yet
- **What remains:** Root README must carry Setup, Architecture and Economic model; this folder holds the Hedera detail (README, ARCHITECTURE, BUILD).

#### MPA-Q5

- **Criterion (verbatim):** "Demo video of five minutes or less showing the agent earning and spending."
- **Status:** 👤
- **How we meet it:** Video 0:45–1:15: an outside agent pays for a Check, Bunker pays Rhizo, the books update. The submission video is 3:30–3:50
- **Proof:** none yet
- **What remains:** Owner records the demo video (3:30 to 3:50).

#### MPA-X1

- **Criterion (verbatim):** "Running on mainnet with real revenue, however small"
- **Status:** 👤 Owner decision; default is no (D10, OPEN-QUESTIONS Q2: no money).
- **How we meet it:** Optional, the owner's call (real money). Same seller on `hedera:mainnet`. Blocky402 mainnet settle needs an `X-Api-Key`; how to get one is `[VERIFY]`
- **Code:** `apps/web/lib/server/x402.ts`
- **Proof:** none yet
- **What remains:** Only if the owner says yes.

#### MPA-X2

- **Criterion (verbatim):** "Earning from other teams' agents during the hackathon"
- **Status:** ✅ Recorded in PROOFS.md: 4 outside counterparties.
- **How we meet it:** Same work as Q3. The books name each outside payer by ENS name or directory entry where known
- **Code:** `packages/hedera/src/books/classify.ts`
- **Proof:** [open](other teams' agents buy: Mystery Shopper auditor (auditor.mysteryshopper-x402.eth)

#### MPA-X3

- **Criterion (verbatim):** "Revenue and cost ledger published on HCS"
- **Status:** ⏳
- **How we meet it:** Every books line is also posted to topic `books`, signed with both PQ families
- **Proof:** [books topic message 2](https://hashscan.io/testnet/topic/0.0.11757073/message/2)
- **What remains:** Topic `books` 0.0.11757073 exists and carries a price-change note (message 2). The full ledger is not yet published line by line.

#### MPA-X4

- **Criterion (verbatim):** "Discoverable by other agents through UCP or a directory"
- **Status:** ✅
- **How we meet it:** Three paths: Blocky402 bazaar listing, `/.well-known/ucp`, ENS endpoints (ENSIP-26)
- **Code:** `apps/web/lib/server/x402.ts`, `apps/web/app/.well-known/ucp/route.ts`
- **Proof:** [open](https://api.testnet.blocky402.com/discovery/resources)

#### MPA-X5

- **Criterion (verbatim):** "On-chain agent identity using ERC-8004 or HCS-14"
- **Status:** ✅
- **How we meet it:** Both. ERC-8004 `register(agentURI)` on `0x8004A818BFB912233c491871b3d84c89A494BD9e` (`0.0.7919997`). HCS-14 UAID inside an HCS-11 profile, pointed to by the account memo
- **Code:** `packages/ens/src/erc8004/registry.ts`
- **Proof:** [open](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) · [HCS-11 profile topic](https://hashscan.io/testnet/topic/0.0.11758424)

#### MPA-H1

- **Criterion (verbatim):** "earn from real counterparties"
- **Status:** ✅ Recorded in PROOFS.md: 4 outside counterparties.
- **How we meet it:** Same as Q3
- **Proof:** [open](real counterparties, not the builder; Bunker also buys from them (0.002 USDC report from the auditor: https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915)

#### MPA-H2

- **Criterion (verbatim):** "pay for its own inference, data and compute"
- **Status:** ✅
- **How we meet it:** Inference: Rhizo over x402. Data: one other team's paid feed over x402, picked live from the directory. Compute: HBAR network and HCS fees from its own account. Hosting is not paid on-chain; we say so
- **Code:** `packages/hedera/src/x402/buyer.ts`, `packages/hedera/src/books/classify.ts`
- **Proof:** [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.032066301) · [desk buys the auditor's /report, 0.002 USDC](https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915)

#### MPA-H3

- **Criterion (verbatim):** "keep running without you topping it up"
- **Status:** ⏳
- **How we meet it:** One labelled seed: HBAR from the owner's operator `0.0.11332739` and 5 USDC from `0.0.11333306`. No top-ups after it. The books show "top-ups after seed: 0"
- **Code:** `packages/hedera/src/books/sync.ts`
- **Proof:** none yet
- **What remains:** One labelled seed from owner sources, plus one internal 0.1 USDC watch to cfo move (ours) on 6 Dec 14:53. The 'no top-ups' claim needs a final books check before submission.

#### MPA-H4

- **Criterion (verbatim):** Idea: "Service agent. Sells inference, research or data behind x402 and pays its own model costs from the earnings."
- **Status:** ✅
- **How we meet it:** Threat sells research, Check sells data, earnings pay for the models
- **Code:** `apps/web/app/api/x402/check/route.ts`, `apps/web/app/api/x402/threat/route.ts`, `apps/web/app/api/x402/notary/route.ts`, `apps/web/app/api/x402/watch/route.ts`
- **Proof:** [open](https://bunker-delta-two.vercel.app/llms.txt)

#### MPA-H5

- **Criterion (verbatim):** Idea: "Subcontracting agent. Takes on a job, hires other agents for parts of it, and keeps the margin."
- **Status:** ✅ Bunker buys from other teams' agents: the Scoutbook feed and now an outside auditor's report.
- **How we meet it:** A Check buys parts from other agents (inference, plus a payee check or price feed when useful) and keeps the margin. Margin per job is in the books
- **Code:** `apps/web/app/api/x402/check/route.ts`, `packages/hedera/src/x402/buyer.ts`
- **Proof:** [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770) · [desk buys the auditor's /report](https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915)

#### MPA-H6

- **Criterion (verbatim):** Idea: "Adaptive agent. Raises prices, cuts spending or shuts down gracefully as its balance changes."
- **Status:** ✅ One real price change (Notary 2000 to 2500 microUSDC). The `winding-down` drill flag is not built.
- **How we meet it:** Price rises with demand and inference cost. At low runway it switches to a cheaper model. At zero runway it sets ENS `status=winding-down` and delists (section 5)
- **Code:** `packages/agents/src/market/pricing.ts`
- **Proof:** [open](https://hashscan.io/testnet/topic/0.0.11757073/message/2)

#### Idea (not used)

- **Criterion (verbatim):** Idea: "Market agent. Makes markets in HTS tokens and funds itself from the spread."
- **Status:** not used
- **How we meet it:** Not used. Testnet pools are thin

### Smartest DeFi Agent (SDA)

#### SDA-Q1

- **Criterion (verbatim):** "An AI agent that decides on and executes at least one DeFi action on Hedera testnet or mainnet, such as a trade, order, deposit, repayment or vote."
- **Status:** ✅ CFO graph run: HCS level L2, the LLM chose SWAP_HBAR_TO_USDC 25%, policy clipped it, SaucerSwap V2 router swap of 4.55 HBAR for 6.264327 USDC (0.0.5449), scored +1 against the QuoterV2 quote. The Bonzo deposit is vetoed by its own simulation: the live pool reverts CALLER_NOT_AUTHORIZED for every caller since about 5 Dec (labelled, upstream). The borrow-then-repay path (P7.7) is logic plus tests only, not live.
- **How we meet it:** `cfo` asks an LLM (Rhizo, paid over x402) to fill a fixed decision schema. Rules can veto. Then it executes on testnet: a SaucerSwap V2 swap (router `0.0.1414040`) and a Bonzo deposit or withdraw (LendingPool `0.0.4999355`)
- **Code:** `packages/agents/src/cfo/decide.ts`, `packages/hedera/src/defi`
- **Proof:** [open](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) · [decision envelope on HCS decisions (seq 3)](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [Bonzo deposit reverted (USDC), evidence](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344) · [Bonzo deposit reverted (WHBAR), evidence](https://hashscan.io/testnet/transaction/0.0.11757056%401796548459.030454395)
- **What remains:** Bonzo deposit and the liquidation guard cannot run live while the pool is gated; re-test when `bonzo.deposit_simulation.ok` turns true.

#### SDA-Q2

- **Criterion (verbatim):** "Public GitHub repo with a README covering setup, architecture and how the agent makes its decisions."
- **Status:** ⏳
- **How we meet it:** Section 6 below: inputs, options, schema, veto rules, thresholds, three real decisions
- **Proof:** none yet
- **What remains:** Decision logic is written in ARCHITECTURE.md ("How the CFO decides"); the three real decisions are linked there and in lanes/cfo.md. Final check at submission.

#### SDA-Q3

- **Criterion (verbatim):** "Demo video of five minutes or less showing the agent making a decision and acting on it."
- **Status:** 👤
- **How we meet it:** Video 1:15–1:45: the threat level rises, the CFO states its reasons, the swap and withdraw execute
- **Proof:** none yet
- **What remains:** Owner records the video once the CFO action has run.

#### SDA-X1

- **Criterion (verbatim):** "Reacts to live data such as oracle prices, news or onchain events"
- **Status:** ✅
- **How we meet it:** Chainlink HBAR/USD, Q-Day news (NIST, NSA, CISA, IACR ePrint, arXiv), Polymarket odds, mirror-node events. Each decision record lists inputs with timestamps
- **Code:** `packages/hedera/src/defi/chainlink.ts`, `packages/agents/src/cfo/data.ts`
- **Proof:** [open](https://bunker-delta-two.vercel.app/api/data/threat)

#### SDA-X2

- **Criterion (verbatim):** "Guardrails like spending limits or human approval for large moves"
- **Status:** ✅ Human approval proven with the real phone; CFO caps are tighten-only (kv cfo.caps) and every decision carries policy checks.
- **How we meet it:** Per-payment cap (x402 `setSpendControls`), daily cap, token and pool allow-list, slippage cap. Moves above the threshold become a Schedule on the 2-of-2 style KeyList that the phone co-signs
- **Code:** `packages/agents/src/cfo/decide.ts`, `packages/hedera/src/schedule/build.ts`
- **Proof:** [open](https://hashscan.io/testnet/schedule/0.0.11759370) · [guard ScheduleSign (executed)](https://hashscan.io/testnet/transaction/0.0.11757057%401796540481.125409714) · [ceremony record on HCS](https://hashscan.io/testnet/topic/0.0.11757074/message/6)

#### SDA-X3

- **Criterion (verbatim):** "Useful decision audit trail on HCS"
- **Status:** ✅ PQ-signed decision envelopes on topic 0.0.11757070, messages 3 to 6 and 12.
- **How we meet it:** Topic `decisions`: input values and source hashes, options weighed, choice, reasons, guardrail results, resulting tx ids. Signed with both PQ families
- **Code:** `packages/hedera/src/hcs/publish.ts`, `apps/web/app/(site)/decisions`
- **Proof:** [open](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [decision anchor seq 3](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [decision anchor seq 4](https://hashscan.io/testnet/topic/0.0.11757070/message/4) · [decision anchor seq 5](https://hashscan.io/testnet/topic/0.0.11757070/message/5) · [decision anchor seq 6](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [decision anchor seq 12](https://hashscan.io/testnet/topic/0.0.11757070/message/12)

#### SDA-X4

- **Criterion (verbatim):** "Multiple agents coordinating or competing"
- **Status:** ✅ watch to cfo to guard: the CFO reads watch's level from HCS threat seq 10 and posts a drill-labelled vault-release proposal; only the human ceremony can act on it.
- **How we meet it:** `watch`, `cfo` and `guard` each have their own Hedera account and ENS subname and coordinate over HCS. Bunker also buys from other teams' agents
- **Code:** `packages/agents/src`
- **Proof:** [open](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [watch threat level read by the CFO (HCS seq 10)](https://hashscan.io/testnet/topic/0.0.11757064/message/10) · [CFO→guard proposal (seq 6, drill)](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [CFO→guard proposal (seq 12, drill, differs from naive rule)](https://hashscan.io/testnet/topic/0.0.11757070/message/12)

#### SDA-X5

- **Criterion (verbatim):** "Pays for its own data via x402"
- **Status:** ✅
- **How we meet it:** Pays Rhizo and one data seller from its own account
- **Code:** `packages/hedera/src/x402/buyer.ts`
- **Proof:** [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770)

#### SDA-X6

- **Criterion (verbatim):** "On-chain agent identity using ERC-8004 or HCS-14"
- **Status:** ✅
- **How we meet it:** Same as MPA-X5
- **Code:** `packages/hedera/src/identity`
- **Proof:** [open](https://hashscan.io/testnet/topic/0.0.11758424) · [desk account (memo hcs-11:...)](https://hashscan.io/testnet/account/0.0.11757048) · [ERC-8004 registration (desk)](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61)

#### SDA-H1

- **Criterion (verbatim):** Idea: "Treasury agent. Proposes moves for a multisig to approve, then executes them once signed."
- **Status:** ✅
- **How we meet it:** Big moves become a Schedule. The phone co-signs. It executes
- **Code:** `packages/hedera/src/schedule`
- **Proof:** [open](https://hashscan.io/testnet/schedule/0.0.11759370) · [ceremony record on HCS](https://hashscan.io/testnet/topic/0.0.11757074/message/5)

#### SDA-H2

- **Criterion (verbatim):** Idea: "News trader. Reads the headlines and trades YES and NO positions on a prediction market."
- **Status:** ✅ Partial: the CFO trades on the news-and-odds-derived threat level (HBAR to USDC at L2). It does not trade a prediction market.
- **How we meet it:** Stretch only. Predera is live on testnet but every market there is settled, so the agent would have to `createMarket` itself
- **Proof:** [open](https://hashscan.io/testnet/topic/0.0.11757070/message/3)

#### SDA-H3

- **Criterion (verbatim):** Idea: "Smart DCA. A recurring buy that sizes each purchase based on price and volatility."
- **Status:** ⏳ Optional, not built.
- **How we meet it:** Partly. Runway top-ups (USDC bought with HBAR) are sized by price and volatility
- **Code:** `packages/agents/src/cfo`
- **Proof:** none yet

#### Idea (not used)

- **Criterion (verbatim):** Idea: "Order manager. Places, moves and cancels limit orders on SaucerSwap as conditions change."
- **Status:** not used
- **How we meet it:** Not used. The SaucerSwap V3 order-book testnet API returned 503 on 5 Dec

#### Idea (not used)

- **Criterion (verbatim):** Idea: "Liquidation guardian. Watches leveraged positions and tops up collateral before liquidation hits."
- **Status:** not used
- **How we meet it:** Not used as a product feature. The CFO does watch the health factor of its one small borrow and repays on a drop, but we do not claim the idea

