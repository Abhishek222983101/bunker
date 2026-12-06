# Bunker on Hedera

**Prizes:** Most Profitable Agent (MPA) and Smartest DeFi Agent (SDA), ETHGlobal Agentic Markets, 3 to 10 Dec 2026. **Network:** Hedera testnet. **Updated:** 6 Dec 2026, about 15:30 IST.
Status: ✅ proven (link opens) · ⏳ in progress · 👤 owner action. Canonical names and IDs: `docs/02-architecture/DESIGN-KERNEL.md`. Live app: https://bunker-delta-two.vercel.app

<!-- glance:start (generated from apps/web/content/proofs.json) -->
![criteria](https://img.shields.io/badge/criteria-25%20of%2027%20proven-0f7b4b?style=flat-square) ![network](https://img.shields.io/badge/network-Hedera%20testnet-1d3cff?style=flat-square) ![in the video](https://img.shields.io/badge/in%20the%20video-2-5f6068?style=flat-square)

[Live page](https://bunker-delta-two.vercel.app/hedera) · [CRITERIA](CRITERIA.md) · [PROOFS](PROOFS.md) · [VERIFY](VERIFY.md) · [ARCHITECTURE](ARCHITECTURE.md) · [FEEDBACK](FEEDBACK.md) · [All sponsors](../README.md) · [Repo README](../../README.md)

## Criteria at a glance

Legend: ✅ proof opens · 🎬 shown in the demo video · ➖ bonus, not entered.

#### Most Profitable Agent: 14 of 15 proven, 1 shown in the demo video

**Must-haves (the prize text says these are required)**

| ID | Criterion | Status | Proof |
|---|---|---|---|
| `MPA-Q1` | Own Hedera account that earns and spends | ✅ | [HashScan](https://hashscan.io/testnet/account/0.0.11757048) |
| `MPA-Q2` | Revenue and cost ledger with HashScan links | ✅ | [live API](https://bunker-delta-two.vercel.app/api/data/books) |
| `MPA-Q3` | Revenue from counterparties other than the builder | ✅ | [/books](https://bunker-delta-two.vercel.app/api/data/books) |
| `MPA-Q4` | Public repo: setup, architecture, economic model | ✅ | [README](../../README.md#verify-it-yourself-in-60-seconds) · [Hedera folder](../../sponsors/hedera/README.md) |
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
| `SDA-Q2` | Public repo: setup, architecture, decision logic | ✅ | [CFO notes](../../docs/04-build/lanes/cfo.md) · [Hedera folder](../../sponsors/hedera/README.md) |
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

<!-- glance:end -->



## What we built in one paragraph
Bunker is a company of agents that sells post-quantum readiness to other agents and protects its own money. Four agents each own a Hedera account (`desk`, `watch`, `cfo`, `guard`); the `cfo` decides with a paid LLM, a deterministic policy and a SaucerSwap swap, and anchors each decision on HCS. `desk` earns USDC over x402 for Check, Threat and Notary and pays Rhizo for inference and other teams' agents for data. A 2-of-2 `vault` (guard plus the owner's offline phone) holds the reserve; exits wait as Schedules until the phone signs, and the real phone has already done it. Threat levels, reports, decisions, books and ceremony records are anchored on HCS. An outside team's auditor agent has bought from Bunker and Bunker has bought from it.

## The folder
| File | What it holds |
|---|---|
| [`CRITERIA.md`](CRITERIA.md) | Every prize row (Q, X, H, plus the G rules), verbatim, with how, code, proof and status |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Accounts, topics, schedules, x402, key rotation, economic model, CFO decision logic, why each choice |
| [`BUILD.md`](BUILD.md) | Files, scripts and routes, with the command to rerun each |
| [`PROOFS.md`](PROOFS.md) | Every account, topic, schedule and transaction, grouped by criterion |
| [`VERIFY.md`](VERIFY.md) | Five-minute judge check |
| [`INTEGRATION.md`](INTEGRATION.md) | Code-level notes (written before the build; see the status box at its top) |
| [`FEEDBACK.md`](FEEDBACK.md) | Friction, what worked, asks |
| [`SESSION-LOG.md`](SESSION-LOG.md) | Timestamped log of the integration work |

## Rows in detail
Every row with its proof is in the table above; the full prize text and code paths are in [`CRITERIA.md`](CRITERIA.md).

## Fresh proof from today (6 Dec)
| What | Link |
|---|---|
| Real phone, offline, signed an exit with ECDSA, ML-DSA-65 and SLH-DSA-128s; the guard fired it: 1 HBAR from the vault `0.0.11758134` to sealed-1 `0.0.11758135` | [schedule 0.0.11759370](https://hashscan.io/testnet/schedule/0.0.11759370), [guard ScheduleSign](https://hashscan.io/testnet/transaction/0.0.11757057%401796545766.788209165), [HCS ceremony message 8](https://hashscan.io/testnet/topic/0.0.11757074/message/8) |
| The CFO swapped 4.55 HBAR for 6.264327 USDC on SaucerSwap V2 after reading level L2 from HCS (scored +1 against the quote) | [swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913), [decision on HCS decisions seq 3](https://hashscan.io/testnet/topic/0.0.11757070/message/3) |
| An outside team's auditor agent ("Mystery Shopper") bought a Check from Bunker at about 14:15 IST | https://hashscan.io/testnet/transaction/0.0.7162784@1796546709.196266493 |
| Bunker's desk bought that auditor's `/report` for 0.002 USDC at about 15:00 IST, endpoint read from its ENS record | https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915 |
| Books at about 15:20 IST: 5 outside paid jobs = 0.05 USDC; 4 outside counterparties are recorded in PROOFS.md (live: `/api/data/books`) | https://bunker-delta-two.vercel.app/api/data/books |
| Key rotation in place, twice, on the live desk account `0.0.11757048` (drill) | [rotation 1](https://hashscan.io/testnet/transaction/0.0.11757048%401796548476.414488918), [rotation 2](https://hashscan.io/testnet/transaction/0.0.11757048%401796548916.105869230) |

## Why Hedera

Bunker prepares the agent economy for a quantum break and sells that service to other agents. Six Hedera features make it work, and no other chain we looked at has all six.

| # | Feature | What it gives Bunker |
|---|---|---|
| 1 | In-place key rotation. `AccountUpdateTransaction` changes the key, the account ID stays | The hot keys of `desk`, `watch`, `cfo` and `guard` rotate at threat level L1. Payers, `payTo` settings, ENS records and HCS submit keys keep pointing at the same ID. On an EVM chain, a new key means a new address |
| 2 | Schedules with a KeyList | The `vault` key is a 2-of-2 style KeyList (threshold 2 of guard key and the phone's ECDSA key). Big moves and the evacuation wait on-chain as a Schedule until the phone adds its signature. The destination is fixed when the schedule is created |
| 3 | Hollow accounts from an EVM alias | `sealed-1` and `sealed-2` are created by sending HBAR to an alias. They have never signed, so their public key has never been revealed. Only its hash is public. Shor's algorithm needs the public key |
| 4 | HCS as a SHA-384 timestamp anchor | Threat levels, reports, decisions, books and ceremony records get a consensus timestamp and order. We put hashes and URLs on HCS, so a signature made today can be shown to predate a break |
| 5 | HTS token key exposure | Check reads who can mint, freeze or wipe a token. USDC testnet `0.0.429274` has single ED25519 admin, supply and freeze keys [OBSERVED on the mirror node, 6 Dec]. USDC mainnet `0.0.456858` has threshold key lists, still classical. That is a sellable finding |
| 6 | x402 with Blocky402 | Hedera USDC micro-payments from any funded testnet account. The facilitator pays network fees, so buyers need no HBAR. We both sell (Check, Threat, Notary) and buy (Rhizo inference) this way |

Hedera's own post-quantum account keys are targeted for 2027. Until then our PQ signatures are evidence and approvals, not on-chain enforcement. See "Honest limits" in the kernel.

## Honest limits
- Hedera keys are classical today. Our PQ signatures are evidence and approvals.
- The key-compromise drill is a labelled simulation: the attacker bot is handed a retired key.
- Agents cannot pick destinations, and the vault needs the phone's co-signature. Enforcement on Hedera is classical ECDSA; the sealed hollow accounts are the one quantum-safe-at-rest part.
- The threat level is a judgement, not a proof.
- The Bonzo deposit and borrow-then-repay are not live (upstream pool gated); the CFO's proven DeFi action is the SaucerSwap swap.
- Testnet only (MPA-X1 mainnet is the owner's call and defaults to no).
- Our own wallets are labelled `ours` and never count as outside revenue; the 5 outside paid jobs are from payers outside our `OURS` list.
- Hosting is not paid on-chain.

## What existed before, and what is new
Bunker is a new repo started on 6 Dec 2026. The owner's earlier Hedera hackathon work is not copied. The carry-over is knowledge (x402 on Hedera with USDC `0.0.429274`) and two seed accounts (labelled).
