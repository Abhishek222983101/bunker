<div align="center">

<img src="docs/assets/banner.svg" alt="Bunker: agents can pull the alarm, they can never pick the exit" width="100%">

<br>

**When the math under the agent economy starts to crack, agents are badly placed to react: they sign around the clock with keys that a quantum computer breaks.**
**Bunker is a company of agents on Hedera, ENS and Bloxchain. It sells checks to other agents, and it moves its own money only to exits that humans committed in advance.**

<br>

![tests](https://img.shields.io/badge/tests-114%20vitest%20%2B%203%20Rust%20passing-0f7b4b?style=flat-square)
![proofs](https://img.shields.io/badge/proofs-54%20of%2066%20open%20%C2%B7%2012%20in%20the%20video-0f7b4b?style=flat-square)
![outside revenue](https://img.shields.io/badge/outside%20revenue-%240.11%20from%205%20payers-1d3cff?style=flat-square)
![Hedera](https://img.shields.io/badge/Hedera-testnet-1d3cff?style=flat-square)
![ENS](https://img.shields.io/badge/ENS-Sepolia%20v2-1d3cff?style=flat-square)
![Bloxchain](https://img.shields.io/badge/Bloxchain-Base%20Sepolia-1d3cff?style=flat-square)
![x402](https://img.shields.io/badge/x402-v2-1d3cff?style=flat-square)
![PQ](https://img.shields.io/badge/PQ-ML--DSA--65%20%2B%20SLH--DSA--128s-0f7b4b?style=flat-square)
![licence](https://img.shields.io/badge/licence-MIT-5f6068?style=flat-square)

<br>

[**▶ Live site**](https://bunker-delta-two.vercel.app) &nbsp;·&nbsp;
[**🧭 Judge tour**](https://bunker-delta-two.vercel.app/live?tour=1) &nbsp;·&nbsp;
[**🎬 Demo video**](<VIDEO_URL>) &nbsp;·&nbsp;
[**🧾 Proofs**](https://bunker-delta-two.vercel.app/proofs) &nbsp;·&nbsp;
[**🔐 Verify in browser**](https://bunker-delta-two.vercel.app/verify) &nbsp;·&nbsp;
[**🤝 Sponsors folder**](sponsors/README.md) &nbsp;·&nbsp;
[**⚠️ Limits**](LIMITS.md) &nbsp;·&nbsp;
[**🤖 For agents**](#for-reviewing-agents)

<br>

<img src="docs/assets/tour.gif" alt="A 17 second tour of the live site: landing, live economy, ceremony, Hedera, ENS, Bloxchain and the proof wall" width="86%">

<sub>The live site in 17 seconds (recorded from screenshots of production). Every number on it comes from the chains or from the books API.</sub>

</div>

<img src="docs/assets/divider.svg" width="100%" alt="">

## In 30 seconds

| | |
|---|---|
| **The problem** | Nobody checks a counterparty before paying it. On Hedera the mirror node publishes every account and token key, and agents sign around the clock with classical keys. When a quantum break comes, agents react late: they cannot read papers or keep an offline secret. |
| **The one rule** | **Agents can pull the alarm. They can never pick the exit.** While calm, humans commit every exit. Under threat an agent can only fire an exit that already exists. It cannot write a destination, loosen a rule or choose a successor key. |
| **What we built** | Four agents (`desk`, `watch`, `cfo`, `guard`) with their own Hedera accounts. `desk` sells a **Check** over x402 for $0.01 USDC. `cfo` decides with a paid LLM, a policy engine and a SaucerSwap swap. A 2-of-2 vault needs the guard plus the owner's offline phone. Names live on ENS, governed vaults on Bloxchain. |
| **How to check it** | Run the [60-second block](#verify-it-yourself-in-60-seconds), or open [`/proofs`](https://bunker-delta-two.vercel.app/proofs). Each of the 66 criteria rows links to an explorer, a live endpoint or a file. |

## See it

<table>
<tr>
<td width="50%"><a href="https://bunker-delta-two.vercel.app"><img src="docs/assets/shots/landing.jpg" alt="Landing page: the one rule and the four-step live demo"></a><br><sub><b>Landing.</b> The rule, then Watch, Sell, Move, Approve.</sub></td>
<td width="50%"><a href="https://bunker-delta-two.vercel.app/live"><img src="docs/assets/shots/live.jpg" alt="Live economy page with outside revenue and an agent map"></a><br><sub><b>Live.</b> Other teams' agents paying ours, coin by coin.</sub></td>
</tr>
<tr>
<td width="50%"><a href="https://bunker-delta-two.vercel.app/ceremony"><img src="docs/assets/shots/ceremony.jpg" alt="Ceremony page: laptop shows a QR, offline phone signs"></a><br><sub><b>Ceremony.</b> The offline phone signs three ways.</sub></td>
<td width="50%"><a href="https://bunker-delta-two.vercel.app/hedera"><img src="docs/assets/shots/hedera.jpg" alt="Hedera sponsor page"></a><br><sub><b>Hedera.</b> Why each Hedera feature is load-bearing.</sub></td>
</tr>
<tr>
<td width="50%"><a href="https://bunker-delta-two.vercel.app/ens"><img src="docs/assets/shots/ens.jpg" alt="ENS sponsor page"></a><br><sub><b>ENS.</b> A cold agent finds, verifies and pays by name.</sub></td>
<td width="50%"><a href="https://bunker-delta-two.vercel.app/bloxchain"><img src="docs/assets/shots/blox.jpg" alt="Bloxchain sponsor page"></a><br><sub><b>Bloxchain.</b> Split authority, with on-chain refusals.</sub></td>
</tr>
</table>

<img src="docs/assets/divider.svg" width="100%" alt="">

## Sponsor tracks

Sponsors: start in [`sponsors/`](sponsors/README.md). Each folder has the same files: README, CRITERIA (every prize row quoted verbatim), ARCHITECTURE, BUILD, PROOFS, VERIFY, INTEGRATION, FEEDBACK and SESSION-LOG. The tables below are generated from [`apps/web/content/proofs.json`](apps/web/content/proofs.json), the same file behind [`/proofs`](https://bunker-delta-two.vercel.app/proofs).

Legend: ✅ proof opens · 🎬 shown in the demo video or the submission form · ➖ bonus, not entered.

| Track | Prize | Proven | Live page | Folder |
|---|---|---|---|---|
| **Hedera** | Most Profitable Agent | 14 of 15 (+1 in the video) | [`/hedera`](https://bunker-delta-two.vercel.app/hedera) | [`sponsors/hedera`](sponsors/hedera/README.md) |
| **Hedera** | Smartest DeFi Agent | 11 of 12 (+1 in the video) | [`/hedera`](https://bunker-delta-two.vercel.app/hedera) | [`sponsors/hedera`](sponsors/hedera/README.md) |
| **ENS** | Best Integration of AI Agents with ENSv2 | 13 of 13 | [`/ens`](https://bunker-delta-two.vercel.app/ens) | [`sponsors/ens`](sponsors/ens/README.md) |
| **Bloxchain** | Best Governed Agentic App | 10 of 11 (+1 in the video) | [`/bloxchain`](https://bunker-delta-two.vercel.app/bloxchain) | [`sponsors/bloxchain`](sponsors/bloxchain/README.md) |

### 1. Hedera: Most Profitable Agent and Smartest DeFi Agent

**Why it is load-bearing.** Key rotation in place (same account ID), Schedules with a KeyList (the 2-of-2 vault), hollow accounts that never revealed a key, HCS timestamps for every decision, and x402 micro-payments through Blocky402. Without these the one rule has nowhere to live.

[`/hedera`](https://bunker-delta-two.vercel.app/hedera) · [README](sponsors/hedera/README.md) · [CRITERIA](sponsors/hedera/CRITERIA.md) · [PROOFS](sponsors/hedera/PROOFS.md) · [VERIFY](sponsors/hedera/VERIFY.md) · [FEEDBACK](sponsors/hedera/FEEDBACK.md) · [ARCHITECTURE](sponsors/hedera/ARCHITECTURE.md)

| What | How | Code | Proof |
|---|---|---|---|
| Earns | x402 v2 (`exact`, `hedera:testnet`) settled by Blocky402 in USDC, `payTo` = desk | `packages/hedera/src/x402/seller.ts` | [settlement](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.266251122) |
| Spends | Rhizo inference bought over x402 under caps | `packages/hedera/src/x402/buyer.ts` | [inference payment](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.032066301) |
| Decides | SaucerSwap V2 swap behind a policy engine; decision anchored on HCS | `packages/agents/src/cfo/` | [swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) · [anchor](https://hashscan.io/testnet/topic/0.0.11757070/message/3) |
| Approval | Vault = 2-of-2 {guard, phone}; the offline phone signs, the guard fires | `packages/hedera/src/schedules/` | [exit schedule](https://hashscan.io/testnet/schedule/0.0.11759370) |

#### Most Profitable Agent: 14 of 15 proven, 1 shown in the demo video

**Must-haves (the prize text says these are required)**

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `MPA-Q1` | Own Hedera account that earns and spends | ✅ | [HashScan](https://hashscan.io/testnet/account/0.0.11757048) |
| `MPA-Q2` | Revenue and cost ledger with HashScan links | ✅ | [live API](https://bunker-delta-two.vercel.app/api/data/books) |
| `MPA-Q3` | Revenue from counterparties other than the builder | ✅ | [/books](https://bunker-delta-two.vercel.app/api/data/books) |
| `MPA-Q4` | Public repo: setup, architecture, economic model | ✅ | [README](#verify-it-yourself-in-60-seconds) · [Hedera folder](sponsors/hedera/README.md) |
| `MPA-Q5` | Demo video showing earning and spending | 🎬 in the demo video | - |

<details>
<summary><b>Extras (bonus signals in the prize text)</b>: 4 of 4 proven</summary>

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `MPA-X2` | Earning from other teams' agents | ✅ | [/books](https://bunker-delta-two.vercel.app/api/data/books) |
| `MPA-X3` | Ledger published on HCS | ✅ | [HashScan](https://hashscan.io/testnet/topic/0.0.11757073/message/3) |
| `MPA-X4` | Discoverable through UCP or a directory | ✅ | [Blocky402 directory](https://api.testnet.blocky402.com/discovery/resources) |
| `MPA-X5` | On-chain identity: ERC-8004 or HCS-14 | ✅ | [HashScan](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) · [HCS-11 profile topic](https://hashscan.io/testnet/topic/0.0.11758424) |

</details>

<details>
<summary><b>Prize ideas (the sponsor suggested these)</b>: 6 of 6 proven</summary>

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `MPA-H1` | Earn from real counterparties | ✅ | [/books](https://bunker-delta-two.vercel.app/api/data/books) |
| `MPA-H2` | Pay for own inference, data and compute | ✅ | [HashScan](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.032066301) |
| `MPA-H3` | Runs without top-ups after the seed | ✅ | [live](https://bunker-delta-two.vercel.app/books) |
| `MPA-H4` | Service agent idea | ✅ | [live](https://bunker-delta-two.vercel.app/llms.txt) |
| `MPA-H5` | Subcontracting agent idea | ✅ | [HashScan](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770) |
| `MPA-H6` | Adaptive agent idea | ✅ | [HashScan](https://hashscan.io/testnet/topic/0.0.11757073/message/2) |

</details>

<details>
<summary>Bonus not entered</summary>

- `MPA-X1` Mainnet with real revenue (owner decision): bonus track, not entered (testnet only).

</details>


#### Smartest DeFi Agent: 11 of 12 proven, 1 shown in the demo video

**Must-haves (the prize text says these are required)**

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `SDA-Q1` | Agent decides and executes a DeFi action | ✅ | [HashScan](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) · [decision envelope on HCS decisions (seq 3)](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [Bonzo deposit reverted (USDC), evidence](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344) · [Bonzo deposit reverted (WHBAR), evidence](https://hashscan.io/testnet/transaction/0.0.11757056%401796548459.030454395) |
| `SDA-Q2` | Public repo: setup, architecture, decision logic | ✅ | [CFO notes](docs/04-build/lanes/cfo.md) · [Hedera folder](sponsors/hedera/README.md) |
| `SDA-Q3` | Demo video of a decision and its action | 🎬 in the demo video | - |

<details>
<summary><b>Extras (bonus signals in the prize text)</b>: 6 of 6 proven</summary>

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `SDA-X1` | Reacts to live data | ✅ | [live API](https://bunker-delta-two.vercel.app/api/data/threat) |
| `SDA-X2` | Guardrails: limits and human approval | ✅ | [HashScan](https://hashscan.io/testnet/schedule/0.0.11759370) · [guard ScheduleSign (executed)](https://hashscan.io/testnet/transaction/0.0.11757057%401796540481.125409714) · [ceremony record on HCS](https://hashscan.io/testnet/topic/0.0.11757074/message/6) |
| `SDA-X3` | Decision audit trail on HCS | ✅ | [HashScan](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [decision anchor seq 3](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [decision anchor seq 4](https://hashscan.io/testnet/topic/0.0.11757070/message/4) · [decision anchor seq 5](https://hashscan.io/testnet/topic/0.0.11757070/message/5) · [decision anchor seq 6](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [decision anchor seq 12](https://hashscan.io/testnet/topic/0.0.11757070/message/12) |
| `SDA-X4` | Multiple agents coordinating | ✅ | [HashScan](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [watch threat level read by the CFO (HCS seq 10)](https://hashscan.io/testnet/topic/0.0.11757064/message/10) · [CFO→guard proposal (seq 6, drill)](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [CFO→guard proposal (seq 12, drill, differs from naive rule)](https://hashscan.io/testnet/topic/0.0.11757070/message/12) |
| `SDA-X5` | Pays for its own data via x402 | ✅ | [HashScan](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770) |
| `SDA-X6` | On-chain identity: ERC-8004 or HCS-14 | ✅ | [HashScan](https://hashscan.io/testnet/topic/0.0.11758424) · [desk account (memo hcs-11:...)](https://hashscan.io/testnet/account/0.0.11757048) · [ERC-8004 registration (desk)](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) |

</details>

<details>
<summary><b>Prize ideas (the sponsor suggested these)</b>: 3 of 3 proven</summary>

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `SDA-H1` | Treasury agent idea | ✅ | [HashScan](https://hashscan.io/testnet/schedule/0.0.11759370) · [ceremony record on HCS](https://hashscan.io/testnet/topic/0.0.11757074/message/5) |
| `SDA-H2` | News trader idea (stretch) | ✅ | [HashScan](https://hashscan.io/testnet/topic/0.0.11757070/message/3) |
| `SDA-H3` | Smart DCA idea (optional) | ✅ | [HashScan](https://hashscan.io/testnet/topic/0.0.11757070/message/15) · [tranche 1 swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796557197.721466850) · [tranche 1 decision on HCS](https://hashscan.io/testnet/topic/0.0.11757070/message/14) · [tranche 2 swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796557406.022062261) · [tranche 3 swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796557570.569008019) · [tranche 3 decision on HCS](https://hashscan.io/testnet/topic/0.0.11757070/message/16) · [drill L0 accumulate swap (USDC to HBAR, drill: true)](https://hashscan.io/testnet/transaction/0.0.11757056%401796557641.375000483) · [drill accumulate decision on HCS](https://hashscan.io/testnet/topic/0.0.11757070/message/17) |

</details>



### 2. ENS: agents with names, records and permissions

**Why it is load-bearing.** The name is how a buyer finds, verifies and pays Bunker, and where Bunker publishes the next post-quantum key (`pq.next`). Per-record permissions (EAC) let the `watch` agent write only `threat.level` on its own name.

[`/ens`](https://bunker-delta-two.vercel.app/ens) · [README](sponsors/ens/README.md) · [CRITERIA](sponsors/ens/CRITERIA.md) · [PROOFS](sponsors/ens/PROOFS.md) · [VERIFY](sponsors/ens/VERIFY.md) · [FEEDBACK](sponsors/ens/FEEDBACK.md) · [draft ENSIP](sponsors/ens/DRAFT-ENSIP-PQ-SUCCESSION.md)

| What | How | Proof |
|---|---|---|
| Names that resolve | `bunkerdesk.eth` plus 6 agent subnames on Sepolia ENSv2 | [ENS app](https://sepolia.app.ens.domains/bunkerdesk.eth) |
| Per-record permissions | One resolver per agent; a forbidden edit reverts | [revert](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) |
| Agent records | ENSIP-25, 26, 28 and 31, plus a draft ENSIP for `pq.*` | [records](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) |
| Cold agent | Name only, then endpoints, verify, pay | [check.bunkerdesk.eth](https://sepolia.app.ens.domains/check.bunkerdesk.eth) |

#### Best Integration of AI Agents with ENSv2: 13 of 13 proven

**Must-haves (the prize text says these are required)**

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `ENS-Q1` | ENS clearly improves identity and discovery | ✅ | [ENS app](https://sepolia.app.ens.domains/check.bunkerdesk.eth) · [records written (check)](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) · [ENS app: watch](https://sepolia.app.ens.domains/watch.bunkerdesk.eth) |
| `ENS-Q2` | Names registered on Sepolia or Mainnet and resolve | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b) · [bunkerdesk.eth in the ENS app](https://sepolia.app.ens.domains/bunkerdesk.eth) · [cfo.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x472a005d86c1ef856585cca748ee07971e95edcf0e2cae307c91227521d0196a) · [key.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x8dd3b3d4dd30c85c5c26c4a1bf3125acc3566f14e5947d0aa364fef0b81b832c) · [check.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x042b819ef376e3b9d9ba8aa338045d460e178368b8e2f93e3350db0b6d7344c9) · [guard.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x1617b0f34c12e2b2f5ce2205ab8dc75e227c24a17aca04c6603750f828f380ac) · [watch.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x7060ab96f3e719135d4c499b6def47891eb983533ff9d387db4ae18a59ece49b) · [notary.bunkerdesk.eth created](https://sepolia.etherscan.io/tx/0x63992f73d9628ace09d51a8c6a8d7ca87692216b9933dd5fb7c447bb9190b982) |
| `ENS-Q3` | Functional demo, no hard-coded values | ✅ | [ENS app](https://sepolia.app.ens.domains/check.bunkerdesk.eth) |
| `ENS-Q4` | Working live demo link | ✅ | [live API](https://bunker-delta-two.vercel.app/api/data/ens) |

<details>
<summary><b>Prize ideas (the sponsor suggested these)</b>: 9 of 9 proven</summary>

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `ENS-H1` | A name others can find, verify and pay | ✅ | [ENS app](https://sepolia.app.ens.domains/check.bunkerdesk.eth) |
| `ENS-H2` | Fleet as a subtree: spawn agents | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae) · [spawn watch-testcustomer.bunkerdesk.eth](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae) |
| `ENS-H3` | Prune the weak and regrow the fleet | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b) · [prune](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b) · [regrow on a fresh resolver](https://sepolia.etherscan.io/tx/0xe77347a6d578f40b968a548b64dd03be407681fe1795a01e4b9df1c85acb36de) |
| `ENS-H4` | EAC: delegate record rights to an agent | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) · [allowed: watch sets threat.level](https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c) · [watch -> pq.next reverted (EACUnauthorizedAccountRoles)](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) · [watch -> addr(60) reverted (EACUnauthorizedAccountRoles)](https://sepolia.etherscan.io/tx/0x95427c407143cc3ed2111d2b1f644e9ced5c3b31d9d5dffc5f95bff1770bdd83) |
| `ENS-H5` | Agents share record rights with each other | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0x4a22b5256a8cf5db7a22f9065869e81f6c0cf658ab52b89a4518ca5d93191f3f) · [owner grants the setter](https://sepolia.etherscan.io/tx/0xfd2d63a51be3a2b34da36eca6dd5df769396bc1d50e6eb6fe47bd73b86b6e07f) · [watch-backup writes threat.level](https://sepolia.etherscan.io/tx/0x4a22b5256a8cf5db7a22f9065869e81f6c0cf658ab52b89a4518ca5d93191f3f) |
| `ENS-H6` | Publish what the agent does over MCP or A2A | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) · [cfo.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0x83c0df89bb1637eac8290013240d9d7532006ae3dbc5db6621b89cbf44a0b8ab) · [key.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0xb908016c3772fe47dc9c50675176af17afe13546ab3c21c13b6f5ae4f96b47e7) · [check.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) · [guard.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0xe2cfa8fa99043dfd6aa9ed45280e20561802b7bf74d4a42a7ca42dd428ad891e) · [watch.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0xcbe0a5c571aacf220d5dee2164850d2ba1ecbef120af7306c49d2aa7738a3e03) · [notary.bunkerdesk.eth records](https://sepolia.etherscan.io/tx/0x2d4690903b8c62638c358f87f554500e963d023c3b05807c6bfd09b2aa8ae2f6) |
| `ENS-H7` | Link the name to an onchain agent registry | ✅ | [HashScan](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) · [ENSIP-25 text on check](https://sepolia.etherscan.io/tx/0xc3cb592ec3802234c119aaf60bfa4fa45f9faf23cf28687d2708a1e60a408856) · [cfo registration (agentId 503)](https://hashscan.io/testnet/transaction/0x1d0e13b84f918adc20989261a65a3b0d73c794752657a1df78f330b376efeaee) · [guard registration (agentId 504)](https://hashscan.io/testnet/transaction/0xada2a106dcb47336851b09e0cd7466e3cb9229ad9c88d58496567cb495e36ff1) · [watch registration (agentId 502)](https://hashscan.io/testnet/transaction/0x1f0149b2051c070d613a64ad56e4e2dee23bb3e818683b15ebd979560b964829) |
| `ENS-H8` | List operated accounts with signed consent | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0xffff512ff3870d735b429e70b770eed97a9db9c5b07bd342d5ad1b5e10ced894) · [watch consents](https://sepolia.etherscan.io/tx/0x6b7241f169167e1abe5f107703c605411f8f1bae6a02951bcfd0bce2b6cb40a4) · [notary consents](https://sepolia.etherscan.io/tx/0xbafea55de11b2b84cc4d06c89c195153f3958c6f6d8d089a64195900cd4381f1) · [cfo consents](https://sepolia.etherscan.io/tx/0xa7af49353a98fdfff3c4b6e1abcdb2a407f1a90b2197c6cf5cd43729fd6f3e53) · [guard consents](https://sepolia.etherscan.io/tx/0xce9e70f542c828fc84ef5e3f91ddb2794ba9c1086af5fb80ce21f36772a35fae) |
| `ENS-H9` | Declare preferred assets and chains | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) · [notary payment-preference](https://sepolia.etherscan.io/tx/0x2d4690903b8c62638c358f87f554500e963d023c3b05807c6bfd09b2aa8ae2f6) |

</details>

<details>
<summary>Bonus not entered</summary>

- `ENS-X1` Mainnet bonus (owner decision): bonus track, not entered (testnet only).

</details>



### 3. Bloxchain: governed vault fleet

**Why it is load-bearing.** No single key can both sign and execute. The contract refuses what the roles do not allow, so an attacker's request fails on-chain, not in our code. Feedback is in the root [`FEEDBACK.md`](FEEDBACK.md), as the prize requires.

[`/bloxchain`](https://bunker-delta-two.vercel.app/bloxchain) · [README](sponsors/bloxchain/README.md) · [CRITERIA](sponsors/bloxchain/CRITERIA.md) · [PROOFS](sponsors/bloxchain/PROOFS.md) · [VERIFY](sponsors/bloxchain/VERIFY.md) · [FEEDBACK.md](FEEDBACK.md)

| What | How | Proof |
|---|---|---|
| Fleet | Bunker Vault and a labelled Client Vault from the official BasicFactory | [mint](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) |
| Allowed vs rejected | A routine payment runs; the agent approving its own withdrawal hits `NoPermission`; a wrong target hits `TargetNotWhitelisted` | [allowed](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) · [NoPermission](https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd) · [wrong target](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) |
| Lockdown at L3 | Owner pre-signed, broadcast by the guard | [lockdown](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633) |

#### Best Governed Agentic App with Bloxchain: 10 of 11 proven, 1 shown in the demo video

**Must-haves (the prize text says these are required)**

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `BLX-Q1` | Latest @bloxchain packages, official addresses | ✅ | [BaseScan](https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8) |
| `BLX-Q2` | Deploy on a supported network with a governed Account | ✅ | [BaseScan](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) · [Bunker Vault mint](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) · [Client Vault (demo) mint](https://sepolia.basescan.org/tx/0xb758bd7f37e14c658448584ea1cd2977c5d842d71df0839a228febd29b6a697d) |
| `BLX-Q3a` | Public repo with setup, architecture, tx links | ✅ | [Bloxchain folder](sponsors/bloxchain/README.md) |
| `BLX-Q3b` | Video showing an allowed and a rejected action | 🎬 in the demo video | - |
| `BLX-Q4` | Root FEEDBACK.md and feedback form | ✅ | [link](https://github.com/Abhishek222983101/bunker/blob/main/FEEDBACK.md) |

<details>
<summary><b>Prize ideas (the sponsor suggested these)</b>: 6 of 6 proven</summary>

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `BLX-H1` | Rules enforced on-chain, not off-chain checks | ✅ | [BaseScan](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76) · [rejected: TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) · [allowed: transfer](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) · [rejected after lockdown](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3) |
| `BLX-H2` | Multi-actor accounts, no single key | ✅ | [BaseScan](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) · [Bunker Vault whitelist-usdc](https://sepolia.basescan.org/tx/0xc8934269fc3c772c99186aa46b592a8e751797ddb7e093b5d10ac53a1bd6cc00) · [Bunker Vault role-requester](https://sepolia.basescan.org/tx/0x55a7948b0578833efe7e1f6e602f17104031a4af829d0ae4575aa5e902245b66) · [Bunker Vault role-reviewer](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) · [Bunker Vault grant-broadcaster](https://sepolia.basescan.org/tx/0x9ed88b345d1d0b7cfedc50ab61575c822384a58b95ebc77ea6ed0d1581ffade8) · [Client Vault (demo) whitelist-usdc](https://sepolia.basescan.org/tx/0x88ccc478c9a106b9e981ba3eeea8c992da8f2eaaa9d9d867f026a86eed567858) · [Client Vault (demo) role-requester](https://sepolia.basescan.org/tx/0x4f4b3e78247b85046e30b9406cad5693df9f794a8e65b6c7b9a7ef54ad88f798) · [Client Vault (demo) role-reviewer](https://sepolia.basescan.org/tx/0x81cbc9a7176d0e077dc13ea8fde4ca8dd4bb669af94d5937735683c3cd5b8eb9) · [Client Vault (demo) grant-broadcaster](https://sepolia.basescan.org/tx/0x1af54a26ecdc44a63dbf17df121e5383006add44823c01ffe12cedf877956f4a) |
| `BLX-H3` | Coordinated account fleet | ✅ | [BaseScan](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) · [Bunker Vault](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) · [Client Vault (demo)](https://sepolia.basescan.org/address/0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f) |
| `BLX-H4` | Review-before-settle flows | ✅ | [BaseScan](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) · [PENDING -> CANCELLED](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19) · [lockdown guard batch](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633) · [phone meta-cancel (CANCELLED)](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) · [phone meta-approve (COMPLETED)](https://sepolia.basescan.org/tx/0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5) |
| `BLX-H5` | Composable stacks: identity and payment rails | ✅ | [Etherscan](https://sepolia.etherscan.io/tx/0x0c288b414c25c36e2a4199f305fef76be3ce518f8cdbae256e1d23f06add5c85) |
| `BLX-H6` | Extending an Account contract (BunkerAccount) | ✅ | [BaseScan](https://sepolia.basescan.org/address/0xb87c7324004f54ABEfF58EFc16f683e05C6e3c82) |

</details>



### ETHGlobal general rules

#### ETHGlobal general rules: 6 of 15 proven, 9 shown in the demo video

**Rules every entry must meet**

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `G1` | Submit by deadline (target 21:30 IST) | 🎬 at submission | - |
| `G2` | Submission form: title, description, repo link | 🎬 at submission | - |
| `G3` | Demo video 2-4 min | 🎬 in the demo video | - |
| `G4` | Video at least 720p | 🎬 in the demo video | - |
| `G5` | Video not sped up | 🎬 in the demo video | - |
| `G6` | Own voice, no TTS, no music-over-text | 🎬 in the demo video | - |
| `G7` | Video not recorded on a phone | 🎬 in the demo video | - |
| `G8` | Short intro, at most 4 bullets per slide | 🎬 in the demo video | - |
| `G9` | Up to 3 partner prizes selected | 🎬 at submission | - |
| `G10` | Per-partner explanation, feedback, comments | ✅ | [sponsors/](sponsors/README.md) |
| `G11` | New work only; new vs reused is clear | ✅ | [New vs reused](#new-vs-reused) |
| `G12` | Version control with real commit history | ✅ | [commit history](https://github.com/Abhishek222983101/bunker/commits/main) |
| `G13` | AI use documented file by file | ✅ | [AI_USAGE.md](docs/07-submission/AI_USAGE.md) |
| `G14` | Spec files, prompts, planning artefacts in repo | ✅ | [docs/04-build](docs/04-build/README.md) · [docs/01-product](docs/01-product/README.md) |
| `G15` | Judging criteria and finalist Q&A prepared | ✅ | [judge Q&A](docs/07-submission/SUBMISSION.md) |



<img src="docs/assets/divider.svg" width="100%" alt="">

## How it works

```mermaid
flowchart LR
    W[watch<br/>reads threat level] -->|HCS| C
    B[other agents] -->|402, then USDC over x402| D[desk<br/>sells Check, Threat, Notary]
    D -->|revenue| C[cfo<br/>LLM proposes, policy clips]
    C --> G[guard<br/>rotates keys, fires exits]
    G -->|fires only what the phone signed| V{{vault 2-of-2<br/>guard + offline phone}}
    P[Bunker Key phone<br/>offline, 3 signatures] -.->|co-signs exits in advance| V
    V --> S[sealed exits<br/>hollow accounts]
    C -. every decision .-> H[(HCS audit trail<br/>PQ-signed envelopes)]
    N[ENS names<br/>pq.next, EAC] -.-> D
    X[Bloxchain vaults<br/>roles, whitelist, lockdown] -.-> G
```

**The threat level** (0 to 3) is read from HCS. L0 optimises runway, L1 rotates keys, L2 de-risks DeFi, L3 starts the ceremony exits, the Bloxchain lockdown and the ENS `evacuating` status.

<img src="docs/assets/threat-flow.svg" width="100%" alt="Threat level to action: level 0 optimises runway, level 1 rotates keys, level 2 de-risks DeFi, level 3 starts the ceremony, the Bloxchain lockdown and the ENS evacuating status.">

**The ceremony.** The laptop shows one QR code with a frozen request. The phone (airplane mode, no network by CSP) decodes the transaction itself, checks that the destination is an exit it created, and signs three ways: secp256k1 for the chain, plus ML-DSA-65 and SLH-DSA-128s as evidence. It answers with an animated QR of about 11 KB. Details: [lanes/ceremony.md](docs/04-build/lanes/ceremony.md).

<img src="docs/assets/ceremony.svg" width="100%" alt="Offline ceremony: the laptop shows one QR code with the request, the phone checks the destination is an exit it created, then shows an animated QR carrying three signatures of about 11 kilobytes.">

**The drill.** A labelled Q-Day simulation (every row carries `drill: true`): the threat level jumps to 3, the desk key rotates, CFO caps tighten, the guard fires the exit the phone already signed, both Bloxchain vaults lock, ENS shows `evacuating`, the phone rings, and five attacker attempts fail. Details: [lanes/drill.md](docs/04-build/lanes/drill.md), page [`/drill`](https://bunker-delta-two.vercel.app/drill).

<img src="docs/assets/architecture.svg" width="100%" alt="Bunker architecture: four agents on Hedera sell checks over x402, anchor records on HCS and ENS, and move vault funds only through exits the phone approves.">

Full design: [SYSTEM-ARCHITECTURE.md](docs/02-architecture/SYSTEM-ARCHITECTURE.md) and [17 Mermaid sources](docs/02-architecture/diagrams).

## Verify it yourself in 60 seconds

No keys needed. Run against the live site on 6 Dec 2026.

```bash
L=https://bunker-delta-two.vercel.app
# 1. A paid route answers 402 with x402 v2 requirements (USDC, hedera:testnet, payTo = desk)
curl -si "$L/api/x402/check?target=0.0.429274" | head -3          # HTTP/2 402 + payment-required header
# 2. The free tier grades the token: F, "One ED25519 key can mint or burn supply"
curl -s "$L/api/free/check?target=0.0.429274"
# 3. The books: outside revenue apart from ours, costs, balances, counterparties
curl -s "$L/api/data/books"
# 4. The threat level, and every CFO decision with inputs, rejected options and tx links
curl -s "$L/api/data/threat" | head -c 300
curl -s "$L/api/data/decisions" | head -c 300
# 5. The ENS fleet: names, resolvers, pq status, explorer links
curl -s "$L/api/data/ens" | head -c 300
# 6. The phone app ships a strict CSP (connect-src 'none')
curl -sI "$L/key" | grep -i content-security-policy
# 7. The Rust verifier checks the ML-DSA-65 and SLH-DSA test vectors (needs cargo)
cargo test --manifest-path crates/pqverify/Cargo.toml
# 8. A cold agent with only a name: resolve on ENS, verify, pay, check the signed report (pays a real testnet Check)
pnpm tsx scripts/demo/cold-agent.ts check.bunkerdesk.eth
```

In the browser:
- [`/verify`](https://bunker-delta-two.vercel.app/verify): paste a report id; the WASM verifier checks both PQ signatures in your tab.
- [`/proofs`](https://bunker-delta-two.vercel.app/proofs): every row, each with its explorer link. Examples: [desk account](https://hashscan.io/testnet/account/0.0.11757048) · [decision anchor on HCS](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [exit schedule](https://hashscan.io/testnet/schedule/0.0.11759370) · [ENS name](https://sepolia.app.ens.domains/check.bunkerdesk.eth).

**Judges: run the real ceremony yourself.** Open [`/ceremony`](https://bunker-delta-two.vercel.app/ceremony), pick **Run it for real**, then **I'm a judge**, and enter the code from the submission text: `<JUDGE_CODE>`. It runs on your own sandbox vault, labelled JUDGE SANDBOX; the owner's vault is never touched. Steps: [SUBMISSION.md](docs/07-submission/SUBMISSION.md).

More per-sponsor checks: `sponsors/<partner>/VERIFY.md`. Security review: [SECURITY-PASS.md](docs/04-build/SECURITY-PASS.md).

## Repo map

```text
bunker/
├─ README.md  LIMITS.md  PROOFS.md  FEEDBACK.md  LICENSE  AGENTS.md
├─ sponsors/            one folder per partner: hedera/ ens/ bloxchain/, BOOTH-ASKS.md   (sponsors/README.md)
├─ apps/
│  ├─ web/              Next.js 16: site, /docs, x402 routes, read API, MCP, the Bunker Key   (apps/web/README.md)
│  └─ worker/           always-on agent runtime (LangGraph, one graph per agent)
├─ packages/            core · hedera · ens · bloxchain · agents · db                         (packages/README.md)
├─ crates/pqverify/     Rust verifier for the PQ envelopes (CLI and WASM)
├─ contracts/           BunkerAccount.sol, the extended Bloxchain account
├─ scripts/             setup/ demo/ ops/ and proof scripts                                   (scripts/README.md)
├─ fixtures/            recorded vectors for offline tests
└─ docs/                numbered in reading order; each folder has a README catalog
   ├─ 01-product        PRD, scenarios, sponsor matrix
   ├─ 02-architecture   DESIGN-KERNEL (names, IDs), SYSTEM-ARCHITECTURE, diagrams, llms.txt
   ├─ 03-design         design system
   ├─ 04-build          BUILD-PLAN, DECISIONS, BUILD-LOG, CURRENT-STATE, lanes/, SECURITY-PASS
   ├─ 05-sponsors       pointers to sponsors/ (old links keep working)
   ├─ 06-proofs         PROOFS.md, ADDRESSES.md, proofs.json
   ├─ 07-submission     SUBMISSION, AI_USAGE, DEMO-SCRIPT, VIDEO-SCRIPT
   └─ state.json        the current phase (agents read this first)
```

| You want | Open |
|---|---|
| What it is, in one page | [`docs/OVERVIEW.md`](docs/OVERVIEW.md) or `/docs` on the live site |
| Per-partner evidence | [`sponsors/`](sponsors/README.md) |
| Every claim with its explorer link | [`docs/06-proofs/PROOFS.md`](docs/06-proofs/PROOFS.md) or [`PROOFS.md`](PROOFS.md) |
| Names, IDs, addresses | [`DESIGN-KERNEL.md`](docs/02-architecture/DESIGN-KERNEL.md), [`ADDRESSES.md`](docs/06-proofs/ADDRESSES.md) |
| How it was built, step by step | [`BUILD-LOG.md`](docs/04-build/BUILD-LOG.md), [`DECISIONS.md`](docs/04-build/DECISIONS.md), [`lanes/`](docs/04-build/lanes) |
| What is real, mocked or broken | [`CURRENT-STATE.md`](docs/04-build/CURRENT-STATE.md) |
| Submission text, Q&A, AI disclosure | [`docs/07-submission/`](docs/07-submission/README.md) |

## Run it locally

```bash
# Node 22+, pnpm 10
pnpm install
cp .env.example .env        # fill in the values; names are explained in ARCH §18
pnpm dev                    # http://localhost:3000
pnpm test                   # offline: fixtures only, no paid calls
pnpm doctor                 # prints every account, topic, name and vault with its state
pnpm proofs:sync            # regenerates docs/06-proofs/PROOFS.md
```

Owner-run setup scripts (idempotent, in `scripts/setup/`), in order: `gen-secrets`, `hedera-accounts`, `hedera-topics`, `pq-keys`, `ens-register`, `blox-fleet`, `hedera-vault` (after pairing the phone).

## Economics

Live numbers from [`/api/data/books`](https://bunker-delta-two.vercel.app/api/data/books), fetched 6 Dec 2026 about 18:25 IST (USD; they keep moving):

| Line | Amount |
|---|---|
| Outside revenue | **$0.11** (11 outside paid jobs from 5 payers, traced by funding trail) |
| Our own purchases (never counted as revenue) | $0.09 |
| Recurring operating costs (inference, data, HCS anchors) | $0.171 |
| **Operating profit (outside revenue minus recurring costs)** | **-$0.061** |
| Margin per outside job | $0.0067 (a Check sells at $0.01; direct cost about $0.0033) |
| Break-even | about 59 outside Checks per day |
| Treasury costs (CFO swaps, approvals, own transfers), shown apart | $0.936 |
| One-off setup, drills, key rotations, shown apart | $0.597 |
| **Profit after treasury, before setup and drills** | **-$0.997** |
| All-in profit (everything counted) | -$1.61 |
| Top-ups after the labelled seed | 0 |

**Honest reading.** Bunker is not profitable yet. Each job makes money, but recurring overhead (anchors, decisions) is larger than $0.11 of revenue. The books API lists every excluded line with its category, so you can reclassify. Outside buyers include another team's agent (Mystery Shopper, `auditor.mysteryshopper-x402.eth`); our own demo buyer is classed as ours.

<img src="docs/02-architecture/visuals/05-money-flow.svg" width="100%" alt="Money flow: outside agents pay desk in USDC over x402; agents pay Rhizo for inference and Hedera for HCS; the CFO puts idle funds to work; the vault holds the reserve behind the phone.">

**How the books stay honest.** Every payer is traced two hops on the mirror node. Our wallets and the labelled demo buyer count as ours. Hosting is Vercel Hobby, Neon free tier and GitHub Actions; the worker runs on a trial credit.

## Limits

Short version: testnets only; the Bonzo pool reverts for every caller (the proven DeFi action is the SaucerSwap swap); profit is negative; Hedera, Base and ENS keys are classical, so PQ signatures are evidence and approvals, not on-chain enforcement; the Bunker Key runs in a browser sandbox. Full list: [**LIMITS.md**](LIMITS.md).

## For reviewing agents

Read in this order, and stop when you have enough:

1. [`AGENTS.md`](AGENTS.md): rules and reading order.
2. [`docs/state.json`](docs/state.json): the current phase.
3. [`sponsors/README.md`](sponsors/README.md): the per-partner index with criteria, proofs and checks.
4. [`docs/06-proofs/PROOFS.md`](docs/06-proofs/PROOFS.md): every claim with a link.
5. [`docs/02-architecture/llms.txt`](docs/02-architecture/llms.txt) and [`docs/README.md`](docs/README.md): the map of every file.
6. Build history: [`DECISIONS.md`](docs/04-build/DECISIONS.md), [`BUILD-LOG.md`](docs/04-build/BUILD-LOG.md), [`lanes/`](docs/04-build/lanes), [`FEEDBACK.md`](FEEDBACK.md).

Machine endpoints on the live site: [`/llms.txt`](https://bunker-delta-two.vercel.app/llms.txt) · [`/llms-full.txt`](https://bunker-delta-two.vercel.app/llms-full.txt) · [`/openapi.json`](https://bunker-delta-two.vercel.app/openapi.json) · `/api/mcp` (MCP, POST) · `/api/data/{threat,books,fleet,ens,blox,agents,status,drill,decisions}`.

**Walk test:** an agent with no memory can orient, act and report status from `AGENTS.md`, `docs/state.json` and the folder READMEs alone.

## Build status

What is real, mocked or broken: [CURRENT-STATE.md](docs/04-build/CURRENT-STATE.md).

| Phase | What | Status |
|---|---|---|
| P0 | Bootstrap: monorepo, Neon, Vercel, CI | done |
| P1 | Hedera foundation: accounts, topics, key manager | done ([addresses](docs/06-proofs/ADDRESSES.md)) |
| P2 | Revenue: PQ envelopes, paid Check, books | live |
| P3 | Watch: threat level | live |
| B0 | Bunker Key phone app | live, paired with the real phone |
| PE | Agent runtime and x402 market | live ([worker](https://bunker-worker-production.up.railway.app/healthz)) |
| P4 | ENS identity: fleet, EAC, ERC-8004, consents | live |
| P5 | Bloxchain fleet: roles, review, lockdown | live on Base Sepolia |
| P6 | Bunker Key ceremony | done; real-phone exit passed (schedule `0.0.11759370`) |
| P7 | CFO and DeFi | done; Bonzo blocked upstream |
| P8 | Guard, drill, alert call | done and rehearsed; judge calls need the owner's laptop |
| P9 | Control room UI and `/docs` | live |
| P10 | Harden, prove, document | done; video and the form are the owner's |
| P11 | Rust verifier | done: CLI, vectors, WASM verify, `/verify` page ([lane notes](docs/04-build/lanes/verifier.md)) |

## New vs reused

**New.** Everything in this repo was written during the hackathon, starting 6 Dec 2026: all code in `apps/`, `packages/` and `scripts/`, plus every doc, diagram and asset.

**Reused.** Only public material:
- public npm packages ([ARCH §7.2](docs/02-architecture/SYSTEM-ARCHITECTURE.md));
- the official Bloxchain "first governed action" docs and the x402 package READMEs;
- the 21st.dev components credited below, re-styled;
- **the landing page and site shell**, ported from the owner's earlier public project [NiryatIQ](https://github.com/Abhishek222983101/niryatiq) with all content rewritten for Bunker.

**Carried over.** Apart from that landing port, no code, components or assets come from the owner's earlier projects. Two existing testnet accounts are the funding source for the labelled seed.

## UI credits

Bunker's interface is built on open-source parts. Thank you to the authors.

- [shadcn/ui](https://ui.shadcn.com) and [Radix UI](https://www.radix-ui.com): primitives (MIT)
- [lucide](https://lucide.dev): icons (ISC)
- [NumberFlow](https://number-flow.barvian.me): number animation (MIT)
- [d3-force](https://github.com/d3/d3-force): economy map layout (ISC)
- Fonts: Allo, Instrument Serif, IBM Plex Mono (SIL Open Font License)
- Components adapted from [21st.dev](https://21st.dev), re-styled: [Number Ticker](https://21st.dev/@shadcnspace/components/number-ticker-05) by shadcnspace, [Audit Log](https://21st.dev/@corr/components/audit-log) by corr, [Records Table](https://21st.dev/@theshanelevine/components/records-table) by theshanelevine, [QR Code](https://21st.dev/@kevingirelli/components/qr-code) by kevingirelli, [Stepper](https://21st.dev/@originui/components/stepper) by Origin UI

## AI usage

Disclosed file by file in [docs/07-submission/AI_USAGE.md](docs/07-submission/AI_USAGE.md).

## Licence

MIT. See [LICENSE](LICENSE).
