<div align="center">

<!-- P10: banner.gif + banner-poster.png go here (docs/03-design/README-VISUALS.md §2) -->

# Bunker

**When the math under the agent economy starts to crack, Bunker's agents move first, and get paid to help every other agent move.**

<a href="LIVE_URL"><b>Live demo</b></a> &nbsp;·&nbsp; <a href="docs/06-proofs/PROOFS.md"><b>Proofs</b></a> &nbsp;·&nbsp; <a href="LIVE_URL/how"><b>How it works</b></a> &nbsp;·&nbsp; <a href="VIDEO_URL"><b>Video</b></a> &nbsp;·&nbsp; <a href="docs/OVERVIEW.md"><b>Overview</b></a>

<img alt="Hedera testnet" src="https://img.shields.io/badge/Hedera-testnet-1d3cff?style=flat-square"> <img alt="ENS Sepolia v2" src="https://img.shields.io/badge/ENS-Sepolia%20v2-1d3cff?style=flat-square"> <img alt="Bloxchain on Base Sepolia" src="https://img.shields.io/badge/Bloxchain-Base%20Sepolia-1d3cff?style=flat-square"> <img alt="x402 v2" src="https://img.shields.io/badge/x402-v2-1d3cff?style=flat-square"> <img alt="ML-DSA-65 and SLH-DSA-128s" src="https://img.shields.io/badge/PQ-ML--DSA--65%20%2B%20SLH--DSA--128s-0f7b4b?style=flat-square"> <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-5f6068?style=flat-square">

</div>

<img src="docs/assets/divider.svg" width="100%" alt="">

## The problem
- **Today's pain: nobody checks the counterparty before paying.** Before an agent pays or swaps, it needs to ask: who can mint, freeze or wipe this token, or move this account's money? Bunker's **Check** answers that in one call. Testnet USDC `0.0.429274` grades **F**, which is a real finding.
- **The long-horizon reason is post-quantum exposure.** The agent economy runs on classical keys, and on Hedera they are public by design.** The mirror node publishes every account key and token key.
- **This week, Q-Day moved from theory to planning.** The NSA said "immediately accelerate", NIST said "aggressively accelerate", and new lattice cryptanalysis was published. Dated sources are in [ARCH §2](docs/02-architecture/SYSTEM-ARCHITECTURE.md). `[VERIFY]` the Anthropic lattice-paper date and the NSA and NIST quotes against the primary URLs before filming.
- **Agents are badly placed to respond.** They don't read papers, they can't keep an offline secret, and they sign around the clock.
- **Today's post-quantum "canaries" all react after the break.**

## What Bunker does
Bunker is a small company of agents. They run always-on on Railway and wake within seconds of an event (see [How it runs](#how-it-runs)). Four steps:

| Step | What happens |
|---|---|
| **Watch** | Reads advisories, cryptanalysis papers and prediction-market odds, then publishes a signed **threat level 0–3** |
| **Sell** | Sells other agents a quantum-exposure **Check** ($0.01), the **Threat** feed ($0.001) and a **Notary** countersignature ($0.002) over x402 |
| **Move** | Its CFO manages its own treasury in Hedera DeFi. As the level rises, its guard rotates keys, de-risks, and at L3 fires the exits |
| **Approve** | Anything vault-sized needs the **Bunker Key**: an offline phone in airplane mode that talks only by QR code |

<img src="docs/assets/threat-flow.svg" width="100%" alt="Threat level to action: level 0 optimises runway, level 1 rotates keys, level 2 de-risks DeFi, level 3 starts the ceremony, the Bloxchain lockdown and the ENS evacuating status.">

### The one rule: pre-committed exits
> **Agents can pull the alarm. They can never pick the exit.**

**While things are calm, humans commit every exit in advance:**
- the evacuation destinations: sealed Hedera accounts whose public key has never been revealed;
- the Bloxchain lockdown;
- the next key set (`pq.next` on ENS).

Each commitment is signed with two post-quantum signature families and anchored on HCS and ENS.

**Under threat, an agent can only trigger an exit that already exists.** It can never write a new destination, loosen a rule or choose a successor key. What that buys, chain by chain:
- **All chains:** the *agents* cannot pick a destination, so a prompt-injected agent has no way to name a new one.
- **Hedera:** the vault needs the phone co-signature (2 of 2).
- **Base:** the loss is bounded by a small float. Bloxchain gates target and selector, not recipient or amount.
- **Post-quantum signatures** (ML-DSA-65 + SLH-DSA-128s) are attestations and evidence. On-chain enforcement is classical ECDSA until Hedera ships PQ keys.
- **Sealed accounts** (hollow, never signed) are the one part that is quantum-safe at rest.
- **Key rotation** is hygiene, not quantum protection.

<img src="docs/02-architecture/visuals/02-pre-committed-exits.svg" width="100%" alt="Pre-committed exits: humans commit destinations, the lockdown and the next keys while calm; under threat agents can only fire them.">

<img src="docs/assets/divider.svg" width="100%" alt="">

## How it is built
<img src="docs/assets/architecture.svg" width="100%" alt="Bunker architecture: four agents on Hedera sell checks over x402, anchor records on HCS and ENS, and move vault funds only through exits the phone approves.">

| Layer | Choice | Why |
|---|---|---|
| App + API | Next.js 16 on Vercel; Neon Postgres (Drizzle) | One deploy for UI, x402 routes and MCP. The tick route stays as a manual and fallback trigger |
| Agent runtime | `apps/worker` on Railway: one LangGraph graph per agent (observe → reason → policy_gate → act → record), checkpointed in Neon; Hedera Agent Kit v4 policies | Always on. Mirror-node polling every 3 s wakes agents on payments, HCS messages, schedule changes and new feed items. The phone approval is a LangGraph `interrupt()`. Agent Kit policies refuse transfers to non-committed destinations before signing. GitHub cron is only a watchdog |
| Hedera | `@hiero-ledger/sdk` 2.90.1, `@x402/hedera` via Blocky402, mirror node, HCS, Schedules | Native accounts, schedules and KeyLists make pre-committed exits possible |
| ENS | viem on Sepolia ENSv2 (PermissionedResolver, UserRegistry, EAC) | Per-agent names with per-record permissions |
| Bloxchain | `@bloxchain/sdk` on Base Sepolia (official BasicFactory) | Split authority and on-chain allow, reject and review |
| Post-quantum | `@noble/post-quantum`: ML-DSA-65 + SLH-DSA-SHA2-128s | Two unrelated hardness assumptions (lattices and hashes) |
| Independent verifier | Rust `crates/pqverify` | Proof that our envelopes verify outside our own stack |
| Bunker Key | An installable PWA at `/key` under a strict CSP | The CSP blocks network APIs (`connect-src 'none'`). Airplane mode, `default-src 'self'` and `form-action 'none'` complete it. QR in, animated QR out |

The full design is in [SYSTEM-ARCHITECTURE.md](docs/02-architecture/SYSTEM-ARCHITECTURE.md): modules, API, data model, sequence diagrams, state machines, threat model and costs. There are 17 Mermaid sources in [`docs/02-architecture/diagrams/`](docs/02-architecture/diagrams).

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

<img src="docs/assets/divider.svg" width="100%" alt="">

## See it work
<!-- P10: the 2 x 2 demo GIF table from docs/03-design/README-VISUALS.md §5 -->
⏳ Demo GIFs and the video link are added when the UI is live. Until then, follow the [demo script](docs/07-submission/DEMO-SCRIPT.md).

## How it runs
The agents are not a cron job. `apps/worker` on Railway is always on and polls the mirror node every 3 s. A payment, an HCS message, a schedule change or a new feed item wakes the right agent within seconds. Each agent is a LangGraph graph (observe → reason → policy_gate → act → record), checkpointed in Neon. The phone approval is a LangGraph `interrupt()`. The `/agents` page shows the nodes lighting up. The GitHub cron only checks that the worker is alive. `/api/agent/tick` remains as a fallback and a manual trigger.

## Verify it in 60 seconds
You don't need any of our keys.
```bash
# 1. A paid route answers 402 with x402 payment requirements (USDC on Hedera testnet, payTo = desk)
curl -i "LIVE_URL/api/x402/check?target=0.0.429274"

# 2. The free tier grades a real testnet token (USDC 0.0.429274 has a single ED25519 supply key, so it gets grade F)
curl -s "LIVE_URL/api/free/check?target=0.0.429274"

# 3. A cold agent with only a name: resolve, verify, pay and check the signed report
pnpm tsx scripts/demo/cold-agent.ts check.<parent>
```

**Other places to look:**
- [`/proofs`](LIVE_URL/proofs) and [docs/06-proofs/PROOFS.md](docs/06-proofs/PROOFS.md): every claim with its explorer link (HashScan, Sepolia Etherscan, BaseScan).
- The ENS app on Sepolia: `check.<parent>`.
- The HCS topics on HashScan.

## Repo map (for agents and judges)
Orient from files, not from a tour. Each folder's `README.md` is its catalog: what is inside, the entry point, the commands.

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
| The live system as files | `GET /api/data/{threat,books,fleet,ens,blox,agents,status}`, `/llms.txt`, `/llms-full.txt`, `/openapi.json` |
| Each doc as plain markdown | `/docs/<slug>.md`, sources in `apps/web/content/docs/` |

**Walk test:** an agent with no memory can orient, act and report status from `AGENTS.md`, `docs/state.json` and the folder READMEs alone.

<img src="docs/assets/divider.svg" width="100%" alt="">

## Partner integrations
Proof links fill in as each phase lands. The live list is [docs/06-proofs/PROOFS.md](docs/06-proofs/PROOFS.md); the requirement IDs come from [SPONSOR-MATRIX.md](docs/01-product/SPONSOR-MATRIX.md).

### Hedera: Most Profitable Agent and Smartest DeFi Agent
| What | How | Code | Proof |
|---|---|---|---|
| Earns | x402 v2 (`exact`, `hedera:testnet`) settled by the Blocky402 facilitator, in USDC `0.0.429274`, `payTo` = desk. Listed in the Blocky402 bazaar, plus UCP, an A2A card, MCP and `llms.txt` | `packages/hedera/src/x402/seller.ts`, `apps/web/app/api/x402/` | ⏳ |
| Spends | Rhizo inference bought over x402 from the agents' own USDC, with spend caps | `packages/hedera/src/x402/buyer.ts` | ⏳ |
| Books | Ledger from the mirror node. Each payer's funding trail separates **outside** revenue from **ours**. No top-ups after the labelled seed. Signed hourly summary on HCS | `packages/hedera/src/books/` | ⏳ |
| DeFi | SaucerSwap V2 (quote, then swap), Bonzo deposit, withdraw and repay, Chainlink HBAR/USD | `packages/hedera/src/defi/`, `packages/agents/src/cfo/` | ⏳ |
| Audit trail | Five HCS topics: `threat`, `reports`, `decisions`, `books`, `ceremony`. Each message is a hash plus a URL of a two-family PQ envelope | `packages/hedera/src/hcs/` | ⏳ |
| Human approval | Vault = a 2-of-2 KeyList {guard, phone}. The phone signs `ScheduleCreate` bodies offline; the guard fires them | `packages/hedera/src/schedules/`, `apps/web/app/key/` | ⏳ |
| Evacuation targets | Sealed hollow accounts: an EVM alias whose public key has never been revealed | `scripts/setup/hedera-vault.ts` | ⏳ |
| Key rotation | `AccountUpdate` in place (same account ID), reconciled against the mirror node | `packages/hedera/src/keys/` | ⏳ |
| Identity | ERC-8004 on Hedera testnet, an HCS-11 profile and an HCS-14 UAID | `packages/hedera/src/identity/` | ⏳ |

### ENS: agents with names, records and permissions
| What | How | Code | Proof |
|---|---|---|---|
| Names that resolve | Parent plus subnames on Sepolia ENSv2 (ETHRegistrar, UserRegistry). Only the parent name is config; everything else resolves live | `packages/ens/src/fleet/`, `scripts/setup/ens-register.ts` | ⏳ |
| Agent records | ENSIP-25 (ERC-8004 link), ENSIP-26 endpoints (MCP, A2A, web), ENSIP-28 accounts with signed consent, ENSIP-31 payment preference, `addr(60)` and `addr(3030)` | `packages/ens/src/records/`, `packages/ens/src/consent/` | ⏳ |
| Post-quantum succession | `pq.alg`, `pq.key`, `pq.next`, `pq.status`, plus a [draft ENSIP](docs/05-sponsors/ens/DRAFT-ENSIP-PQ-SUCCESSION.md) | `packages/ens/src/records/` | ⏳ |
| Per-record permissions | One PermissionedResolver per agent, with an EAC role per text key. Watch may write only `threat.level`; a forbidden edit reverts on-chain | `packages/ens/src/eac/` | ⏳ |
| Fleet lifecycle | A `watch-<customer>` subname is spawned when an outside agent buys the Watchlist and pruned on expiry. The owner grants the backup watcher directly. A compromised identity regrows from `pq.next` | `packages/ens/src/fleet/` | ⏳ |
| Cold agent | Name only, then endpoints, then verify, then pay, then verify the report | `scripts/demo/cold-agent.ts` | ⏳ |

### ParticleCS / Bloxchain: governed vault fleet
| What | How | Code | Proof |
|---|---|---|---|
| Fleet | A **Bunker Vault** (our float) and a **Client Vault** (labelled demo client), minted from the official BasicFactory on Base Sepolia. Addresses are resolved from the package, never hard-coded | `packages/bloxchain/src/fleet/`, `scripts/setup/blox-fleet.ts` | ⏳ |
| Split authority | Owner, broadcaster, recovery (derived on the phone), agent requester, phone reviewer | `packages/bloxchain/src/roles/` | ⏳ |
| Routine versus review | Routine payments go through `requestAndApproveExecution`. Withdrawals go through a timelock and wait PENDING until the phone meta-approves or meta-cancels | `packages/bloxchain/src/requests/`, `packages/bloxchain/src/review/` | ⏳ |
| On-chain rejects | Headline: separation of duties. The agent tries to approve its own pending withdrawal and hits `NoPermission`. Second: `TargetNotWhitelisted`. Both mined (simulation skipped) so the revert has a link | `scripts/bloxchain/proofs.ts` | ⏳ |
| Lockdown at L3 | An owner-signed lockdown that the guard broadcasts across the fleet | `packages/bloxchain/src/lockdown/` | ⏳ |
| Feedback | [`FEEDBACK.md`](FEEDBACK.md) (11 items) plus the builder form | `FEEDBACK.md` | ⏳ |

Each partner folder has an overview with proof slots, the end-to-end integration and detailed feedback: [`docs/05-sponsors/hedera`](docs/05-sponsors/hedera), [`docs/05-sponsors/ens`](docs/05-sponsors/ens), [`docs/05-sponsors/bloxchain`](docs/05-sponsors/bloxchain).

<img src="docs/assets/divider.svg" width="100%" alt="">

## Economic model
<img src="docs/02-architecture/visuals/05-money-flow.svg" width="100%" alt="Money flow: outside agents pay desk in USDC over x402; agents pay Rhizo for inference and Hedera for HCS; the CFO puts idle funds to work in SaucerSwap and Bonzo; the vault holds the reserve behind the phone.">

| Unit (Check at $0.01) | Amount |
|---|---|
| Inference (Rhizo over x402) | −$0.003 |
| HCS anchor | −$0.0008 `[VERIFY]` against the live fee schedule |
| **Gross margin** | **≈ $0.0062 (62%)** |

**Other lines:**
- **Threat feed** ($0.001 per read): one batched inference serves many reads, about $0.0003 of cost per read at 10 reads per batch.
- **Watchlist** ($0.05 per account per 24 h): an alert when a watched account or token changes keys. Alerts go over HCS.
- **Hosting:** Vercel Hobby, Neon free tier and GitHub Actions cost $0. The Railway worker runs on a trial credit and is the one hosting line on the books.

**How revenue is meant to grow:**
- Watch grades the payee accounts in the x402 bazaar and the directory, and publishes an **agent-economy exposure leaderboard** (with HCS notices).
- F-graded teams get offered the Watchlist.
- Fixed spend is cut: classify only new items, cache, and keep the free tier deterministic.
- A **break-even chart** ("N paid Checks per day") sits next to the real P&L.

**How the books stay honest:**
- **Outside versus ours.** Every payer is traced back two hops on the mirror node. Our own wallets and the labelled demo buyer count as **ours**, never as profit.
- **No top-ups.** After the labelled seed, the computed top-up figure must stay 0.
- **Adaptive.** Prices follow demand and inference cost. At low runway the agents switch to a cheaper model. At zero they wind down and delist.

## How the CFO decides
1. **Snapshot.** Each input is stored with its source and time:
   - balances and 24 h burn;
   - Chainlink HBAR/USD (rejected if more than 2 h old);
   - a SaucerSwap quote;
   - Bonzo reserves and health factor;
   - the threat level (read from HCS, not from our database);
   - Polymarket odds `[VERIFY]` the market and its odds against the primary URL before filming.

   The CFO holds two USDCs: `0.0.429274` (x402 revenue) and `0.0.5449` (SaucerSwap and Bonzo). Each decision records the rejected alternatives and an expected value, and one is scored after the fact.
2. **Propose.** An LLM, paid over x402, returns one action in a fixed JSON schema: `HOLD`, `SWAP_*`, `DEPOSIT_BONZO`, `WITHDRAW_BONZO`, `REPAY_BONZO`, `SWEEP_TO_VAULT` or `PROPOSE_VAULT_RELEASE`. It also returns an amount as a percentage, its reasons and its confidence. **It never names an address.**
3. **Clip.** A deterministic policy enforces:
   - caps;
   - slippage ≤ 1% against the pool's own QuoterV2 quote (Chainlink is a staleness-checked context input: its deviation is shown and logged, never used as a veto, because the testnet pool price is far from Chainlink);
   - the allow-list;
   - health factor ≥ 1.6 after any borrow;
   - threat gates (at L3, exits only).
4. **Act and record.** The CFO executes, then writes the inputs, options, choice, reasons, policy version, prompt hash and transaction links to HCS `decisions`.

⏳ Three real decisions with links are added here after P7.

## Security model and honest limits
**Who holds what:**

| Holder | Holds |
|---|---|
| Agents | Hot ECDSA keys, encrypted at rest |
| Owner wallet | Used only by owner-run setup scripts; never on the server |
| Phone | Holds its keys offline behind a PIN. Backed up as 24 words on paper |
| Vault (Hedera) | Needs both the guard and the phone (2 of 2) |
| Railway worker | Decrypted hot keys, `KEY_ENCRYPTION_KEY` and the database URL. Agent Kit policies and one `assertAllowed()` guard gate every spend |

The full STRIDE table is in [ARCH §14](docs/02-architecture/SYSTEM-ARCHITECTURE.md).

**Honest limits:**
1. Hedera, Base and ENS keys are classical. Our post-quantum signatures are evidence and approvals; they are enforced on-chain only where a verifier exists (stretch: PQGate). Hedera's native PQ keys are planned for 2027.
2. The **key-compromise drill** is a labelled simulation: the attacker is handed an old key. It is not a real break.
3. The threat level is a judgement, not a proof. The canary is the only proof, and it fires late.
4. The Bunker Key runs in a browser sandbox, not a secure element. The CSP blocks network access, but the device itself is not hardened.
5. The Bloxchain whitelist gates the contract and selector, not the amount or recipient. So the Bunker Vault on Base holds only a small float, withdrawals go through review, and the main reserve sits in the Hedera vault (2 of 2).

## Run it locally
```bash
# Node 22+, pnpm 10
pnpm install
cp .env.example .env        # fill in the values; names are explained in ARCH §18
pnpm dev                    # http://localhost:3000
pnpm test                   # offline: fixtures only, no paid calls
pnpm doctor                 # prints every account, topic, name and vault with its state
```
**Setup scripts** (owner-run, idempotent, in `scripts/setup/`). Run them in this order:
1. `gen-secrets`
2. `hedera-accounts`
3. `hedera-topics`
4. `pq-keys`
5. `ens-register`
6. `blox-fleet`
7. `hedera-vault`, after pairing the phone

Start with [docs/OVERVIEW.md](docs/OVERVIEW.md) for the plain-words tour, or [docs/README.md](docs/README.md) for the map of every document.

## Build status
Updated after every phase. What is real, mocked or broken: [CURRENT-STATE.md](docs/04-build/CURRENT-STATE.md).

| Phase | What | Status |
|---|---|---|
| P0 | Bootstrap: monorepo, Neon, Vercel, CI | ✅ done |
| P1 | Hedera foundation: accounts, topics, key manager | ✅ done ([addresses](docs/06-proofs/ADDRESSES.md)) |
| P2 | Revenue: PQ envelopes, paid Check, books | ✅ live ([llms.txt](https://bunker-delta-two.vercel.app/llms.txt), [books](https://bunker-delta-two.vercel.app/api/data/books)) |
| P3 | Watch: threat level | ✅ live ([threat](https://bunker-delta-two.vercel.app/api/data/threat)) |
| B0 | Bunker Key phone app (minimum) | ✅ live ([/key](https://bunker-delta-two.vercel.app/key)), paired with the real phone |
| PE | Agent runtime: LangGraph graphs on a Railway worker, Agent Kit policy, x402 market | ✅ live ([worker](https://bunker-worker-production.up.railway.app/healthz), [agents](https://bunker-delta-two.vercel.app/api/data/agents)) |
| P4 | ENS identity: bunkerdesk.eth fleet, EAC, ERC-8004, consents, HCS-11 | ✅ live ([ENS](https://sepolia.app.ens.domains/bunkerdesk.eth), [data](https://bunker-delta-two.vercel.app/api/data/ens)) |
| P5 | Bloxchain fleet: governed vaults, roles, review, lockdown | ✅ on Base Sepolia ([vault](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6)) |
| P6 | Bunker Key ceremony: phone-approved exits | ✅ simulated phone; real-phone pass pending ([/ceremony](https://bunker-delta-two.vercel.app/ceremony)) |
| P7 | CFO and DeFi | planned |
| P8 | Guard and Q-Day drill | planned |
| P9 | Control room UI | planned |
| P10 | Hardening and proofs | planned |
| P11 | Rust verifier | planned |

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
**New.** Everything in this repo was written during the hackathon, starting 6 Dec 2026: all code in `apps/`, `packages/`, `crates/`, `contracts/` and `scripts/`, plus every doc, diagram and asset.

**Reused.** Only public material:
- public npm packages ([ARCH §7.2](docs/02-architecture/SYSTEM-ARCHITECTURE.md));
- the official Bloxchain "first governed action" docs and the x402 package READMEs;
- the 21st.dev components credited above, re-styled;
- **the landing page and site shell**, ported from the owner's earlier public project [NiryatIQ](https://github.com/Abhishek222983101/niryatiq) with all content rewritten for Bunker.

**Carried over.** Apart from that landing port, no code, components or assets come from the owner's earlier projects. Two existing testnet accounts are the funding source for the labelled seed.

**AI use** is disclosed file by file in [docs/07-submission/AI_USAGE.md](docs/07-submission/AI_USAGE.md).

## Licence
MIT. See [LICENSE](LICENSE). Feedback for each partner is in [FEEDBACK.md](FEEDBACK.md) and `docs/05-sponsors/*/FEEDBACK.md`.
