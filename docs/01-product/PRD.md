# Bunker: product requirements (PRD)

**Version:** 1.0, 6 Dec 2026.

**Where things live:**

| Question | Document |
|---|---|
| What must be built | This file |
| How it is built | `docs/02-architecture/SYSTEM-ARCHITECTURE.md` |
| In what order | `docs/04-build/BUILD-PLAN.md` |
| Status and proof of each requirement, row by row | `SPONSOR-MATRIX.md` (68 IDs) |
| The official sponsor and ETHGlobal texts, copied word for word on 6 Dec | **Appendix A** below. Never edit it |

## 1. Product
**Problem.** Today, an agent that is about to pay or swap has no counterparty preflight: who can mint, freeze or wipe this token, or move this account's money? Bunker's Check answers that. Testnet USDC `0.0.429274` grading F is a real finding.
- The long-horizon reason: the agent economy runs on classical keys that are public by design. On Hedera, every account and token key is published by the mirror node.
- This week the NSA ("immediately accelerate"), NIST ("aggressively accelerate") and new lattice cryptanalysis moved Q-Day risk from theory to planning (`[VERIFY]` the lattice-paper date and the quotes against the primary URLs).
- Agents can't read the research, can't keep an offline secret, and sign around the clock.
- Every existing PQ "canary" reacts **after** a break.

**Product.** Bunker is a company of agents that:
1. sells post-quantum readiness to other agents over x402: Check, Threat, Notary;
2. moves its own money before the break, under a rule humans set while calm: **pre-committed exits**. The agents cannot pick destinations; on Hedera the vault needs the phone co-signature; on Base the loss is bounded by a small float. PQ signatures are attestations and evidence; on-chain enforcement is classical ECDSA until Hedera ships PQ keys;
3. proves all of it on Hedera, ENS and Bloxchain.

**Success today:**
- every Q row in the matrix has a working proof link;
- at least one outside payer (aim for 5–10);
- the ceremony and the 3-chain drill are on video;
- a judge can verify everything in 60 s without our keys.

## 2. Users and jobs
| User | Job to be done | What Bunker gives them |
|---|---|---|
| Other teams' agents (buyers) | "Before I trust this account, token or name, how exposed is it to a quantum break?" · "Keep my receipts provable after Q-Day" | Paid Check ($0.01), Threat ($0.001), Notary ($0.002), discoverable via the bazaar, UCP, A2A, MCP and ENS |
| Agent builders (humans) | "What should I change before Q-Day?" | A free grade, plain-words actions, the draft ENSIP for key succession |
| A cold agent with only a name | Find, verify and pay without prior contact | ENS records (ENSIP-25/26/28/31), `pq.*`, an x402 endpoint |
| Judges | Verify every claim fast | `/proofs`, `docs/06-proofs/PROOFS.md`, explorer links, `scripts/demo/cold-agent.ts` |
| Owner / operator | Keep the treasury safe; approve big moves | The control room, the Bunker Key, the drill console |

## 3. Functional requirements
Every FR maps to matrix rows. ✅ is decided only by the matrix and proofs, never here.

| FR | Requirement | Matrix rows |
|---|---|---|
| FR-1 | Paid **Check** for a Hedera account, HTS token, EVM address or ENS name: grade A–F, findings with evidence, actions; signed ML-DSA-65 + SLH-DSA-128s; anchored on HCS | MPA-Q1, MPA-H4, MPA-H5 |
| FR-2 | Paid **Threat** level 0–3 with inputs and sources; signed; on HCS and ENS | MPA-H4, SDA-X1 |
| FR-3 | Paid **Notary** countersignature + HCS anchor for any 32/48-byte hash | MPA-H4 |
| FR-4 | Free tier: grade-only Check, rate-limited; free MCP tools | ENS-Q4, Usability |
| FR-5 | Discovery: Blocky402 bazaar, `/.well-known/ucp`, A2A agent card, MCP, `llms.txt`, ENSIP-26 endpoints | MPA-X4, ENS-H6 |
| FR-6 | Bunker's own Hedera accounts earn (x402 USDC) **and** spend (Rhizo inference over x402, HCS fees) | MPA-Q1, MPA-H2, SDA-X5 |
| FR-7 | Revenue and cost ledger from the mirror node, every line linked to HashScan | MPA-Q2 |
| FR-8 | Outside vs ours: every payer's funding trail traced; our wallets excluded from profit | MPA-Q3, MPA-X2, MPA-H1 |
| FR-9 | No top-ups after the labelled seed (computed figure = 0) | MPA-H3 |
| FR-10 | Hourly signed books summary on HCS | MPA-X3 |
| FR-11 | Adaptive economics: price follows demand and inference cost; cheaper model at low runway; wind down and delist at zero | MPA-H6 |
| FR-12 | CFO agent decides (LLM within a fixed schema) and executes DeFi on Hedera: SaucerSwap swap, Bonzo deposit/withdraw, repay | SDA-Q1 |
| FR-13 | Decisions react to live data: Chainlink, news, Polymarket, on-chain events | SDA-X1 |
| FR-14 | Guardrails: caps, slippage, allow-list, threat gates; human approval (phone) for vault-sized moves via a Schedule with a KeyList | SDA-X2, SDA-H1 |
| FR-15 | Decision audit trail on HCS (inputs, options, choice, reasons, policy, txs) | SDA-X3 |
| FR-16 | Multiple agents (watch, desk, cfo, guard) coordinate over HCS | SDA-X4 |
| FR-17 | ENS parent + subnames on Sepolia ENSv2 that resolve | ENS-Q2, ENS-H1 |
| FR-18 | No hard-coded values: only the parent name is config | ENS-Q3 |
| FR-19 | ENSIP-25 registry link, ENSIP-26 endpoints, ENSIP-28 accounts with signed consent, ENSIP-31 payment preference, `addr(3030)` | ENS-H1, H6, H7, H8, H9 |
| FR-20 | EAC: agents may edit only their records; a forbidden edit reverts on-chain; the owner grants a backup watcher the same right directly | ENS-H4, ENS-H5 |
| FR-21 | Fleet subtree: spawn, prune and regrow (a `watch-<customer>` subname per Watchlist buyer, pruned on expiry; compromised identities from `pq.next`) | ENS-H2, ENS-H3 |
| FR-22 | ERC-8004 registration on Hedera testnet + HCS-14 UAID / HCS-11 profile | MPA-X5, SDA-X6 |
| FR-23 | Bloxchain fleet minted by the official BasicFactory on Base Sepolia with the latest SDK and contracts | BLX-Q1, BLX-Q2 |
| FR-24 | Five actors with split authority (owner, broadcaster, recovery, agent requester, phone reviewer) | BLX-H2 |
| FR-25 | Routine payments run at once; withdrawals wait (PENDING) for the phone to approve or cancel | BLX-H4 |
| FR-26 | Allowed and rejected actions enforced on-chain, with explorer links | BLX-Q3a, BLX-Q3b, BLX-H1 |
| FR-27 | Threat-adaptive lockdown across the fleet | BLX-H3, BLX-H5 |
| FR-28 | Root `FEEDBACK.md` + the Bloxchain form noted in the write-up | BLX-Q4 |
| FR-29 | Two-family PQ envelopes with domain separation; public keys and `pq.key` / `pq.next` published | Technicality |
| FR-30 | Pre-committed exits: humans commit destinations, rules and successors; agents can only fire them | Originality |
| FR-31 | In-place Hedera key rotation (same account ID) at L1+ | Technicality |
| FR-32 | Sealed hollow accounts as evacuation targets (public key never revealed) | Originality |
| FR-33 | Bunker Key ceremony: QR in, animated QR out, offline phone, the phone signs what it decodes | WOW, SDA-X2 |
| FR-34 | Key-compromise drill (a labelled simulation: the attacker is handed an old key): the attacker's attempts rejected on 3 chains while the owner's path passes | BLX-Q3b, ENS-H4, WOW |
| FR-35 | L3 alert call to the owner's own number only, capped | — (owner request) |
| FR-36 | README with setup, architecture, economic model, how the CFO decides, Bloxchain explorer links | MPA-Q4, SDA-Q2, BLX-Q3a |
| FR-37 | One 3:30–3:50 video covering every partner's must-show beats | G3–G8, MPA-Q5, SDA-Q3, BLX-Q3b |
| FR-38 | AI use disclosed file by file; spec, prompts and planning artefacts in the repo | G13, G14 |
| FR-39 | Working live demo URL | ENS-Q4 |
| FR-40 | Always-on agent runtime: `apps/worker` on Railway; each agent is a LangGraph graph (observe → reason → policy_gate → act → record) checkpointed in Neon; woken within seconds by mirror-node events; the phone approval is an `interrupt()`; Agent Kit policies refuse non-committed destinations before signing | SDA-X4, WOW |
| FR-41 | **Watchlist** ($0.05 per account per 24 h) with alerts over HCS; Watch grades bazaar and directory payees and publishes an agent-economy exposure leaderboard | MPA-H6, SDA-X4 |

## 4. Non-functional requirements
| NFR | Target |
|---|---|
| Latency | Free check p50 ≤ 1.5 s; paid check p50 ≤ 7 s end to end (ARCH §16) |
| Honesty | Every number is live or labelled (`demo`, `drill`). Our own purchases are labelled "ours" |
| Security | No secrets in the repo or the client. Keys are encrypted at rest. Agents cannot pick exits. The CSP blocks network APIs on `/key` (airplane mode completes it). A hard per-agent daily inference cap applies |
| Accessibility | WCAG AA contrast; keyboard reachable; `prefers-reduced-motion` honoured |
| Responsiveness | 390 px and 1440 px designs for every route |
| Cost | $0 hosting; Rhizo at most $0.75; Twilio at most 10 calls; testnet gas only |
| Reproducibility | Idempotent setup scripts; `pnpm doctor` shows the whole on-chain footprint |

## 5. Out of scope (today)
- **Mainnet anything** (D10: no spend). ENS-X1 and MPA-X1 are ❌, with that reason.
- **Some Hedera DeFi ideas:**
  - market making;
  - SaucerSwap limit orders (testnet API 503);
  - Predera news trading (stretch only).
- **Production key custody:** no secure element; 2 of 2 instead of 2 of 3 with paper.
- **A public "call me" button for judges.**

## 6. Acceptance
A requirement is accepted only when its matrix row shows ✅ with a proof link that opens. `pnpm sponsor:check --strict` must exit 0 before the video is recorded.

---

## Appendix A. Verbatim requirement texts (copied 6 Dec 2026; do not edit)

These are the official pages as fetched. The sponsor matrix quotes them line by line.

### A.1 Hedera prizes
Source: https://ethglobal.com/events/agenticmarkets/prizes/hedera

<details><summary>Show the full text</summary>

https://ethglobal.com/events/agenticmarkets/prizes/hedera
ETHGlobal

## Hedera

$15,000

hedera.com

hedera

### About

Hedera stands apart as a leading EVM blockchain through its distinctive developer experience, enabling developers of all backgrounds to leverage familiar tools like Solidity or its JavaScript SDK* to build breakthrough applications.

Linux Foundation Decentralized Trust manages Hedera’s open-source codebase (as Project Hiero) including the hashgraph consensus algorithm which enables 10,000+ TPS, 3s finality, low fees priced in USD, and the highest grade (aBFT) of security. Meanwhile, the Hedera public network is governed by a diverse council of the world’s leading institutions to ensure transparent and fair decision-making.

By empowering the development of applications that solve real-world challenges across DeFi, tokenization, AI, digital identity, and more, Hedera is the trust layer that underpins a decentralized future.

For more information, visit www.hedera.com, or follow us on X at @hedera, Telegram at t.me/hederahashgraph, or Discord at www.hedera.com/discord. The Hedera whitepaper can be found at www.hedera.com/papers.

*Hedera also has SDKs for Java, Python, Rust, Go, and Swift!

### Prizes

♻️ Built on Hedera ⸺ $1,000

### 🆕 This prize is only available to Continuity Track participants →

Split evenly between all qualifying projects

Bringing back a project you have already built on Hedera? This track is for you. We want to see it move forward, not resubmitted.

### Qualification Requirements

- The project must have been built for a previous hackathon or already exist in some form on Hedera.
- Demonstrate substantive new work completed during this event: new features, new Hedera services integrated, or a significant architectural change. Polish and bug fixes alone will not qualify.
- Public GitHub repo with a README that clearly separates what existed before from what is new, ideally with commit history or a diff to back it up.
- Demo video of five minutes or less focused on the new work.

Extra points

- Evidence of real users, traction, or deployment beyond the demo
- Newly integrated Hedera services that were not in the original build
- A clear roadmap for what comes after the hackathon

### Links and Resources

Hedera code snippets

https://github.com/hedera-dev/hedera-code-snippets

Hedera developers code repository

https://docs.hedera.com/solutions/tools/code-repo

Hedera developer tooling

https://hedera.com/developer-tooling/

Hedera developer docs

https://docs.hedera.com/

Start building on Hedera

https://hedera.com/start-building/

💰 Most Profitable Agent ⸺ $7,000

1st place $4,000

2nd place $2,000

3rd place $1,000

An agent that costs money to run is a tool. An agent that earns more than it costs is a business. Build an agent on Hedera that pays its own way. It should earn from real counterparties, pay for its own inference, data and compute, and keep running without you topping it up. The agent with the healthiest books wins.

Ideas to get you started:

- Service agent. Sells inference, research or data behind x402 and pays its own model costs from the earnings.
- Subcontracting agent. Takes on a job, hires other agents for parts of it, and keeps the margin.
- Market agent. Makes markets in HTS tokens and funds itself from the spread.
- Adaptive agent. Raises prices, cuts spending or shuts down gracefully as its balance changes.

### Qualification Requirements

- An agent with its own Hedera account that both earns and spends. It must receive at least one payment for work done and pay for at least one of its own inputs.
- A revenue and cost ledger covering the demo period, with transactions viewable on HashScan.
- Revenue must come from counterparties other than the builder. Payments from your own wallets do not count.
- Public GitHub repo with a README covering setup, architecture and the economic model.
- Demo video of five minutes or less showing the agent earning and spending.

Extra points

- Running on mainnet with real revenue, however small
- Earning from other teams' agents during the hackathon
- Revenue and cost ledger published on HCS
- Discoverable by other agents through UCP or a directory
- On-chain agent identity using ERC-8004 or HCS-14

### Links and Resources

https://hedera.com/discord

Scaffold HBAR starter templates

https://docs.hedera.com/solutions/tools/scaffold-hbar

Hedera Skills

https://github.com/hedera-dev/hedera-skills

Hedera developer docs

https://docs.hedera.com/

Hedera Agent Kit

https://github.com/hashgraph/hedera-agent-kit-js

Blocky402 facilitator

https://blocky402.com/

🧠 Smartest DeFi Agent ⸺ $7,000

1st place $4,000

2nd place $2,000

3rd place $1,000

Most DeFi apps follow rules. We want ones that make decisions. Build an AI agent that thinks for itself on Hedera. It might trade a prediction market on breaking news, move limit orders as the market shifts, or step in before a leveraged position gets liquidated. Build your own protocol, plug into an existing one, or start from one of the templates below. We're judging how smart and useful your agent is, not how much it makes. That's what Most Profitable Agent is for. Ideas to get you started:

Ideas to get you started:

- News trader. Reads the headlines and trades YES and NO positions on a prediction market.
- Liquidation guardian. Watches leveraged positions and tops up collateral before liquidation hits.
- Smart DCA. A recurring buy that sizes each purchase based on price and volatility. Order manager. Places, moves and cancels limit orders on SaucerSwap as conditions change.
- Treasury agent. Proposes moves for a multisig to approve, then executes them once signed.

### Qualification Requirements

- An AI agent that decides on and executes at least one DeFi action on Hedera testnet or mainnet, such as a trade, order, deposit, repayment or vote.
- Public GitHub repo with a README covering setup, architecture and how the agent makes its decisions.
- Demo video of five minutes or less showing the agent making a decision and acting on it.

Extra points

- Reacts to live data such as oracle prices, news or onchain events
- Guardrails like spending limits or human approval for large moves
- Useful decision audit trail on HCS
- Multiple agents coordinating or competing
- Pays for its own data via x402
- On-chain agent identity using ERC-8004 or HCS-14

</details>

### A.2 ENS prizes
Source: https://ethglobal.com/events/agenticmarkets/prizes/ens

<details><summary>Show the full text</summary>

https://ethglobal.com/events/agenticmarkets/prizes/ens
ETHGlobal

## ENS

$5,000

ens.domains

### About

ENS is the universal pointer for anything on the internet. It turns wallet addresses into human-readable names like yourname.eth: a portable, onchain profile that works across every app, chain, and wallet.

Developers use ENS to replace raw addresses with real identities, build decentralized websites, and create scalable subname ecosystems. As AI agents become first-class onchain actors, ENS is how you give them a name, a reputation, and a place to be found.

### Prizes

🤖 Best Integration of AI Agents with ENSv2 ⸺ $5,000

🥇

1st place $2,000

🥈

2nd place $1,500

🥉

3rd place $1,000

4th place $500

AI agents need persistent, human-readable identities too, especially agents that pay for themselves, trade onchain, and talk to each other. Build a functional project where ENSv2 gives your agents a name others can find, verify, and pay. Manage your agent fleet as a subtree of your namespace: spawn new agents under it, or let an evolutionary loop prune the weak ones and regrow the fleet. Use Enhanced Access Control to delegate the rights to edit specific records of your name to an agent, or let agents share them with each other. Publish what an agent does and how to reach it over MCP or A2A, link its name to its entry in an onchain agent registry, list the accounts it operates with each account’s signed consent, and declare which assets and chains it prefers to be paid in.

### Qualification Requirements

It should be obvious how ENS improves your agent's identity or discoverability, not just a cosmetic add-on. Your agents' names must be registered on Sepolia or Mainnet and resolve, with bonus points for Mainnet. Demo must be functional (no hard-coded values). Submit with a link to a working live demo, as a video alone won't qualify.

### Links and Resources

↗

Agent Text Records

https://docs.ens.domains/ensip/26

ENS Name Owned Accounts

https://docs.ens.domains/ensip/28

https://docs.ens.domains/ensip/31

ENSv2 docs

https://docs.ens.domains/ensv2/overview

Agent-native CLI

https://github.com/ensdomains/ens-cli

Building with AI

https://docs.ens.domains/building-with-ai/

</details>

### A.3 ParticleCS / Bloxchain prizes
Source: https://ethglobal.com/events/agenticmarkets/prizes/particlecs

<details><summary>Show the full text</summary>

https://ethglobal.com/events/agenticmarkets/prizes/particlecs
ETHGlobal

## ParticleCS

$1,750

### About

Bloxchain Protocol (by Particle CS) provides programmable governed accounts with on-chain guardrails for agents and teams: who may act, which contracts and actions are allowed, and what must wait for review before settlement.

Using open-source contracts (@bloxchain/contracts) and the TypeScript SDK (@bloxchain/sdk), builders can deploy non-custodial smart accounts and enforce runtime execution rules directly on-chain, compatible with any wallet or agent stack.

### Prizes

🛡️ Best Governed Agentic App with Bloxchain Protocol ⸺ $1,750

🥇

1st place $1,000

🥈

2nd place $500

🥉

3rd place $250

Several actors. One or many Accounts. Rules enforced on-chain.

Go beyond a single bot holding one key or off-chain checks that can be bypassed. Build an agentic application on Bloxchain Protocol where agents, automated systems, or humans share authority under on-chain guardrails.

Directions to explore:

- Multi-actor Accounts: Split permissions across agents, automated checks, or humans so no single key holds unchecked control.
- Coordinated Account fleets: Multiple governed Accounts working together across treasuries, markets, or autonomous services.
- Review-before-settle flows: Routine operations run under pre-approved rules while sensitive actions wait on hold to be reviewed, approved, or cancelled.
- Composable stacks: Pair Bloxchain's on-chain guardrails with DeFi protocols, agent identity, payment rails.

Extending an Account contract is optional and not required to win.

### Qualification Requirements

- Build with the latest public @bloxchain/contracts and @bloxchain/sdk using the current official deployment addresses
- Deploy on any officially supported network with at least one governed Account
- Submit a public GitHub repo (setup, architecture, and explorer/tx links) and a 2–4 minute demo video showing both an allowed and a rejected action enforced on-chain
- Include a root-level `FEEDBACK.md` in that repository, complete the Bloxchain Builder Feedback Form with your repo URL and the link to that file, and note Form completion in your submission write-up

https://forms.gle/DKkTisEkeEeh7nay7

https://bloxchain.app

Bloxchain Developer Docs

https://docs.bloxchain.app/developers

Bloxchain Protocol GitHub

https://github.com/PracticalParticle/Bloxchain-Protocol

Official Deployed Addresses

https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json

@bloxchain/sdk (npm)

https://www.npmjs.com/package/@bloxchain/sdk

https://www.npmjs.com/package/@bloxchain/contracts

</details>

### A.4 ETHGlobal event details
Source: https://ethglobal.com/events/agenticmarkets/info/details

<details><summary>Show the full text</summary>

https://ethglobal.com/events/agenticmarkets/info/details
ETHGlobal | Agentic Markets

Feel free to shoot us an email (hello@ethglobal.com) or ping us on Discord!

## 🔍 Key Information

The final stretch of the hackathon involves submitting your project and presenting it to the judges. Here's everything you need to know to ensure a smooth process and give your project the best chance at success.

📅 Submission Deadline: All projects must be submitted by Sunday, December 6th 2026 at 12:00 pm EST. Late submissions won't be accepted, so be sure to plan ahead!

🔗 How to Submit: Head over to your Hacker Dashboard to submit your project. You'll fill out the form with essential details like your project title, description, and a link to your repository.

🎥 Demo Video: You are required to submit a 2-4 minute demo video showcasing your project. This video will be featured on the ETHGlobal Showcase, so take your time making it clear and informative.

💰 Partner Prizes: On the last step of the submission form, you can select up to 3 Partner Prizes to apply for. If a partner has multiple tracks, you can be eligible for all of them while only counting as 1 Partner Prize. Please ensure to select these prizes carefully as it is the only way for partners to assess your project.

## 🚨 Important Rules

Start Fresh (Classic Track): If you're entering the Classic "From Scratch" track, all work on your project must begin after the hackathon officially starts. Any prior project-specific code, designs, or assets are not allowed unless they're from public libraries or starter kits. Projects built before the event may still participate but won't qualify for partner prizes or the Finalist category.

Continuity Tracks (Extend Open Source / Ship a Feature): If you've selected a Continuity track, you may build on an existing codebase according to that track's rules. Continuity submissions must clearly document pre-existing work and include new features or functionality developed during the hackathon; eligibility for partner prizes may vary by event and partner.

Version Control: Use version control to track your code during the event. Submissions with large single commits or missing histories may be disqualified, as it's important to show your progress throughout the hackathon.

Open Source Libraries & Boilerplates: You're welcome to use open-source libraries and starter kits to kickstart your project, but be transparent.

Include Everything: Your submission should include a GitHub Repo, Figma files, or equivalent, proving the work was done during the hackathon. Clearly distinguish between what's new and what's reused.

## 🤖 Use of AI Tools

The use of AI tools (e.g., ChatGPT, Claude Code, GitHub Copilot, Cursor, etc.) is generally permitted, but with the following guidelines to ensure transparency and integrity:

Attribution: Clearly document in your submission where and how AI tools were used in the project. This includes specifying which parts of the code, specific files, or assets were generated or assisted by AI.

Involvement: AI tools should be used to assist your development process, not to create the entire project. Submissions that rely entirely on AI without meaningful contributions from team members may not be eligible for partner prizes or finalist consideration.

Spec-Driven Development: Using spec-driven workflows (e.g., OpenSpec, Kiro, spec-kit) is permitted. If you use one, you must include all spec files, prompts, and planning artifacts in your submission repository. Judges need to see the full picture of how you directed the AI, not just the generated output.

## 🚀 Submitting Your Project

When you're ready to submit, you have two options:

1. Finalist and Partner Prizes

Opting for this will require you to present your project to judges in the Finalist judging session. Partners will be judging your project asynchronously. There is no action required from you here.

2. Partner Prizes Only

You can select up to 3 Partner Prizes during submission. For each partner prize, you'll need to explain how you've used or integrated their tools, provide feedback, and share relevant comments. Partners will be judging your project asynchronously. There is no action required from you here.

## 🏅 Attending Judging Sessions

Once you've submitted your project, information about your Finalist judging session will appear on your Hacker Dashboard. Here's what to expect:

- If you're selected for final judging, on judging day, you'll be sent to the green room and then to your official judging room where you'll present your project to the judges.
- Each team has 7 minutes to present: 4 minutes for the demo, followed by 3 minutes for Q&A with the judges.

### Common Questions to Prepare For:

- What inspired your project?
- What tools did you use, and why?
- What challenges did you solve, and how?

## ⚖️ Judging Criteria

Judges will evaluate your project based on five categories:

1. Technicality: How complex is the problem you're addressing, and how sophisticated is your solution?
2. Originality: Is your project introducing a new idea or creatively solving an existing problem?
3. Practicality: How complete and functional is your project? Could it be used by its target audience today?
4. Usability (UI/UX/DX): How intuitive is your project? Have you made it easy for users to interact with your solution?
5. WOW Factor: Does your project leave a lasting impression? This is the catch-all for anything unique or impressive that may not fit into the other categories.

#### 🚨 Disclaimer for Async events on Live Judging

For most async events, there are two rounds of judging. The first round is asynchronous, and the second round is live judging at the event. The judging criteria for both rounds is the same and the first round of async judging is used to screen projects. Typically, only the top 20% of projects advance to the live judging session.

The first round of judging has no impact on your project's eligibility for partner prizes and partners do not have access to the results of the first round of judging. At most async events, the majority of prizes are paid out to projects that do not advance to the live judging. So, even if you don't advance in one, you might still succeed in the other!

## 🎬 Tips for a Great Demo Video

Your demo video is a key part of showcasing your project. Make sure it meets the following guidelines:

- Must be between 2 and 4 minutes: Videos under 2 minutes or over 4 minutes will be automatically rejected during upload. Aim for a clear, focused demo.
- Don't rush: Speak clearly and at a pace that's easy to follow.
- Avoid background noise and echo: A good microphone or choosing a room with better acoustics will make a big difference.
- Keep introductions short: You don't need to spend more than 20 seconds on your backstory.
- Show your project in action and skip any unnecessary waiting (The video can be edited to remove any unnecessary waiting).
- Use slides to summarize key points: no more than 4 bullet points per slide.

Common mistakes to avoid in your demo video

We see a lot of these mistakes during submissions, which can require a team to re-submit their video in order to qualify for judging. Please be mindful of these common issues if you'd like to be considered for prizes. If we see one or more of these items on your submission, you will be asked to re-submit the video.

1. 🚨 DO NOT export the video in any resolution less than 720p (Upload will fail if the video is less than 720p)
2. 🚨 DO NOT exceed the 4-minute submission length (Upload will fail if the video is over 4 minutes)
3. 🚨 DO NOT speed up the video to fit under the time limit
4. 🚨 DO NOT play music with text on the video describing your project (instead of talking)
5. 🚨 DO NOT use mobile phones to record the video submission
6. 🚨 DO NOT use a text to speech synthesizer / AI Voiceover

</details>

### A.5 ETHGlobal rules
Source: ETHGlobal global rules (linked from the event page)

<details><summary>Show the full text</summary>

https://ethglobal.com/rules
ETHGlobal | Code of Conduct

# Rules & Code of Conduct

ETHGlobal events are community hackathons intended for collaboration and learning in the student community. We value the participation of each member of the student community and want all attendees to have an enjoyable and fulfilling experience. Accordingly, all attendees are expected to show respect and courtesy to other attendees throughout the hackathon. To make clear what is expected, all attendees and speakers at this hackathon are required to conform to the following Code of Conduct. Organizers will enforce this code throughout the event.

## The Code

Harassment includes but is not limited to offensive verbal comments, hacks, or other online activity related to gender, sexual orientation, physical or mental ability, age, socioeconomic status, ethnicity, physical appearance, race, religion, sexual images, deliberate intimidation, stalking, inappropriate physical contact, and unwelcome sexual attention. Participants asked to stop any harassing behavior are expected to comply immediately. If participants fail to comply they will be asked to leave the event. Partners, judges, mentors, volunteers, organizers, ETHGlobal staff and anyone else at the event are also subject to the anti-harassment policy. In particular, attendees should not use sexualized images, activities, or other material both in their hacks and during the event. Booth staff (including volunteers) should not use sexualized clothing/uniforms/costumes, or otherwise create a sexualized environment. Be careful and mindful of the words that you choose. Remember that sexist, racist, and other exclusionary comments and hacks can be offensive to those around you. If a participant engages in behavior that violates this code of conduct, the hackathon organizers will take any action they deem appropriate, including warning the offender or expulsion from the event. If you feel uncomfortable or think there may be a potential violation of the code of conduct, please report it immediately to one of the event organizers or by emailing us at incidents@ethglobal.com. All reporters have the right to remain anonymous.

## Staking

Attendees are required to stake cryptocurrency to confirm their spot to participate in each event. Staking your spot is a proxy for ETHGlobal to get a more reliable count of attendees as many elements of our events require synchronous coordination and planning at scale and also serves a great incentive to get people committed to seeing the hackathon through. If you need to chat to us about anything regarding your stake - feel free to reach out to any member from the ETHGlobal team. Staking refunds are only applicable to hackathons.

 Stakes are returned to attendees as long as they meet the following minimum requirements: You must submit your hack before the submission deadline. Partial or incomplete hacks are still eligible for stake being returned. You must officially check-in and be physically present at the venue to participate if said event is happening in-person.

## Wristband policy

At in-person events, attendees will be given a wristband to wear for the duration of the event. This wristband is required to be worn at all times during the event. 

If for any reason you need to break your wristband, you can bring the broken wristband to the registration desk for a replacement. In the event you are unable to locate your wristband (including a broken band) and require a new band to be issued, ETHGlobal reserves the right to slash your stake or charge a fee to allow you to re-enter the venue

## Event Rules & Conditions

The following rules & conditions apply to each ETHGlobal event ("The Event")

If you are under the age of 18, you must obtain consent from your parent or guardian to participate in our events and your parent or guardian is required to agree to these conditions - an agreement signed by your parent or guardian must be submitted separately before attending The Event. You acknowledge that, even as a minor, you must read and understand the content of this Agreement, and that you have the capacity and intend to be bound by the terms of this Agreement.

You must comply with all facility and equipment rules and requirements during your participation in The Event, including all safety instructions and requirements. You are not to take unreasonable risks while using the facilities where The Event is located, including causing any other person using such facilities an unreasonable risk of harm

You assume full responsibility for any damage or injury caused by you in your participation in The Event (whether to persons or property, and whether to yourself or others) and release ETHGlobal, The Event, all partners of The Event, The Event volunteers, The Event staff, guests of The Event and all other participants in The Event (collectively, the “Releasees”) from any liability therefore. YOU ARE AWARE THAT YOUR PARTICIPATION IN The Event IS SOLELY AT YOUR OWN RISK, AND THAT THE RELEASE HEREIN IS INTENDED TO REFLECT THAT UNDERSTANDING.

You (and your team) will own any developments made by you during The Event, and all right, title and interest in those developments, including the intellectual property rights therein, shall belong to you. However, you acknowledge that during the course of The Event, you may obtain access to products, developments, information and other materials belonging to other participants of The Event, the partners of The Event and/or other third parties (“Third Party Materials”), and that nothing in this Agreement is deemed to transfer any ownership, right, title or interest in such Third Party Materials to you. Your only rights to the Third Party Materials shall be those expressly granted to you by the owner(s) of the Third Party Materials. Specifically, any APIs or other software provided to you by partners of The Event are subject to the subscription terms and software licenses associated with such APIs or other software.

You acknowledge that The Event is intended to be an event where ideas are shared freely, and therefore acknowledge that any information that you share with other participants of The Event, the partners of The Event and/or other third parties during The Event is solely at your discretion and risk. If you wish to protect your information, it is solely your responsibility to implement confidentiality and security measures with respect to the persons to whom you are disclosing your information. None of the Releasees shall have any responsibility under this Agreement or by virtue of their participation in The Event with respect to your information.

You acknowledge that the organizers and partners of The Event, including ETHGlobal (collectively, the “Organizers”) will be recording The Event event on video, photographs, audio recording and other media, and therefore agree that:

1. The Organizers have the unrestricted right to use your likeness, image, voice, opinions, and appearance, and also any images of your projects, developments, materials and belongings made at or brought to The Event, captured through video, photographs or other media during The Event for the express purpose of creating promotional material (the “Images”), for the purposes of use in websites, promotional materials, publications and other media of any of the Organizers, whether in print or electronically (the “Materials”). The foregoing right includes permission to copyright, use, re-use, publish, and republish Images in which you may be included, intact or in part, composite or distorted in character or form, without restriction as to changes or transformations, in conjunction with your own or a fictitious name, reproduction in color or otherwise, made through any and all media now or hereafter known;
2. The Organizers shall solely own the Materials in which you or your Images, in whole or in part, may appear, including copyright interests, and you have no ownership rights therein;
3. You give all clearances, copyright and otherwise, for use of your Images, and waive any moral rights that you may have in the Materials in which you or your Images may appear. The rights granted to the Hackathon Organizers herein are perpetual and worldwide. For greater certainty, your Images may continue to be used after the completion of The Event;
4. You relinquish any right that you may have to examine or approve the Materials in which you or your Images may appear or the use to which they may be applied; and
5. You hereby release, discharge and agree to save harmless each and all of the Organizers from any liability by virtue of any blurring, distortion, alteration, optical illusion, or use in composite form of the Images whether intentional or otherwise, that may occur or be produced in the recording of the Images or in any subsequent processing thereof, as well as any publication thereof, including without limitation any claims for libel or invasion of privacy.

You agree that in some cases the Organizers may share your registration details, LinkedIn/Github profiles, details of your Hackathon product, and other information obtained from you in the course of, or relating to, The Event with the partners of The Event, and acknowledge that such partners of The Event may contact you during and after The Event. By agreeing to this document and/or participating in The Event, you are providing your express consent to communications by the Organizers and partners (including e-mail communications, both marketing and informational) respecting the products and services of the Organizers and partners, and future events.

You acknowledge that alcohol, drugs or weapons of any kind shall not be present or consumed during any official ETHGlobal event, with the exception for the alcohol served by us during The Event closing party. Participants will act responsibly and should wear their The Event identification badge at all times during the event

For valuable consideration, including permission to take part in The Event, the undersigned on behalf of him/herself, his or her personal representatives, assigns, heirs and next of kin:

hereby covenants not to sue, and releases, waives, and discharges the Releasees, their owners, officers, agents, affiliates, employees, volunteers, and/or any other person or entity in any way associated with The Event, from liability for any injury to the person or property or death of the undersigned arising out of or related to use of the premises, equipment, or other facilities of the Releasees, whether caused by an act of negligence of the Releasees or otherwise; and

hereby assumes full responsibility for any risk of bodily injury, death or property damage arising out of or related to their participation in The Event, whether occurring to the undersigned or to any other person or entity for whom the undersigned is responsible or with whom the undersigned is associated, and whether caused by an act of negligence of the Releasees or otherwise. The foregoing release includes, but is not limited to, any occurrences of personal injury, illness (food-borne or otherwise), and loss of belongings, whether by theft or otherwise. The undersigned further agrees that this instrument (the terms of which collectively are referred to as the Agreement) is intended to be as broad and inclusive as is permitted by the laws of the State of California and that if any portion thereof is held invalid, that portion shall be invalid only to the extent required by law, and the balance shall, notwithstanding, continue in full force and effect.

## Rules on Pre-existing Work

Different tracks have different rules about pre-existing work. If you're participating in the Classic "From Scratch" track, you must begin your project when hacking officially begins at event kick-off. Pre-existing project-specific code, designs, or assets are not allowed for Classic track submissions.

If you've selected a Continuity track (for example, "Extend Open Source" or "Ship a Feature"), you may build on an existing codebase according to the rules of that track. Continuity-track submissions must clearly document what work existed before the hackathon and must include substantive new features, improvements, or functionality developed during the event. All new parts of extending an existing project must remain open source.

In all cases, you must disclose any pre-existing work in writing to the ETHGlobal team and include full details in your submission (repo history, video, and description). If, upon inspection (during or after the event), a submission contains undisclosed pre-existing work or materially misrepresents what was built during the hackathon, the project may be disqualified, prizes revoked, and the team may be banned from future events.

Note: If you are not participating on an approved Continuity track, using pre-existing project-specific work will make your submission ineligible for Partner prizes and the Finalist category. For Continuity-track submissions, eligibility for specific partner prizes may vary — check the event and partner rules.

In order to ensure that no pre-existing work makes its way into the submission, you must also use version control for your code throughout the course of the event. Any repositories with single commits of large files without proper history will be default assumed to be unqualified unless proven otherwise.

Historically, projects that use a majority of pre-existing work do not score as high in the judging as projects which present wholly new and novel approaches - the goal of our hackathons is to create interesting experiments.

## Media Policy

The following terms and conditions apply to any individual that is attending our in-person events.

#### Photography, Audio & Video Recording

By attending the ETHGlobal you acknowledge and agree that the event (or any part of it) may be photographed or recorded by us or our partners. You agree to permit us, or any third party licensed by us, to use, distribute, broadcast, or otherwise globally disseminate your likeness, name, voice and words in perpetuity in television, radio, film, newspapers, magazines and other media now available and hereafter developed, both before, during and any time after the Conference, and in any form, without any further approval from you or any payment to you. This grant includes, but is not limited to, the right to edit the media, the right to use the media (alone or together with other information), and the right to allow others to use or distribute the media.

ETHGlobal Inc. takes the privacy of its attendees seriously and as such we are taking certain measures in an attempt to maintain the individual privacy needs of our attendees. If you would like to opt-out, to be captured within any form of Media, we will ask you to sign an opt-out form on-site at the event and we will ensure that ETHGlobal and our partners respectfully is aware.

Additionally, ETHGlobal Inc. cannot take any responsibility for photographs, video and audio recordings taken by other attendees of the event. If you have any questions regarding this policy, please feel free to reach out to us at hello@ethglobal.com

</details>
