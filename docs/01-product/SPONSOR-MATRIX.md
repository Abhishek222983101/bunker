# Sponsor requirements matrix: nothing missing (plan of record)

Updated 6 Dec 2026, 08:40 IST (copied into the build repo; the research notebook copy is frozen).

## Sources
The requirement text is copied word for word on 6 Dec from:
- Hedera: https://ethglobal.com/events/agenticmarkets/prizes/hedera (`research/sources/ethglobal-prizes-hedera.md`)
- ENS: https://ethglobal.com/events/agenticmarkets/prizes/ens (`…/ethglobal-prizes-ens.md`)
- ParticleCS / Bloxchain: https://ethglobal.com/events/agenticmarkets/prizes/particlecs (`…/ethglobal-prizes-particlecs.md`)
- ETHGlobal rules: https://ethglobal.com/events/agenticmarkets/info/details (`…/ethglobal-info-details.md`, `…/ethglobal-rules-global.md`)

## Which concept this maps to
- **D4 "Bunker"**, chosen by the owner (D8). The design is in `docs/02-architecture/SYSTEM-ARCHITECTURE.md`; names and IDs are in `DESIGN-KERNEL.md`.
- The requirement columns do not depend on the concept. If the owner picks another direction, only "How we meet it" changes.

## How to use this file
**Row types:**
- **G** = ETHGlobal rule that applies to every prize.
- **Q** = sponsor qualification. Missing one means the prize is lost, so these are never cut.
- **X** = extra points listed by the sponsor.
- **H** = what the prize description asks for in prose. Judges score against these.

**Status:**
- ⬜ planned
- 🟨 building
- ✅ done, with a proof link
- ❌ cut, with the reason
- 👤 needs the owner

**Done rule:** a row is ✅ only when its proof link opens and shows the thing. "The code exists" does not count.

**Submit gate:**
- every G and Q row is ✅;
- every X and H row is ✅, or ❌ with a reason written next to it.

## 0. Coverage at a glance
| Track | Rows | Plan |
|---|---|---|
| ETHGlobal rules | 15 G | All |
| Hedera · Most Profitable Agent (MPA) | 5 Q · 5 X · 6 H | All Q. X1 (mainnet) is the owner's call. All the rest is planned |
| Hedera · Smartest DeFi Agent (SDA) | 3 Q · 6 X · 5 H | All Q and X. H: 1 used, 1 stretch, 1 partial, 2 not used (reasons in the table) |
| ENS · AI Agents with ENSv2 | 4 Q · 1 X · 9 H | All Q and H. The Mainnet bonus is the owner's call |
| Bloxchain · Best Governed Agentic App | 5 Q · 6 H | All Q. H: 4 planned, 1 optional (H3), H6 (extending the contract) not needed |

## 1. ETHGlobal rules (apply to every prize)
| ID | Rule (verbatim) | How we meet it | Proof | Status |
|---|---|---|---|---|
| G1 | "All projects must be submitted by Sunday, December 6th 2026 at 12:00 pm EST. Late submissions won't be accepted" | Submit by **21:30 IST**, one hour before 22:30 IST | Dashboard confirmation | ⬜ 👤 |
| G2 | "You'll fill out the form with essential details like your project title, description, and a link to your repository." | Title, description, repo, live demo and per-partner text are pre-drafted in `SUBMISSION.md` | `SUBMISSION.md` | ⬜ |
| G3 | "You are required to submit a 2-4 minute demo video" · "Videos under 2 minutes or over 4 minutes will be automatically rejected during upload." | Cut to **3:30–3:50**. One video serves all partners (§6) | Video file | ⬜ 👤 |
| G4 | "DO NOT export the video in any resolution less than 720p" | Record the screen at 1080p | File metadata | ⬜ |
| G5 | "DO NOT speed up the video to fit under the time limit" | Cut out the waiting instead; the rules allow it: "The video can be edited to remove any unnecessary waiting" | — | ⬜ |
| G6 | "DO NOT play music with text on the video describing your project (instead of talking)" · "DO NOT use a text to speech synthesizer / AI Voiceover" | The owner narrates in their own voice | — | ⬜ 👤 |
| G7 | "DO NOT use mobile phones to record the video submission" | Laptop screen capture plus the laptop webcam. The phone may appear on camera or via scrcpy, but it never records | — | ⬜ 👤 |
| G8 | "Keep introductions short: You don't need to spend more than 20 seconds on your backstory." · "Use slides to summarize key points: no more than 4 bullet points per slide." | The hook takes 0:00–0:20; slides have at most 4 bullets | — | ⬜ |
| G9 | "you can select up to 3 Partner Prizes … If a partner has multiple tracks, you can be eligible for all of them while only counting as 1 Partner Prize." | Select **Hedera** (covers both tracks), **ENS** and **ParticleCS** | Form screenshot | ⬜ 👤 |
| G10 | "For each partner prize, you'll need to explain how you've used or integrated their tools, provide feedback, and share relevant comments." | For each partner, one paragraph plus feedback, drafted in `SUBMISSION.md` from §2–§5. Name the tools each sponsor lists: Hedera Agent Kit, Blocky402, Hedera Skills, ens-cli, ENSIPs 25/26/28/31, @bloxchain/sdk | `SUBMISSION.md` | ⬜ |
| G11 | Classic track: "all work on your project must begin after the hackathon officially starts. Any prior project-specific code, designs, or assets are not allowed unless they're from public libraries or starter kits." · "Clearly distinguish between what's new and what's reused." | A new repo created today. Only the landing page and site shell are reused (from the owner's public NiryatIQ repo, disclosed); nothing else is copied from earlier projects or other teams. The README's "New vs reused" section lists every library, starter kit and component | Repo history, README | ⬜ |
| G12 | "Use version control to track your code during the event. Submissions with large single commits or missing histories may be disqualified" | Commit after every sub-phase. This needs the owner's standing OK (§8) | `git log` | ⬜ 👤 |
| G13 | "Clearly document in your submission where and how AI tools were used … which parts of the code, specific files, or assets were generated or assisted by AI." · "AI tools should be used to assist your development process, not to create the entire project." | `docs/07-submission/AI_USAGE.md` lists AI use file by file. The owner's decisions are logged in `DECISIONS.md`. Attribution stays out of the app UI and README credits (owner rule) | `docs/07-submission/AI_USAGE.md` | ⬜ |
| G14 | "If you use one [a spec-driven workflow], you must include all spec files, prompts, and planning artifacts in your submission repository." | Copy `docs/`, `research/ideation/` and the prompt log into `/planning`, after a privacy scrub | `/planning` | ⬜ 👤 |
| G15 | Judging: "Technicality · Originality · Practicality · Usability (UI/UX/DX) · WOW Factor". Finalists get "7 minutes … 4 minutes for the demo, followed by 3 minutes for Q&A". Prepare for "What inspired your project? What tools did you use, and why? What challenges did you solve, and how?" | §7 maps each criterion to a demo moment. Q&A answers are drafted in `SUBMISSION.md` | — | ⬜ |

## 2. Hedera · 💰 Most Profitable Agent ($4k / $2k / $1k)
Description (verbatim): "An agent that costs money to run is a tool. An agent that earns more than it costs is a business. Build an agent on Hedera that pays its own way. It should earn from real counterparties, pay for its own inference, data and compute, and keep running without you topping it up. The agent with the healthiest books wins."

| ID | Requirement (verbatim) | How Bunker meets it | Proof the judge sees | Status |
|---|---|---|---|---|
| MPA-Q1 | "An agent with its own Hedera account that both earns and spends. It must receive at least one payment for work done and pay for at least one of its own inputs." | Bunker has its own account (ECDSA, created by the owner's script). It **earns** USDC for Check, Threat and Notary over x402, settled by the Blocky402 facilitator. It **spends** USDC on Rhizo inference over x402, and HBAR on HCS fees | HashScan account page; one inbound and one outbound tx in `docs/06-proofs/PROOFS.md` | ⬜ |
| MPA-Q2 | "A revenue and cost ledger covering the demo period, with transactions viewable on HashScan." | `/books` is built from the **mirror node**, not from our own logs. Every line is a tx with its HashScan link, from the seed to submission | `/books` + HashScan links | ⬜ |
| MPA-Q3 | "Revenue must come from counterparties other than the builder. Payments from your own wallets do not count." | Sell to other teams' agents: a directory listing plus an outreach post by 10:00 IST. The books split revenue into "outside" and "ours" by tracing each payer's funding through the mirror node. Our own test buys are labelled and kept out of profit | "Outside revenue" column with payer accounts and funding trail | ⬜ 👤 **highest risk** |
| MPA-Q4 | "Public GitHub repo with a README covering setup, architecture and the economic model." | README sections `Setup`, `Architecture` and `Economic model`: price list, unit cost per call, margin, burn, runway, and the adaptive pricing rule | README anchors | ⬜ 👤 (going public needs the owner's OK) |
| MPA-Q5 | "Demo video of five minutes or less showing the agent earning and spending." | Video 0:45–1:15: an outside agent pays for a Check, Bunker pays Rhizo, the books update | Timestamp in `SUBMISSION.md` | ⬜ |
| MPA-X1 | "Running on mainnet with real revenue, however small" | Option: run the same seller on Hedera mainnet. Rhizo sells on mainnet; Blocky402's mainnet settle needs an API key [UNVERIFIED how to get one] | Mainnet HashScan | ⬜ 👤 decision (real money, a few $) |
| MPA-X2 | "Earning from other teams' agents during the hackathon" | Same work as Q3. The books name each outside payer by ENS name or directory entry where known | Books | ⬜ |
| MPA-X3 | "Revenue and cost ledger published on HCS" | Every books line is also posted to an HCS topic `books`, signed with both PQ keys | HashScan topic | ⬜ |
| MPA-X4 | "Discoverable by other agents through UCP or a directory" | All three: a Blocky402 bazaar listing (`declareDiscoveryExtension`), a `/.well-known/ucp` manifest, and ENS endpoints (ENSIP-26) | `api.testnet.blocky402.com/discovery/resources` lists our routes; the UCP URL | ⬜ |
| MPA-X5 | "On-chain agent identity using ERC-8004 or HCS-14" | Both: ERC-8004 `register(agentURI)` on the canonical `0x8004…` registry on Hedera testnet, and an HCS-14 UAID inside an HCS-11 profile (account memo) | Tx and agentId; profile topic | ⬜ |
| MPA-H1 | "earn from real counterparties" | Same as Q3 | — | ⬜ |
| MPA-H2 | "pay for its own inference, data and compute" | Inference: Rhizo over x402. Data: one other team's paid feed over x402, picked live from the directory. Compute: HBAR network and HCS fees from its own account. **Hosting is not paid on-chain**; the README says so | Books cost lines by category | ⬜ |
| MPA-H3 | "keep running without you topping it up" | One labelled seed transfer at the start, and none after it | Books row "top-ups after seed: 0" | ⬜ |
| MPA-H4 | Idea: "Service agent. Sells inference, research or data behind x402 and pays its own model costs from the earnings." | Bunker's core: Threat sells research, Check sells data, and earnings pay for the models | — | ⬜ |
| MPA-H5 | Idea: "Subcontracting agent. Takes on a job, hires other agents for parts of it, and keeps the margin." | A Check buys parts from other agents (inference, plus a payee check or price feed when useful) and keeps the margin | Margin per job in the books | ⬜ |
| MPA-H6 | Idea: "Adaptive agent. Raises prices, cuts spending or shuts down gracefully as its balance changes." | Price rises with demand and with inference cost. At low runway it switches to a cheaper model (one real adaptation is triggered before filming, scores seeded from real runs; BUILD-PLAN PE.8). At zero runway it sets ENS `status=winding-down` and delists itself | Books plus ENS status history | ⬜ |
| — | Idea: "Market agent. Makes markets in HTS tokens and funds itself from the spread." | Not used: testnet pools are thin | — | — |

## 3. Hedera · 🧠 Smartest DeFi Agent ($4k / $2k / $1k)
Description (verbatim): "Most DeFi apps follow rules. We want ones that make decisions. Build an AI agent that thinks for itself on Hedera. It might trade a prediction market on breaking news, move limit orders as the market shifts, or step in before a leveraged position gets liquidated. Build your own protocol, plug into an existing one, or start from one of the templates below. We're judging how smart and useful your agent is, not how much it makes."

| ID | Requirement (verbatim) | How Bunker meets it | Proof | Status |
|---|---|---|---|---|
| SDA-Q1 | "An AI agent that decides on and executes at least one DeFi action on Hedera testnet or mainnet, such as a trade, order, deposit, repayment or vote." | The CFO agent decides: an LLM via Rhizo fills a fixed decision schema, and rules can veto it. It then executes on testnet: a **SaucerSwap V2 swap** HBAR↔USDC (router `0.0.1414040`, live) and a **Bonzo deposit or withdraw** (LendingPool `0.0.4999355`, live) | HashScan txs plus the HCS decision record that caused them | ⬜ |
| SDA-Q2 | "Public GitHub repo with a README covering setup, architecture and how the agent makes its decisions." | README section `How the CFO decides`: inputs, options, prompt, veto rules, thresholds, and three real decisions with links | README | ⬜ |
| SDA-Q3 | "Demo video of five minutes or less showing the agent making a decision and acting on it." | Video 1:15–1:45: the threat level rises, the CFO states its reasons, then the swap and withdraw execute | Timestamp | ⬜ |
| SDA-X1 | "Reacts to live data such as oracle prices, news or onchain events" | Chainlink HBAR/USD (testnet feed, as a staleness-checked context input); Q-Day news from NIST, NSA, CISA, IACR ePrint and arXiv; Polymarket Q-Day odds; mirror-node events (token key changes, its own burn) | Each decision record lists its inputs with timestamps | ⬜ |
| SDA-X2 | "Guardrails like spending limits or human approval for large moves" | Per-payment cap (x402 `setSpendControls`), daily cap, token and pool allow-list, slippage cap. Moves above a threshold go to a **Hedera Schedule with a 2-of-2 KeyList** that the Bunker Key phone co-signs | One blocked over-limit attempt; one schedule waiting for the phone | ⬜ |
| SDA-X3 | "Useful decision audit trail on HCS" | HCS topic `decisions`: input values and source hashes, options weighed, the choice, reasons, guardrail results, resulting tx ids. Signed with both PQ keys | HashScan topic + `/decisions` view | ⬜ |
| SDA-X4 | "Multiple agents coordinating or competing" | Watcher, CFO and Guardian each have their own Hedera account and ENS subname, and coordinate over HCS. Bunker also buys from other teams' agents | HCS messages between the agents | ⬜ |
| SDA-X5 | "Pays for its own data via x402" | Pays Rhizo and one data seller over x402 from its own account | Books cost lines | ⬜ |
| SDA-X6 | "On-chain agent identity using ERC-8004 or HCS-14" | Same as MPA-X5 | — | ⬜ |
| SDA-H1 | Idea: "Treasury agent. Proposes moves for a multisig to approve, then executes them once signed." | Big moves become a Schedule; the phone co-signs; it executes | Schedule tx | ⬜ |
| SDA-H2 | Idea: "News trader. Reads the headlines and trades YES and NO positions on a prediction market." | Stretch: Predera on testnet. Every existing market there is settled, so the agent would have to `createMarket` a Q-Day news market itself | — | stretch |
| SDA-H3 | Idea: "Smart DCA. A recurring buy that sizes each purchase based on price and volatility." | Partly: runway top-ups (USDC bought with HBAR) are sized by price and volatility | — | optional |
| — | Idea: "Order manager. Places, moves and cancels limit orders on SaucerSwap as conditions change." | Not available: the SaucerSwap V3 limit-order testnet API returned 503 on 5 Dec | — | — |
| — | Idea: "Liquidation guardian. Watches leveraged positions and tops up collateral before liquidation hits." | Not used | — | — |

## 4. ENS · 🤖 Best Integration of AI Agents with ENSv2 ($2k / $1.5k / $1k / $500)
Description (verbatim): "AI agents need persistent, human-readable identities too, especially agents that pay for themselves, trade onchain, and talk to each other. Build a functional project where ENSv2 gives your agents a name others can find, verify, and pay. Manage your agent fleet as a subtree of your namespace: spawn new agents under it, or let an evolutionary loop prune the weak ones and regrow the fleet. Use Enhanced Access Control to delegate the rights to edit specific records of your name to an agent, or let agents share them with each other. Publish what an agent does and how to reach it over MCP or A2A, link its name to its entry in an onchain agent registry, list the accounts it operates with each account's signed consent, and declare which assets and chains it prefers to be paid in."

| ID | Requirement (verbatim) | How Bunker meets it | Proof | Status |
|---|---|---|---|---|
| ENS-Q1 | "It should be obvious how ENS improves your agent's identity or discoverability, not just a cosmetic add-on." | ENS is how buyers **find, verify and pay** Bunker. It is also where Bunker publishes its key-rotation commitments (`pq.next`). Check reads the target's own ENS records as input. Demo: a cold agent starts with only the name and ends with a paid, verified Check. Without ENS there is no discovery and no verifiable pre-rotation | A "cold agent" script, shown in the video | ⬜ |
| ENS-Q2 | "Your agents' names must be registered on Sepolia or Mainnet and resolve, with bonus points for Mainnet." | A parent `<name>.eth` on Sepolia ENSv2, with a subname per agent: `watch`, `check`, `cfo`, `guard`, `notary`. All resolve through the Universal Resolver | ENS app links | ⬜ 👤 (name) |
| ENS-X1 | Bonus: Mainnet | Register the parent on mainnet too (about $5/yr plus gas) and point it at the same records | Mainnet ENS app | ⬜ 👤 decision |
| ENS-Q3 | "Demo must be functional (no hard-coded values)." | Config holds only the parent name. Addresses, endpoints, keys, prices and payment preferences are resolved live on every load | Code + network tab | ⬜ |
| ENS-Q4 | "Submit with a link to a working live demo, as a video alone won't qualify." | A deployed web app. A judge can resolve, inspect and run a free Check without any of our keys | Live URL | ⬜ 👤 (deploy OK) |
| ENS-H1 | "a name others can find, verify, and pay" | Find: ENSIP-26 endpoints. Verify: ENSIP-25 registry link, ENSIP-28 consents, `pq.*` keys. Pay: ENSIP-31 preference plus `addr(3030)` (Hedera) | The app's name page, all values live | ⬜ |
| ENS-H2 | "Manage your agent fleet as a subtree of your namespace: spawn new agents under it" | A UserRegistry under the parent. The orchestrator holds `ROLE_REGISTRAR` and calls `createSubname` when it launches a service or a fresh identity | Spawn tx | ⬜ |
| ENS-H3 | "or let an evolutionary loop prune the weak ones and regrow the fleet" | A `watch-<customer>` subname is spawned when an outside agent buys the Watchlist and pruned (`ROLE_UNREGISTER`) on expiry. An identity compromised in the drill is pruned and regrown from its pre-committed `pq.next` | Prune and regrow txs | ⬜ |
| ENS-H4 | "Use Enhanced Access Control to delegate the rights to edit specific records of your name to an agent" | Guard gets `ROLE_SET_TEXT` on `pq.status` and `pq.key` only (`pq.next` stays owner-only, the pre-committed exit rule); watch gets `threat.level` only. Each agent has its own resolver, because resolver roles have no per-name scope. An attempt to edit `addr` reverts with `EACUnauthorizedAccountRoles` | One allowed tx and one revert tx | ⬜ |
| ENS-H5 | "or let agents share them with each other" | The owner grants a backup watcher the same `threat.level` setter right directly (`grantSetterRoles`); the backup posts while the primary is down | Grant tx and the backup's write | ⬜ |
| ENS-H6 | "Publish what an agent does and how to reach it over MCP or A2A" | ENSIP-26 `agent-context` plus `agent-endpoint[mcp]` (an MCP server exposing check, threat and notary), `agent-endpoint[a2a]` (an agent card) and `agent-endpoint[web]` | Resolve the name, then call the MCP endpoint | ⬜ |
| ENS-H7 | "link its name to its entry in an onchain agent registry" | ENSIP-25 `agent-registration[<ERC-7930 registry>][<agentId>]` = "1", pointing at the ERC-8004 entry on Hedera testnet (Sepolia as fallback) | The app shows "registry ✓" from a live two-way check | ⬜ |
| ENS-H8 | "list the accounts it operates with each account's signed consent" | ENSIP-28 `accounts[<chainId>]` plus a per-account EIP-712 consent for each agent key and the Hedera EVM alias. The Bloxchain vault has no ERC-1271 (checked 6 Dec), so it is linked by a text record instead of a consent, and both FEEDBACK files say so | The app verifies each signature live | ⬜ |
| ENS-H9 | "declare which assets and chains it prefers to be paid in" | ENSIP-31 `payment-preference`: USDC on Hedera first, then HBAR, then USDC on Base Sepolia. Our buyer client reads it before paying. Encoding for Hedera chain 296 is [UNVERIFIED] | Resolve, and a client that follows it | ⬜ |

Our own records (they carry the PQ story inside ENS): `pq.alg`, `pq.key` (hash and URL), `pq.next` (hash commitment to the next key), `pq.status`, `threat.level`. Only the agents granted these keys by EAC can edit them.

## 5. Bloxchain (ParticleCS) · 🛡️ Best Governed Agentic App ($1k / $500 / $250)
Description (verbatim): "Several actors. One or many Accounts. Rules enforced on-chain. Go beyond a single bot holding one key or off-chain checks that can be bypassed. Build an agentic application on Bloxchain Protocol where agents, automated systems, or humans share authority under on-chain guardrails."

| ID | Requirement (verbatim) | How Bunker meets it | Proof | Status |
|---|---|---|---|---|
| BLX-Q1 | "Build with the latest public @bloxchain/contracts and @bloxchain/sdk using the current official deployment addresses" | Install the latest npm versions on build day and record them. Resolve addresses in code from `official-deployed-addresses.json` via `resolveOfficialNetwork` → `getOfficialBasicMint`; nothing hard-coded | `package.json` + code | ⬜ |
| BLX-Q2 | "Deploy on any officially supported network with at least one governed Account" | Base Sepolia (84532): a BasicAccount, "Bunker Vault", minted by BasicFactory | BaseScan account | ⬜ |
| BLX-Q3a | "Submit a public GitHub repo (setup, architecture, and explorer/tx links)" | README section `Bloxchain` with a BaseScan link for every action | README | ⬜ |
| BLX-Q3b | "a 2–4 minute demo video showing both an allowed and a rejected action enforced on-chain" | **Allowed:** the agent's requester role pays a whitelisted provider in USDC; the inner record is `COMPLETED`. **Rejected:** the agent tries to approve its own pending withdrawal (`NoPermission`, separation of duties, the headline), and a payout to a non-whitelisted contract is rejected (`TargetNotWhitelisted`). Both are sent with `simulationMode:'skip'` so the revert lands on-chain; by default the SDK blocks them locally | Two BaseScan links; video 2:20–2:50 | ⬜ |
| BLX-Q4 | "Include a root-level `FEEDBACK.md` in that repository, complete the Bloxchain Builder Feedback Form with your repo URL and the link to that file, and note Form completion in your submission write-up" | `FEEDBACK.md` is written during the build from real friction. Candidates: the 1-day minimum timelock, gating by target not amount, ERC-1271 for ENSIP-28, PQ signers. The owner fills https://forms.gle/DKkTisEkeEeh7nay7. The write-up says "Bloxchain Builder Feedback Form completed" | File, form receipt, write-up line | ⬜ 👤 |
| BLX-H1 | "Go beyond a single bot holding one key or off-chain checks that can be bypassed." | The rules live in the account (whitelist plus role grants). The agent cannot bypass them, even with its key stolen | The rejected tx | ⬜ |
| BLX-H2 | "Multi-actor Accounts: Split permissions across agents, automated checks, or humans so no single key holds unchecked control." | Five actors:<br>• owner;<br>• broadcaster (relayer);<br>• agent, with a requester-only runtime role and never OWNER, BROADCASTER or RECOVERY;<br>• reviewer, the Bunker Key phone, which approves or cancels;<br>• recovery, a key generated on the offline Bunker Key and copied to paper by hand; it has never been on a networked app | Role table in the README + on-chain role reads | ⬜ |
| BLX-H3 | "Coordinated Account fleets: Multiple governed Accounts working together across treasuries, markets, or autonomous services." | Bunker Vault (operating float) plus Client Vault (labelled demo client), minted by the same factory. One guard locks both down at L3 | Two BaseScan accounts plus the lockdown txs | ⬜ |
| BLX-H4 | "Review-before-settle flows: Routine operations run under pre-approved rules while sensitive actions wait on hold to be reviewed, approved, or cancelled." | **Routine:** provider payments inside the whitelist execute at once.<br>**Sensitive:** withdrawals go through `executeWithTimeLock`, wait as PENDING, and the phone either meta-approves them (allowed) or cancels them (rejected).<br>The timelock minimum is 1 day, so approval must be a meta-approve. Bloxchain gates by target and selector, not amount, so amount limits come from the reviewer cancelling | PENDING → COMPLETED and PENDING → CANCELLED records | ⬜ |
| BLX-H5 | "Composable stacks: Pair Bloxchain's on-chain guardrails with DeFi protocols, agent identity, payment rails." | **Identity:** the vault appears in the agent's ERC-8004 entry and ENS records.<br>**Payment rails:** x402 buyers on Base pay into the vault (stretch) | — | ⬜ |
| BLX-H6 | "Extending an Account contract is optional and not required to win." | Not extended | — | — |

## 6. One video for every partner

> Video timestamps: `docs/07-submission/DEMO-SCRIPT.md` wins (MPA-Q5 at 0:08–0:56, SDA-Q3 at 1:14–1:44).
**Length.** ETHGlobal and Bloxchain allow 2–4 min; Hedera allows up to 5 min. Target **3:30–3:50**.

| Must show | Rule | Where |
|---|---|---|
| The agent earning and spending | MPA-Q5 | 0:08–0:56 |
| A decision and the action it causes | SDA-Q3 | 1:14–1:44 |
| An allowed and a rejected action, on-chain | BLX-Q3b | 2:06–2:18 |
| Find, verify and pay by name; an EAC revert | ENS-Q1 (supporting; ENS also needs the live link) | 1:44–2:02 |
| No speed-up · no TTS · own voice · not shot on a phone · ≥720p | G4–G7 | whole video |

## 7. Judging criteria → where each one shows
| Criterion | Moment |
|---|---|
| Technicality | Two-family PQ signatures; in-place Hedera key rotation; Schedules + KeyList; EAC; Bloxchain roles; three chains working together |
| Originality | Acts **before** the break, on evidence and market odds, instead of waiting for a canary. PQ readiness is sold to agents inside a live economy |
| Practicality | Runs today on testnet with outside buyers; free Check tier for anyone |
| Usability | One-screen economy map; Check report in plain words; one-tap phone ceremony |
| WOW | One live autonomous loop first, the camera ceremony, then one key-compromise drill rejected on three chains at once |

## 8. Owner actions and decisions (👤)
1. Pick the direction and the name.
2. Run the key-generation script (I never write keys). Get faucet funds:
   - Hedera testnet portal;
   - Circle USDC on Hedera testnet;
   - Sepolia ETH;
   - Base Sepolia ETH.
3. A standing OK for me to **commit** after each sub-phase (G12). Pushes happen only when you say.
4. An OK to make the repo **public** and **deploy** the live demo (MPA-Q4, SDA-Q2, BLX-Q3a, ENS-Q4).
5. Mainnet bonus spend, yes or no: an ENS mainnet name (about $5 plus gas); Hedera mainnet (a few $).
6. Send the outreach post by about 10:00 IST (MPA-Q3). I draft it, you send it.
7. Fill the Bloxchain feedback form (BLX-Q4).
8. Record the voice-over on the laptop (G6, G7).
9. Submit by 21:30 IST (G1, G9).

## 9. Proof index
`docs/06-proofs/PROOFS.md` in the build repo has one row per ID above, each with its link, and the README links to it at the top. A row in this file turns ✅ only when its `docs/06-proofs/PROOFS.md` link works.
