<div align="center">

# Bunker

**When the math under the agent economy starts to crack, Bunker's agents move first, and get paid to help every other agent move.**

<a href="https://bunker-delta-two.vercel.app"><b>Live demo</b></a> &nbsp;·&nbsp; <a href="https://bunker-delta-two.vercel.app/proofs"><b>Proofs</b></a> &nbsp;·&nbsp; <a href="https://bunker-delta-two.vercel.app/how"><b>How it works</b></a> &nbsp;·&nbsp; <a href="https://bunker-delta-two.vercel.app/docs"><b>Docs</b></a> &nbsp;·&nbsp; <a href="docs/OVERVIEW.md"><b>Overview</b></a> &nbsp;·&nbsp; Video: added after upload

<img alt="Hedera testnet" src="https://img.shields.io/badge/Hedera-testnet-1d3cff?style=flat-square"> <img alt="ENS Sepolia v2" src="https://img.shields.io/badge/ENS-Sepolia%20v2-1d3cff?style=flat-square"> <img alt="Bloxchain on Base Sepolia" src="https://img.shields.io/badge/Bloxchain-Base%20Sepolia-1d3cff?style=flat-square"> <img alt="x402 v2" src="https://img.shields.io/badge/x402-v2-1d3cff?style=flat-square"> <img alt="ML-DSA-65 and SLH-DSA-128s" src="https://img.shields.io/badge/PQ-ML--DSA--65%20%2B%20SLH--DSA--128s-0f7b4b?style=flat-square"> <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-5f6068?style=flat-square">

</div>

<table>
<tr>
<td width="50%"><a href="https://bunker-delta-two.vercel.app"><img src="docs/screens/p9/home-1440.png" alt="Landing page"></a></td>
<td width="50%"><a href="https://bunker-delta-two.vercel.app/drill"><img src="docs/screens/p9/drill-1440.png" alt="The Q-Day drill page"></a></td>
</tr>
<tr>
<td width="50%"><a href="https://bunker-delta-two.vercel.app/decisions"><img src="docs/screens/p9/decisions-1440.png" alt="CFO decisions"></a></td>
<td width="50%"><a href="https://bunker-delta-two.vercel.app/books"><img src="docs/screens/p9/books-1440.png" alt="Books: outside versus ours"></a></td>
</tr>
</table>

All testnets (Hedera, Sepolia, Base Sepolia). No mainnet spend.

## What Bunker is
- **Four agents and one phone.** `watch` scores a threat level 0-3, `desk` sells services over x402, `cfo` runs the treasury in Hedera DeFi, `guard` rotates keys and fires exits (no LLM). The **Bunker Key** is an offline phone that approves big moves by QR.
- **It earns.** Check ($0.01), Threat ($0.001) and Notary ($0.002) are paid in USDC over x402 on Hedera. Testnet USDC `0.0.429274` grades **F**.
- **It spends.** Inference and data are bought over x402 from its own USDC, under caps and an allow-list.
- **It moves early, safely.** Agents can pull the alarm; they can never pick the exit. Humans commit every exit while things are calm.
- **It is checkable.** Every decision is a post-quantum-signed envelope anchored on HCS. Every claim in [PROOFS.md](docs/06-proofs/PROOFS.md) links to an explorer.

## Verify it in 60 seconds
No keys needed. Commands 1-6 were run against the live site on 6 Dec 2026; command 7 needs a local checkout and was last run in the ENS lane (it pays a real testnet Check).
```bash
L=https://bunker-delta-two.vercel.app
# 1. A paid route answers 402 with x402 v2 requirements (USDC, hedera:testnet, payTo = desk)
curl -si "$L/api/x402/check?target=0.0.429274" | head -3          # HTTP/2 402 + payment-required header
# 2. The free tier grades the token: F, "One ED25519 key can mint or burn supply"
curl -s "$L/api/free/check?target=0.0.429274"
# 3. The current threat level, and every CFO decision with inputs, rejected options and tx links
curl -s "$L/api/data/threat" | head -c 300
curl -s "$L/api/data/decisions" | head -c 300
# 4. The books: outside revenue apart from ours, costs, balances
curl -s "$L/api/data/books"
# 5. Operator routes are closed without the token (expect 401)
curl -s -o /dev/null -w "%{http_code}\n" -X POST "$L/api/drill/level"
# 6. The phone app ships a strict CSP (connect-src 'none')
curl -sI "$L/key" | grep -i content-security-policy
# 7. A cold agent with only a name: resolve on ENS, verify, pay, check the signed report
pnpm tsx scripts/demo/cold-agent.ts check.bunkerdesk.eth
```
More: [`/proofs`](https://bunker-delta-two.vercel.app/proofs) · [llms.txt](https://bunker-delta-two.vercel.app/llms.txt) · [openapi.json](https://bunker-delta-two.vercel.app/openapi.json) · [worker health](https://bunker-worker-production.up.railway.app/healthz) · [ENS name](https://sepolia.app.ens.domains/check.bunkerdesk.eth) · per-partner checks in `docs/05-sponsors/<partner>/VERIFY.md`. Security review: [SECURITY-PASS.md](docs/04-build/SECURITY-PASS.md).

## The problem
- **Nobody checks the counterparty before paying.** Who can mint, freeze or wipe this token, or move this account's money? Bunker's **Check** answers in one call.
- **Long-horizon reason: post-quantum exposure.** Agents sign around the clock with classical keys, and on Hedera the mirror node publishes every account and token key.
- **Agents are badly placed to respond.** They do not read papers and cannot keep an offline secret. Post-quantum "canaries" all react after the break.
- Dated sources: [ARCH §2](docs/02-architecture/SYSTEM-ARCHITECTURE.md).

<img src="docs/assets/threat-flow.svg" width="100%" alt="Threat level to action: level 0 optimises runway, level 1 rotates keys, level 2 de-risks DeFi, level 3 starts the ceremony, the Bloxchain lockdown and the ENS evacuating status.">

### The one rule: pre-committed exits
> **Agents can pull the alarm. They can never pick the exit.**

While things are calm, humans commit every exit: sealed evacuation accounts, the Bloxchain lockdown and the next key set (`pq.next` on ENS). Under threat an agent can only fire an exit that already exists. It cannot write a destination, loosen a rule or choose a successor key.

| Chain | What the rule buys |
|---|---|
| All | A prompt-injected agent has no way to name a new destination |
| Hedera | The vault is a 2-of-2 KeyList: guard + phone |
| Base | Loss is bounded by a small float (Bloxchain gates target and selector, not amount or recipient) |
| Post-quantum | ML-DSA-65 and SLH-DSA-128s are evidence and approvals; on-chain enforcement is classical ECDSA until Hedera ships PQ keys. Sealed (hollow) accounts are the one part quantum-safe at rest |

<img src="docs/02-architecture/visuals/02-pre-committed-exits.svg" width="100%" alt="Pre-committed exits: humans commit destinations, the lockdown and the next keys while calm; under threat agents can only fire them.">

## Partner integrations
Each row links to the partner folder: criteria row by row, architecture, every explorer link, a five-minute check and feedback. Requirement IDs come from [SPONSOR-MATRIX.md](docs/01-product/SPONSOR-MATRIX.md).

### Hedera: Most Profitable Agent and Smartest DeFi Agent
Folder: [`docs/05-sponsors/hedera`](docs/05-sponsors/hedera) · [CRITERIA](docs/05-sponsors/hedera/CRITERIA.md) · [PROOFS](docs/05-sponsors/hedera/PROOFS.md) · [VERIFY](docs/05-sponsors/hedera/VERIFY.md) · [FEEDBACK](docs/05-sponsors/hedera/FEEDBACK.md)

| What | How | Code | Proof |
|---|---|---|---|
| Earns | x402 v2 (`exact`, `hedera:testnet`) settled by Blocky402 in USDC, `payTo` = desk. Listed in the bazaar, plus UCP, A2A, MCP, `llms.txt` | `packages/hedera/src/x402/seller.ts`, `apps/web/app/api/x402/` | [settlement](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.266251122) |
| Spends | Rhizo inference bought over x402 under caps | `packages/hedera/src/x402/buyer.ts` | [inference payment](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.032066301) |
| Books | Mirror-node ledger; funding trail splits **outside** from **ours** | `packages/hedera/src/books/` | [/books](https://bunker-delta-two.vercel.app/books) |
| DeFi | SaucerSwap V2 swap guarded by a policy engine. Bonzo is wired but blocked (see limits) | `packages/hedera/src/defi/`, `packages/agents/src/cfo/` | [swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) |
| Audit trail | Five HCS topics; each message is a hash of a two-family PQ envelope | `packages/hedera/src/hcs/` | [decision anchor](https://hashscan.io/testnet/topic/0.0.11757070/message/3) |
| Human approval | Vault = 2-of-2 {guard, phone}; the offline phone signs, the guard fires | `packages/hedera/src/schedules/`, `apps/web/app/key/` | [exit schedule](https://hashscan.io/testnet/schedule/0.0.11759370) |
| Key rotation | `AccountUpdate` in place, same account ID | `packages/hedera/src/keys/` | [desk rotation](https://hashscan.io/testnet/transaction/0.0.11757048%401796548476.414488918) |
| Identity | ERC-8004 agent 501, HCS-11 profile, HCS-14 UAID | `packages/hedera/src/identity/` | [ERC-8004](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) |

### ENS: agents with names, records and permissions
Folder: [`docs/05-sponsors/ens`](docs/05-sponsors/ens) · [CRITERIA](docs/05-sponsors/ens/CRITERIA.md) · [PROOFS](docs/05-sponsors/ens/PROOFS.md) · [VERIFY](docs/05-sponsors/ens/VERIFY.md) · [FEEDBACK](docs/05-sponsors/ens/FEEDBACK.md) · [draft ENSIP](docs/05-sponsors/ens/DRAFT-ENSIP-PQ-SUCCESSION.md)

| What | How | Code | Proof |
|---|---|---|---|
| Names that resolve | `bunkerdesk.eth` + 6 agent subnames on Sepolia ENSv2; only the parent is config | `packages/ens/src/`, `scripts/setup/ens-register.ts` | [ENS app](https://sepolia.app.ens.domains/bunkerdesk.eth) |
| Agent records | ENSIP-25 (ERC-8004 link), ENSIP-26 endpoints, ENSIP-28 accounts with signed consent, ENSIP-31 payment preference | `packages/ens/src/` | [records written](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) |
| Per-record permissions (EAC) | One resolver per agent; `watch` may write only `threat.level` | `packages/ens/src/eac.ts` | [forbidden edit reverts](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) |
| PQ succession | `pq.alg`, `pq.key`, `pq.next`, `pq.status` and a draft ENSIP | `packages/ens/src/` | [watch writes level](https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c) |
| Fleet lifecycle | A labelled test customer is spawned, pruned and regrown; the owner grants a backup watcher | `packages/ens/src/fleet.ts` | [spawn](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae) |
| Cold agent | Name only, then endpoints, verify, pay, verify report | `scripts/demo/cold-agent.ts` | [check.bunkerdesk.eth](https://sepolia.app.ens.domains/check.bunkerdesk.eth) |

### ParticleCS / Bloxchain: governed vault fleet
Folder: [`docs/05-sponsors/bloxchain`](docs/05-sponsors/bloxchain) · [CRITERIA](docs/05-sponsors/bloxchain/CRITERIA.md) · [PROOFS](docs/05-sponsors/bloxchain/PROOFS.md) · [VERIFY](docs/05-sponsors/bloxchain/VERIFY.md) · feedback: [`FEEDBACK.md`](FEEDBACK.md) (repo root) · Builder Feedback Form completed

| What | How | Code | Proof |
|---|---|---|---|
| Fleet | Bunker Vault and a labelled Client Vault from the official BasicFactory on Base Sepolia; addresses resolved from the package | `packages/bloxchain/src/`, `scripts/setup/blox-fleet.ts` | [Bunker Vault mint](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) |
| Split authority | Owner, broadcaster, recovery, agent requester, phone reviewer | `packages/bloxchain/src/roles/` | [reviewer role](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d) |
| Allowed vs rejected | Routine payment runs. Agent approving its own withdrawal hits `NoPermission`; a wrong target hits `TargetNotWhitelisted` (both mined) | `scripts/bloxchain/` | [allowed](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) · [wrong target](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) · [NoPermission](https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd) |
| Review before settle | Pending withdrawals wait for the phone's meta-approve or meta-cancel | `packages/bloxchain/src/review/` | [docs](docs/05-sponsors/bloxchain/PROOFS.md) |
| Lockdown at L3 | Owner pre-signed lockdown, broadcast by the guard | `packages/bloxchain/src/lockdown/` | [lockdown](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633) |

## Economic model
<img src="docs/02-architecture/visuals/05-money-flow.svg" width="100%" alt="Money flow: outside agents pay desk in USDC over x402; agents pay Rhizo for inference and Hedera for HCS; the CFO puts idle funds to work in SaucerSwap and Bonzo; the vault holds the reserve behind the phone.">

**Live numbers from [`/books`](https://bunker-delta-two.vercel.app/books), fetched 6 Dec 2026 about 16:20 IST** (USD; the page keeps moving):

| Line | Amount |
|---|---|
| Outside revenue | **$0.06** (6 outside paid jobs, by funding trail) |
| Our own purchases (never counted as revenue) | $0.09 |
| Paid jobs in total | 11 |
| Costs: inference (Rhizo) | $0.117 |
| Costs: data | $0.005 |
| Costs: network (HBAR fees at the mirror-node rate) | $0.951 |
| Costs: DeFi | $0 |
| Margin per job | $0.0025 |
| **Profit (outside revenue minus costs)** | **-$1.01** |
| Runway at the 24 h burn | 7.7 days; top-ups after the seed: 0 |

**Honest reading:** Bunker is not profitable. Per job the margin is positive (a Check sells at $0.01 and costs about $0.003 of inference), but network fees (HCS anchors, rotations, swaps, setup) dwarf $0.06 of outside revenue. Break-even is about 34 Checks per day ([runtime notes](docs/04-build/lanes/runtime.md)). Outside buyers include another team's agent (Mystery Shopper, `auditor.mysteryshopper-x402.eth`); our own demo buyer is classed as ours. Prices adapt: Notary moved from $0.002 to $0.0025 after a measured cost change ([proof](https://hashscan.io/testnet/topic/0.0.11757073/message/2)).

**How the books stay honest:** every payer is traced two hops on the mirror node; our wallets and the labelled demo buyer count as **ours**; after the labelled seed the computed top-up must stay 0. Hosting: Vercel Hobby, Neon free tier and GitHub Actions cost $0; the Railway worker runs on a trial credit.

## How the CFO decides
1. **Snapshot.** Balances and burn, Chainlink HBAR/USD (rejected if over 2 h old), a SaucerSwap quote, Bonzo reserves, the threat level read from HCS (not our database), Polymarket odds. Every input carries its source and time.
2. **Propose.** An LLM bought over x402 returns one action in a fixed schema (`HOLD`, `SWAP_*`, `DEPOSIT_BONZO`, `PROPOSE_VAULT_RELEASE`, ...), an amount in percent, reasons and confidence. **It never names an address.**
3. **Clip.** A deterministic policy enforces caps, slippage of at most 1% against the pool's own quote, an allow-list, health factor of at least 1.6, and threat gates (at L3, exits only). Caps are tighten-only.
4. **Act and record.** Execute, then write inputs, rejected options, expected value, policy version and prompt hash to the HCS `decisions` topic.

**Three real decisions** (full records at [`/decisions`](https://bunker-delta-two.vercel.app/decisions), notes in [lanes/cfo.md](docs/04-build/lanes/cfo.md)):

| # | Situation | Choice | Proof |
|---|---|---|---|
| 1 | Real threat level L2 | Swap 25% of HBAR to USDC: received 6.264327 USDC vs the quoted 6.264327; scored +1 after the fact | [HCS anchor](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) |
| 2 | Real level, lower balances | The same swap clipped by policy to 4.55, then 3.32, then 2.40 HBAR | [anchor 4](https://hashscan.io/testnet/topic/0.0.11757070/message/4) · [anchor 5](https://hashscan.io/testnet/topic/0.0.11757070/message/5) |
| 3 | Drill L1, the naive rule says HOLD | The LLM chose `PROPOSE_VAULT_RELEASE` for "highest positive expected value". It differs from the naive rule; whether that is smart or EV-greedy is for you to judge | [HCS anchor](https://hashscan.io/testnet/topic/0.0.11757070/message/12) |

Also on HCS: a fail-safe HOLD after a 402 (seq 2), hold cases (7-9) and the CFO-to-guard release proposal at drill L3 ([seq 6](https://hashscan.io/testnet/topic/0.0.11757070/message/6), `drill: true`).

## The drill: a Q-Day simulation
The attacker is handed a retired key, so this is a labelled simulation, not a real break. Every row carries `drill: true`. A rehearsal ran the whole L3 list in 34 s ([lanes/drill.md](docs/04-build/lanes/drill.md)).

| Step | What happens | Proof |
|---|---|---|
| Level 3 | The threat level jumps to 3 | `/drill` |
| Rotate | `desk` key rotated in place; the old key is retired | [rotation](https://hashscan.io/testnet/transaction/0.0.11757048%401796548916.105869230) |
| Tighten | CFO caps cut (tighten-only, lapse after 30 min) | `/drill` |
| Exit | Guard fires the exit the phone already signed | [schedule](https://hashscan.io/testnet/schedule/0.0.11759370) |
| Lockdown | Both Bloxchain vaults locked | [Client Vault](https://sepolia.basescan.org/tx/0x137a0f110904eadd6c5ddb3592067a0df3c2833cd8f1e10d6ca0b9bb449fb3f4) |
| ENS | `pq.status` becomes `evacuating` | [ENS write](https://sepolia.etherscan.io/tx/0xa4e9efba9368c5c32f194989217c101dda1abf077b3177a2afbc43a507335992) |
| Alert | The phone rings (Twilio, capped at 10 calls, the owner's number only) | `/drill` |
| Attacker | Five attempts fail: retired-key signature, vault-to-attacker schedule never executes, self-approve, wrong target, ENS write with the watch key | [NoPermission](https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd) · [TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x9cc67a2d11150ef706e6dabb9f4b928e82772a6d13fccc945a2e2532855284a4) |

## How it is built
<img src="docs/assets/architecture.svg" width="100%" alt="Bunker architecture: four agents on Hedera sell checks over x402, anchor records on HCS and ENS, and move vault funds only through exits the phone approves.">

| Layer | Choice |
|---|---|
| App + API | Next.js 16 on Vercel; Neon Postgres (Drizzle) |
| Agent runtime | `apps/worker` on Railway: one LangGraph graph per agent (observe, reason, policy_gate, act, record), checkpointed in Neon; Hedera Agent Kit v4 policies; the mirror node is polled every 3 s. The phone approval is a LangGraph `interrupt()` |
| Hedera | `@hiero-ledger/sdk` 2.90.1, `@x402/hedera` via Blocky402, mirror node, HCS, Schedules |
| ENS | viem on Sepolia ENSv2 (PermissionedResolver, UserRegistry, EAC) |
| Bloxchain | `@bloxchain/sdk` on Base Sepolia (official BasicFactory) |
| Post-quantum | `@noble/post-quantum`: ML-DSA-65 + SLH-DSA-SHA2-128s |
| Bunker Key | Installable PWA at `/key` under a strict CSP (`connect-src 'none'`). QR in, animated QR out |

Full design: [SYSTEM-ARCHITECTURE.md](docs/02-architecture/SYSTEM-ARCHITECTURE.md) and 17 Mermaid sources in [`docs/02-architecture/diagrams/`](docs/02-architecture/diagrams).

## The Bunker Key: offline approval
<img src="docs/assets/ceremony.svg" width="100%" alt="Offline ceremony: the laptop shows one QR code with the request, the phone checks the destination is an exit it created, then shows an animated QR carrying three signatures of about 11 kilobytes.">

**One approval, step by step:**
1. The laptop shows one QR code: a frozen Hedera `ScheduleCreate` body, or a Bloxchain review request.
2. The phone (airplane mode, no network by CSP) **decodes the transaction itself**. It checks that the destination is an exit it created, then shows the request in plain words.
3. You hold to approve. The phone signs three ways: secp256k1 for the chain, plus ML-DSA-65 and SLH-DSA-128s as evidence. It answers with an **animated QR** of about 11 KB.
4. The laptop reads it, checks all three signatures and submits. The schedule now waits with 1 of 2 signatures until the guard fires it at L3.

**Why it is built this way:**
- The phone never signs anything it didn't decode, so a compromised laptop can't trick it.
- Signature sizes are why the response QR has to be animated. Measured on 6 Dec (`@noble/post-quantum` 0.7.1, Node 22):

| Algorithm | Sign | Verify | Signature | Public key |
|---|---|---|---|---|
| secp256k1 (today's chains) | 0.40 ms | n/a | 64 B | 33 B |
| ML-DSA-65 | 6.35 ms | 1.34 ms | 3,309 B | 1,952 B |
| SLH-DSA-SHA2-128s | 1,291 ms | 1.71 ms | 7,856 B | 32 B |

## Honest limits
| # | Limit |
|---|---|
| 1 | **Testnets only.** No mainnet spend, no real revenue. The mainnet bonuses (MPA-X1, ENS-X1) are not claimed |
| 2 | **Bonzo deposits revert for every caller** on the testnet pool (`CALLER_NOT_AUTHORIZED`; [USDC attempt](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344)). Our policy simulates first and vetoes, so the menu shows `DEPOSIT_BONZO` rejected with that reason. Reads work. The liquidation guard is logic plus tests, with no live borrow. Real DeFi proof is the SaucerSwap swap |
| 3 | The SaucerSwap testnet pool price is about 28x Chainlink's, so Chainlink is shown as context and never used as a veto |
| 4 | Profit is negative (see the economic model). Network fees cost more than the outside revenue so far |
| 5 | **Judge "call me" needs the owner's laptop service.** `/api/alert/judge` only queues; the laptop dials. It needs the judge code from the submission text, one call per number, 5 in total |
| 6 | The key-compromise drill is a labelled simulation. The threat level is a judgement, not a proof |
| 7 | **BLX-H4:** review-before-settle was proven with a simulated phone and a dev reviewer key; the real phone has passed the Hedera exit ceremony (EXIT-1) and signs the Bloxchain review on camera. Not claimed beyond that |
| 8 | Post-quantum signatures are enforced on-chain nowhere yet; Hedera, Base and ENS keys are classical. Hedera native PQ keys are planned for 2027 |
| 9 | The Bunker Key runs in a browser sandbox, not a secure element |
| 10 | The Bloxchain whitelist gates target and selector, not amount or recipient, so the Base vault holds only a float; the reserve sits in the Hedera 2-of-2 vault. BasicAccount has no ERC-1271, so the vault is linked by a text record |
| 11 | Not built: the Rust verifier (`crates/pqverify`) and the optional `PQGate` contract (`contracts/` is empty). `SWEEP_TO_VAULT` is implemented but not exercised live |
| 12 | The arXiv feed is flaky and Polymarket answers only from Vercel (watch logs these) |

Security pass: [docs/04-build/SECURITY-PASS.md](docs/04-build/SECURITY-PASS.md). Full threat model: [ARCH §14](docs/02-architecture/SYSTEM-ARCHITECTURE.md).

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
Owner-run setup scripts (idempotent, in `scripts/setup/`), in order: `gen-secrets`, `hedera-accounts`, `hedera-topics`, `pq-keys`, `ens-register`, `blox-fleet`, `hedera-vault` (after pairing the phone). Drill commands are in [lanes/drill.md](docs/04-build/lanes/drill.md).

## Build status
What is real, mocked or broken: [CURRENT-STATE.md](docs/04-build/CURRENT-STATE.md). Proofs: **47 of 68 rows** done; the rest are video, form, owner and not-claimed rows ([PROOFS.md](docs/06-proofs/PROOFS.md)).

| Phase | What | Status |
|---|---|---|
| P0 | Bootstrap: monorepo, Neon, Vercel, CI | done |
| P1 | Hedera foundation: accounts, topics, key manager | done ([addresses](docs/06-proofs/ADDRESSES.md)) |
| P2 | Revenue: PQ envelopes, paid Check, books | live |
| P3 | Watch: threat level | live |
| B0 | Bunker Key phone app | live, paired with the real phone |
| PE | Agent runtime on Railway, Agent Kit policy, x402 market | live ([worker](https://bunker-worker-production.up.railway.app/healthz)) |
| P4 | ENS identity: fleet, EAC, ERC-8004, consents | live |
| P5 | Bloxchain fleet: roles, review, lockdown | live on Base Sepolia |
| P6 | Bunker Key ceremony | done; real-phone exit passed (schedule `0.0.11759370`) |
| P7 | CFO and DeFi | done; Bonzo blocked upstream |
| P8 | Guard, drill, alert call | done and rehearsed; judge calls need the owner's laptop |
| P9 | Control room UI and `/docs` | live |
| P10 | Harden, prove, document | done (this commit); video and the form are the owner's |
| P11 | Rust verifier | not built (stretch) |

## Repo map (for agents and judges)
Orient from files, not from a tour. Each folder's `README.md` is its catalog.

```text
bunker/
├─ AGENTS.md            rules and reading order for coding agents
├─ apps/
│  ├─ web/              Next.js 16: site, /docs, x402 routes, read API, MCP, the Bunker Key   (apps/web/README.md)
│  └─ worker/           always-on agent runtime on Railway
├─ packages/            core · hedera · ens · bloxchain · agents · db   (packages/README.md)
├─ scripts/             setup/ demo/ ops/ and proof scripts            (scripts/README.md)
├─ FEEDBACK.md          partner feedback (Bloxchain requires it at the root)
└─ docs/                numbered in reading order, each folder has a README catalog
   ├─ 01-product  02-architecture  03-design  04-build  05-sponsors  06-proofs  07-submission
   └─ state.json        the current phase (agents read this first)
```

| You want | Open |
|---|---|
| What it is, in one page | [`docs/OVERVIEW.md`](docs/OVERVIEW.md) or `/docs` on the live site |
| Names, IDs, addresses | [`docs/02-architecture/DESIGN-KERNEL.md`](docs/02-architecture/DESIGN-KERNEL.md) |
| Every claim with its explorer link | [`docs/06-proofs/PROOFS.md`](docs/06-proofs/PROOFS.md) or `/proofs` |
| Per-partner evidence | [`docs/05-sponsors/`](docs/05-sponsors/README.md) |
| Submission text, Q&A, AI disclosure | [`docs/07-submission/`](docs/07-submission/README.md) |
| The live system as files | `GET /api/data/{threat,books,fleet,ens,blox,agents,status,drill,decisions}`, `/llms.txt`, `/llms-full.txt`, `/openapi.json` |

**Walk test:** an agent with no memory can orient, act and report status from `AGENTS.md`, `docs/state.json` and the folder READMEs alone.

## UI credits

Bunker's interface is built on open-source parts. Thank you to the authors.

- [shadcn/ui](https://ui.shadcn.com) and [Radix UI](https://www.radix-ui.com): primitives (MIT)
- [lucide](https://lucide.dev): icons (ISC)
- [NumberFlow](https://number-flow.barvian.me): number animation (MIT)
- [d3-force](https://github.com/d3/d3-force): economy map layout (ISC)
- Fonts: Allo, Instrument Serif, IBM Plex Mono (SIL Open Font License)
- Components adapted from [21st.dev](https://21st.dev), re-styled to the Bunker design system:
  - [Number Ticker](https://21st.dev/@shadcnspace/components/number-ticker-05) by shadcnspace
  - [Audit Log](https://21st.dev/@corr/components/audit-log) by corr
  - [Records Table](https://21st.dev/@theshanelevine/components/records-table) by theshanelevine
  - [QR Code](https://21st.dev/@kevingirelli/components/qr-code) by kevingirelli
  - [Stepper](https://21st.dev/@originui/components/stepper) by Origin UI (originui)

## New vs reused
**New.** Everything in this repo was written during the hackathon, starting 6 Dec 2026: all code in `apps/`, `packages/` and `scripts/`, plus every doc, diagram and asset.

**Reused.** Only public material:
- public npm packages ([ARCH §7.2](docs/02-architecture/SYSTEM-ARCHITECTURE.md));
- the official Bloxchain "first governed action" docs and the x402 package READMEs;
- the 21st.dev components credited above, re-styled;
- **the landing page and site shell**, ported from the owner's earlier public project [NiryatIQ](https://github.com/Abhishek222983101/niryatiq) with all content rewritten for Bunker.

**Carried over.** Apart from that landing port, no code, components or assets come from the owner's earlier projects. Two existing testnet accounts are the funding source for the labelled seed.

**AI use** is disclosed file by file in [docs/07-submission/AI_USAGE.md](docs/07-submission/AI_USAGE.md).

## New vs reused
**New.** Everything in this repo was written during the hackathon, starting 6 Dec 2026: all code in `apps/`, `packages/` and `scripts/`, plus every doc, diagram and asset.

**Reused.** Only public material:
- public npm packages ([ARCH §7.2](docs/02-architecture/SYSTEM-ARCHITECTURE.md));
- the official Bloxchain "first governed action" docs and the x402 package READMEs;
- the 21st.dev components credited above, re-styled;
- **the landing page and site shell**, ported from the owner's earlier public project [NiryatIQ](https://github.com/Abhishek222983101/niryatiq) with all content rewritten for Bunker.

**Carried over.** Apart from that landing port, no code, components or assets come from the owner's earlier projects. Two existing testnet accounts are the funding source for the labelled seed.

**AI use** is disclosed file by file in [docs/07-submission/AI_USAGE.md](docs/07-submission/AI_USAGE.md).

## Licence
MIT. See [LICENSE](LICENSE). Feedback for each partner is in [FEEDBACK.md](FEEDBACK.md) and `docs/05-sponsors/*/FEEDBACK.md`.
