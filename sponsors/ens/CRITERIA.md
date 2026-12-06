# ENS: criteria, one row at a time

Prize: "Best Integration of AI Agents with ENSv2". Network: Sepolia ENSv2, parent name `bunkerdesk.eth`. Updated 6 Dec 2026, about 15:30 IST.

Status legend: ✅ proven (the proof link opens and shows it) · ⏳ in progress or not yet proven (what remains is stated) · 👤 owner action.

Source of the quoted text: `docs/01-product/SPONSOR-MATRIX.md` (copied from the official prize text). Proof links come from `docs/06-proofs/PROOFS.md` and the lane notes. Planned code paths in the original plan are checked against the repo; BUILD.md lists the real files.

## Status at a glance

| ID | Status |
|---|---|
| ENS-Q1 | ✅ |
| ENS-Q2 | ✅ |
| ENS-X1 | ➖ not entered |
| ENS-Q3 | ✅ |
| ENS-Q4 | ✅ |
| ENS-H1 | ✅ |
| ENS-H2 | ✅ |
| ENS-H3 | ✅ |
| ENS-H4 | ✅ |
| ENS-H5 | ✅ |
| ENS-H6 | ✅ |
| ENS-H7 | ✅ |
| ENS-H8 | ✅ |
| ENS-H9 | ✅ |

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

### Best Integration of AI Agents with ENSv2

#### ENS-Q1

- **Criterion (verbatim):** "It should be obvious how ENS improves your agent's identity or discoverability, not just a cosmetic add-on."
- **Status:** ✅
- **How we meet it:** ENS is how buyers find, verify and pay Bunker. It is also where `pq.next` lives. The cold-agent script starts from the name only
- **Code:** `packages/ens/src/resolve/read.ts`, `packages/ens/src/resolve/profile.ts`, `scripts/demo/cold-agent.ts`
- **Proof:** [open](https://sepolia.app.ens.domains/check.bunkerdesk.eth) · [records written (check)](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) · [ENS app: watch](https://sepolia.app.ens.domains/watch.bunkerdesk.eth)

#### ENS-Q2

- **Criterion (verbatim):** "Your agents' names must be registered on Sepolia or Mainnet and resolve, with bonus points for Mainnet."
- **Status:** ✅
- **How we meet it:** Parent on Sepolia ENSv2. Subnames `watch`, `check`, `notary`, `cfo`, `guard`, `key`. Resolve through the Universal Resolver
- **Code:** `packages/ens/src/registry/register.ts`
- **Proof:** [open](https://sepolia.etherscan.io/tx/0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b) · [bunkerdesk.eth in the ENS app](https://sepolia.app.ens.domains/bunkerdesk.eth) · [cfo.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x472a005d86c1ef856585cca748ee07971e95edcf0e2cae307c91227521d0196a) · [key.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x8dd3b3d4dd30c85c5c26c4a1bf3125acc3566f14e5947d0aa364fef0b81b832c) · [check.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x042b819ef376e3b9d9ba8aa338045d460e178368b8e2f93e3350db0b6d7344c9) · [guard.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x1617b0f34c12e2b2f5ce2205ab8dc75e227c24a17aca04c6603750f828f380ac) · [watch.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x7060ab96f3e719135d4c499b6def47891eb983533ff9d387db4ae18a59ece49b) · [notary.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x63992f73d9628ace09d51a8c6a8d7ca87692216b9933dd5fb7c447bb9190b982)

#### ENS-X1

- **Criterion (verbatim):** Bonus: Mainnet
- **Status:** 👤 Owner decision; default is no (D10).
- **How we meet it:** Register the parent on mainnet too and point it at the same records. Owner decision. Costs real USDC and gas
- **Code:** `packages/ens/src/registry/register.ts`
- **Proof:** none yet
- **What remains:** Only if the owner says yes.

#### ENS-Q3

- **Criterion (verbatim):** "Demo must be functional (no hard-coded values)."
- **Status:** ✅
- **How we meet it:** Config holds only the parent name. Addresses, endpoints, keys, prices and preferences are read live on every load
- **Code:** `packages/ens/src/resolve/read.ts`, `packages/ens/src/resolve/profile.ts`, `apps/web`
- **Proof:** [open](https://sepolia.app.ens.domains/check.bunkerdesk.eth)

#### ENS-Q4

- **Criterion (verbatim):** "Submit with a link to a working live demo, as a video alone won't qualify."
- **Status:** ✅ `/api/data/ens` is live; the full name page comes with the UI.
- **How we meet it:** Deployed web app. A judge resolves, inspects and runs a free Check with none of our keys. Needs owner OK to deploy
- **Code:** `apps/web`
- **Proof:** [open](https://bunker-delta-two.vercel.app/api/data/ens)

#### ENS-H1

- **Criterion (verbatim):** "a name others can find, verify, and pay"
- **Status:** ✅
- **How we meet it:** Find: ENSIP-26. Verify: ENSIP-25, ENSIP-28, `pq.*`. Pay: ENSIP-31 plus `addr(3030)`
- **Code:** `packages/ens/src/resolve/read.ts`, `packages/ens/src/resolve/profile.ts`
- **Proof:** [open](https://sepolia.app.ens.domains/check.bunkerdesk.eth) · [outside agent's ENS record used by our desk](https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915)

#### ENS-H2

- **Criterion (verbatim):** "Manage your agent fleet as a subtree of your namespace: spawn new agents under it"
- **Status:** ✅
- **How we meet it:** UserRegistry under the parent. The orchestrator holds `ROLE_REGISTRAR` and calls `createSubname`
- **Code:** `packages/ens/src/registry/fleet.ts`
- **Proof:** [open](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae) · [spawn watch-testcustomer.bunkerdesk.eth](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae)

#### ENS-H3

- **Criterion (verbatim):** "or let an evolutionary loop prune the weak ones and regrow the fleet"
- **Status:** ✅
- **How we meet it:** A `watch-<customer>` subname is spawned when an outside agent buys the Watchlist and pruned (`ROLE_UNREGISTER`) when it expires. (The old "no outside buyer for N hours" trigger would never fire.) A drill-compromised identity is regrown from `pq.next`
- **Code:** `packages/ens/src/registry/fleet.ts`
- **Proof:** [open](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b) · [prune](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b) · [regrow on a fresh resolver](https://sepolia.etherscan.io/tx/0xe77347a6d578f40b968a548b64dd03be407681fe1795a01e4b9df1c85acb36de)

#### ENS-H4

- **Criterion (verbatim):** "Use Enhanced Access Control to delegate the rights to edit specific records of your name to an agent"
- **Status:** ✅
- **How we meet it:** `watch`: `threat.level` only. `guard`: `pq.status` and `pq.key` only. Own resolver per agent. Editing `addr` reverts with `EACUnauthorizedAccountRoles`
- **Code:** `packages/ens/src/eac/roles.ts`, `packages/ens/src/eac/forbidden.ts`, `scripts/ens/forbidden-edit.ts`
- **Proof:** [open](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) · [allowed: watch sets threat.level](https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c) · [watch -> pq.next reverted (EACUnauthorizedAccountRoles)](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) · [watch -> addr(60) reverted (EACUnauthorizedAccountRoles)](https://sepolia.etherscan.io/tx/0x95427c407143cc3ed2111d2b1f644e9ced5c3b31d9d5dffc5f95bff1770bdd83)

#### ENS-H5

- **Criterion (verbatim):** "or let agents share them with each other"
- **Status:** ✅
- **How we meet it:** the owner grants a backup watcher the same `threat.level` setter right with `grantSetterRoles`. The backup writes while the primary is down. "Watch passes its role on" is unworkable without root admin, so it was dropped
- **Code:** `packages/ens/src/eac/roles.ts`, `packages/ens/src/eac/forbidden.ts`
- **Proof:** [open](https://sepolia.etherscan.io/tx/0x4a22b5256a8cf5db7a22f9065869e81f6c0cf658ab52b89a4518ca5d93191f3f) · [owner grants the setter](https://sepolia.etherscan.io/tx/0xfd2d63a51be3a2b34da36eca6dd5df769396bc1d50e6eb6fe47bd73b86b6e07f) · [watch-backup writes threat.level](https://sepolia.etherscan.io/tx/0x4a22b5256a8cf5db7a22f9065869e81f6c0cf658ab52b89a4518ca5d93191f3f)

#### ENS-H6

- **Criterion (verbatim):** "Publish what an agent does and how to reach it over MCP or A2A"
- **Status:** ✅
- **How we meet it:** `agent-context`, `agent-endpoint[mcp]` (check, threat, notary), `agent-endpoint[a2a]` (agent card), `agent-endpoint[web]`
- **Code:** `packages/ens/src/records/bunker.ts`
- **Proof:** [open](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) · [cfo.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0x83c0df89bb1637eac8290013240d9d7532006ae3dbc5db6621b89cbf44a0b8ab) · [key.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0xb908016c3772fe47dc9c50675176af17afe13546ab3c21c13b6f5ae4f96b47e7) · [check.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) · [guard.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0xe2cfa8fa99043dfd6aa9ed45280e20561802b7bf74d4a42a7ca42dd428ad891e) · [watch.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0xcbe0a5c571aacf220d5dee2164850d2ba1ecbef120af7306c49d2aa7738a3e03) · [notary.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0x2d4690903b8c62638c358f87f554500e963d023c3b05807c6bfd09b2aa8ae2f6)

#### ENS-H7

- **Criterion (verbatim):** "link its name to its entry in an onchain agent registry"
- **Status:** ✅
- **How we meet it:** `agent-registration[<ERC-7930 registry>][<agentId>]` = `"1"`, pointing at ERC-8004 on Hedera testnet. Sepolia is the fallback. The app checks both directions
- **Code:** `packages/ens/src/records/erc7930.ts`
- **Proof:** [open](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) · [ENSIP-25 text on check](https://sepolia.etherscan.io/tx/0xc3cb592ec3802234c119aaf60bfa4fa45f9faf23cf28687d2708a1e60a408856) · [cfo registration (agentId 503)](https://hashscan.io/testnet/transaction/0x1d0e13b84f918adc20989261a65a3b0d73c794752657a1df78f330b376efeaee) · [guard registration (agentId 504)](https://hashscan.io/testnet/transaction/0xada2a106dcb47336851b09e0cd7466e3cb9229ad9c88d58496567cb495e36ff1) · [watch registration (agentId 502)](https://hashscan.io/testnet/transaction/0x1f0149b2051c070d613a64ad56e4e2dee23bb3e818683b15ebd979560b964829)

#### ENS-H8

- **Criterion (verbatim):** "list the accounts it operates with each account's signed consent"
- **Status:** ✅
- **How we meet it:** `accounts[<chainId>]` plus an EIP-712 consent per account. The Bloxchain vault is a contract: listed only if it answers ERC-1271 [UNVERIFIED], else FEEDBACK says so
- **Code:** `packages/ens/src/consent/consent.ts`
- **Proof:** [open](https://sepolia.etherscan.io/tx/0xffff512ff3870d735b429e70b770eed97a9db9c5b07bd342d5ad1b5e10ced894) · [watch consents](https://sepolia.etherscan.io/tx/0x6b7241f169167e1abe5f107703c605411f8f1bae6a02951bcfd0bce2b6cb40a4) · [notary consents](https://sepolia.etherscan.io/tx/0xbafea55de11b2b84cc4d06c89c195153f3958c6f6d8d089a64195900cd4381f1) · [cfo consents](https://sepolia.etherscan.io/tx/0xa7af49353a98fdfff3c4b6e1abcdb2a407f1a90b2197c6cf5cd43729fd6f3e53) · [guard consents](https://sepolia.etherscan.io/tx/0xce9e70f542c828fc84ef5e3f91ddb2794ba9c1086af5fb80ce21f36772a35fae)

#### ENS-H9

- **Criterion (verbatim):** "declare which assets and chains it prefers to be paid in"
- **Status:** ✅
- **How we meet it:** `payment-preference`: USDC on Hedera, then HBAR, then USDC on Base Sepolia. Our buyer client reads it before paying. Hedera encoding is [VERIFY]
- **Code:** `packages/ens/src/records/payment.ts`
- **Proof:** [open](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) · [notary payment-preference](https://sepolia.etherscan.io/tx/0x2d4690903b8c62638c358f87f554500e963d023c3b05807c6bfd09b2aa8ae2f6)

