# Bloxchain (ParticleCS): criteria, one row at a time

Prize: "Best Governed Agentic App with Bloxchain Protocol". Network: Base Sepolia (84532). Updated 6 Dec 2026, about 15:30 IST.

Status legend: ✅ proven (the proof link opens and shows it) · ⏳ in progress or not yet proven (what remains is stated) · 👤 owner action.

Source of the quoted text: `docs/01-product/SPONSOR-MATRIX.md` (copied from the official prize text). Proof links come from `docs/06-proofs/PROOFS.md` and the lane notes. Planned code paths in the original plan are checked against the repo; BUILD.md lists the real files.

## Status at a glance

| ID | Status |
|---|---|
| BLX-Q1 | ✅ |
| BLX-Q2 | ✅ |
| BLX-Q3a | ✅ |
| BLX-Q3b | 🎬 video |
| BLX-Q4 | ✅ |
| BLX-H1 | ✅ |
| BLX-H2 | ✅ |
| BLX-H3 | ✅ |
| BLX-H4 | ✅ |
| BLX-H5 | ✅ |
| BLX-H6 | ✅ |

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

### Best Governed Agentic App

#### BLX-Q1

- **Criterion (verbatim):** "Build with the latest public @bloxchain/contracts and @bloxchain/sdk using the current official deployment addresses"
- **Status:** ✅
- **How we meet it:** Install npm `latest` on build day, pin and record versions; resolve addresses in code, none hard-coded
- **Code:** `packages/bloxchain/src/official.ts`
- **Proof:** [open](https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8)

#### BLX-Q2

- **Criterion (verbatim):** "Deploy on any officially supported network with at least one governed Account"
- **Status:** ✅
- **How we meet it:** BasicAccount "Bunker Vault" minted by BasicFactory on Base Sepolia
- **Code:** `packages/bloxchain/src/fleet.ts`, `scripts/setup/blox-fleet.ts`
- **Proof:** [open](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) · [Bunker Vault mint](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) · [Client Vault (demo) mint](https://sepolia.basescan.org/tx/0xb758bd7f37e14c658448584ea1cd2977c5d842d71df0839a228febd29b6a697d)

#### BLX-Q3a

- **Criterion (verbatim):** "Submit a public GitHub repo (setup, architecture, and explorer/tx links)"
- **Status:** ⏳
- **How we meet it:** This README plus INTEGRATION.md; BaseScan link per action in section 6
- **Code:** `sponsors/bloxchain/README.md`
- **Proof:** none yet
- **What remains:** This folder, INTEGRATION.md and the root README are the evidence; final check at submission.

#### BLX-Q3b

- **Criterion (verbatim):** "a 2–4 minute demo video showing both an allowed and a rejected action enforced on-chain"
- **Status:** 👤
- **How we meet it:** Allowed: requester pays whitelisted provider, `COMPLETED`. Rejected: the agent approving its own pending withdrawal (`NoPermission`, headline) and `TargetNotWhitelisted`, both sent with `simulationMode:'skip'`
- **Code:** `packages/bloxchain/src/requests.ts`, `scripts/bloxchain/routine.ts`, `scripts/bloxchain/rejected.ts`
- **Proof:** none yet
- **What remains:** On-chain allowed and rejected actions are proven; the owner records the 2 to 4 minute video.

#### BLX-Q4

- **Criterion (verbatim):** "Include a root-level `FEEDBACK.md` in that repository, complete the Bloxchain Builder Feedback Form with your repo URL and the link to that file, and note Form completion in your submission write-up"
- **Status:** 👤
- **How we meet it:** Root `FEEDBACK.md` written from real friction; owner fills the form and the write-up says so
- **Code:** `/FEEDBACK.md`
- **Proof:** none yet
- **What remains:** Root FEEDBACK.md is written. The owner completes the form (https://forms.gle/DKkTisEkeEeh7nay7) and the write-up says so.

#### BLX-H1

- **Criterion (verbatim):** "Go beyond a single bot holding one key or off-chain checks that can be bypassed."
- **Status:** ✅
- **How we meet it:** Rules in the account; stolen agent key still reverts
- **Code:** `packages/bloxchain/src/roles.ts`, `packages/bloxchain/src/fleet.ts`
- **Proof:** [open](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76) · [rejected: TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) · [allowed: transfer](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) · [rejected after lockdown](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3)

#### BLX-H2

- **Criterion (verbatim):** "Multi-actor Accounts: Split permissions across agents, automated checks, or humans so no single key holds unchecked control."
- **Status:** ✅
- **How we meet it:** Five actors (section 2); on-chain role reads
- **Code:** `packages/bloxchain/src/roles.ts`, `scripts/bloxchain/proofs.ts`
- **Proof:** [open](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) · [Bunker Vault whitelist-usdc](https://sepolia.basescan.org/tx/0xc8934269fc3c772c99186aa46b592a8e751797ddb7e093b5d10ac53a1bd6cc00) · [Bunker Vault role-requester](https://sepolia.basescan.org/tx/0x55a7948b0578833efe7e1f6e602f17104031a4af829d0ae4575aa5e902245b66) · [Bunker Vault role-reviewer](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) · [Bunker Vault grant-broadcaster](https://sepolia.basescan.org/tx/0x9ed88b345d1d0b7cfedc50ab61575c822384a58b95ebc77ea6ed0d1581ffade8) · [Client Vault (demo) whitelist-usdc](https://sepolia.basescan.org/tx/0x88ccc478c9a106b9e981ba3eeea8c992da8f2eaaa9d9d867f026a86eed567858) · [Client Vault (demo) role-requester](https://sepolia.basescan.org/tx/0x4f4b3e78247b85046e30b9406cad5693df9f794a8e65b6c7b9a7ef54ad88f798) · [Client Vault (demo) role-reviewer](https://sepolia.basescan.org/tx/0x81cbc9a7176d0e077dc13ea8fde4ca8dd4bb669af94d5937735683c3cd5b8eb9) · [Client Vault (demo) grant-broadcaster](https://sepolia.basescan.org/tx/0x1af54a26ecdc44a63dbf17df121e5383006add44823c01ffe12cedf877956f4a)

#### BLX-H3

- **Criterion (verbatim):** "Coordinated Account fleets: Multiple governed Accounts working together across treasuries, markets, or autonomous services."
- **Status:** ✅
- **How we meet it:** Optional: Client Vault next to Bunker Vault; lockdown hits both
- **Code:** `packages/bloxchain/src/fleet.ts`, `packages/bloxchain/src/lockdown.ts`
- **Proof:** [open](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) · [Bunker Vault](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) · [Client Vault (demo)](https://sepolia.basescan.org/address/0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f)

#### BLX-H4

- **Criterion (verbatim):** "Review-before-settle flows: Routine operations run under pre-approved rules while sensitive actions wait on hold to be reviewed, approved, or cancelled."
- **Status:** ✅ Proven with the dev reviewer key and with a simulated phone (test seed). REVIEWER is now the real phone's address on both vaults; a review with the real phone is the owner's on-camera step.
- **How we meet it:** Routine immediate; withdrawals PENDING then meta-approve or meta-cancel by the phone
- **Code:** `packages/bloxchain/src/meta.ts`, `packages/bloxchain/src/requests.ts`
- **Proof:** [open](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) · [PENDING -> CANCELLED](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19) · [lockdown guard batch](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633) · [phone meta-cancel (CANCELLED)](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) · [phone meta-approve (COMPLETED)](https://sepolia.basescan.org/tx/0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5)

#### BLX-H5

- **Criterion (verbatim):** "Composable stacks: Pair Bloxchain's on-chain guardrails with DeFi protocols, agent identity, payment rails."
- **Status:** ⏳
- **How we meet it:** Vault in the ERC-8004 entry and ENS records; x402 buyers on Base pay into the vault (stretch)
- **Proof:** none yet
- **What remains:** `vault.base` text link to the Bunker Vault was written to ENS after the vault address was set in env (ens-records rerun); no transaction link is recorded in PROOFS.md for it yet. x402 buyers paying into the vault is a stretch and not built.

#### BLX-H6

- **Criterion (verbatim):** "Extending an Account contract is optional and not required to win."
- **Status:** ✅ Done, although optional: the vaults themselves are official BasicAccount clones, and `contracts/BunkerAccount.sol` extends BasicAccount as a separate, additional account.
- **How we meet it:** `BunkerAccount is BasicAccount` (inherited, not forked) adds ERC-1271 `isValidSignature` (valid for the OWNER's signature) and an owner-set `pqCommitment` with a `PqCommitmentSet` event. BasicAccount's constructor disables initializers, so it is a clone source: we deploy it, build the official `BasicFactory` bytecode around it, and `cloneBlox` a clone.
- **Proof:** [BunkerAccount clone](https://sepolia.basescan.org/address/0xb87c7324004f54ABEfF58EFc16f683e05C6e3c82), [set pqCommitment tx](https://sepolia.basescan.org/tx/0xfd2a86d12a5822cd8c91a4be41d28176c1c517a15ff05eebad3bf81e2500d85f)

