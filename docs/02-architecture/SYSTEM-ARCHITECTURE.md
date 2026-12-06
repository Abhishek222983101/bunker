# Bunker: system architecture and plan of record

**Version:** 1.0, written 6 Dec 2026, 08:40–09:40 IST, for the ETHGlobal Agentic Markets hackathon (async, Classic "From Scratch" track).
**Owner:** Abhishek222983101.
**Deadline:** 22:30 IST (12:00 pm EST). Our internal cut-off is 21:30 IST.

**The four core documents:**

| Document | What it is |
|---|---|
| This file | What Bunker is, how it works and why, every module, every flow |
| [`DESIGN-KERNEL.md`](DESIGN-KERNEL.md) | The canonical names, IDs and rules (the shortest truth) |
| [`../04-build/BUILD-PLAN.md`](../04-build/BUILD-PLAN.md) | How we build it, phase by phase |
| [`../01-product/PRD.md`](../01-product/PRD.md) | What the sponsors demand, word for word, and the matrix of every requirement |

**Truth labels used everywhere:**

| Label | Meaning |
|---|---|
| `[CONFIRMED]` | The owner or the brief said it |
| `[OBSERVED]` | Measured or seen live |
| `[ASSUMED]` | Our inference |
| `[VERIFY]` | Check during the build |
| `[DECISION]` | Logged in `docs/04-build/DECISIONS.md` |

---

## Contents
0. [How to use this document](#0-how-to-use-this-document)
1. [Product on one page](#1-product-on-one-page)
2. [The problem, with dated evidence](#2-the-problem-with-dated-evidence)
3. [The solution](#3-the-solution)
4. [What the sponsors demand (gist), and where the verbatim text lives](#4-what-the-sponsors-demand)
5. [Master diagram](#5-master-diagram)
6. [Context, containers, deployment](#6-context-containers-deployment)
7. [Tech stack: polyglot, measured, and why](#7-tech-stack)
8. [Repository layout](#8-repository-layout)
9. [Modules in depth](#9-modules-in-depth)
10. [Data model (Neon Postgres)](#10-data-model)
11. [API surface](#11-api-surface)
12. [Key flows (sequence diagrams)](#12-key-flows)
13. [State machines](#13-state-machines)
14. [Security and threat model](#14-security-and-threat-model)
15. [Reliability and failure modes](#15-reliability-and-failure-modes)
16. [Performance budgets](#16-performance-budgets)
17. [Cost model](#17-cost-model)
18. [Configuration and secrets](#18-configuration-and-secrets)
19. [Sponsor integrations (summary)](#19-sponsor-integrations)
20. [Proof pipeline and judging](#20-proof-pipeline-and-judging)
21. [Demo plan (summary)](#21-demo-plan)
22. [New vs reused (ETHGlobal G11) and AI use (G13)](#22-new-vs-reused-and-ai-use)
23. [Open questions and VERIFY list](#23-open-questions-and-verify-list)
24. [References: links and local paths](#24-references)

---

## 0. How to use this document

**For a build agent:**
1. Read `AGENTS.md` (root) first.
2. Then read this file's §1, §3, §8 and the section of the module you are building (§9.x).
3. Then read the current phase in `docs/04-build/BUILD-PLAN.md`.
4. Do not read the whole of this file every session.

**For a human:** read §1–§3, look at the diagrams in §5, §6 and §12, then read `docs/OVERVIEW.md`.

**When this file changes:**
- If a behaviour, component, API, data shape or security rule changes, update the matching section here in the same commit, and add a line to `docs/04-build/DECISIONS.md` if the change is a reversal.
- Identifiers (names, IDs, prices) change in `DESIGN-KERNEL.md` first.

**Diagram sources:**
- Every Mermaid diagram here is also saved as a `.mmd` file in `docs/02-architecture/diagrams/` (the `<!-- mmd:name -->` marker before each block names the file).
- Rendered visual versions (made with the diagram-design skill) live in `docs/02-architecture/visuals/`.
- The animated SVGs for the README live in `docs/assets/`.

---

## 1. Product on one page

**One line.** When the math under the agent economy starts to crack, Bunker's agents move first, and get paid to help every other agent move.

**What it is.** A small company of AI agents on Hedera, ENS and Bloxchain. It sells post-quantum (PQ) readiness to other agents and practises what it sells with its own money.

| Part | What it does | Who pays |
|---|---|---|
| **Watch** | Reads the Q-Day evidence (NIST, NSA, CISA, IACR ePrint, arXiv, Polymarket odds). Classifies each item with an LLM bought over x402. Computes a **threat level 0–3**, signs it with two PQ families, and posts it to HCS and ENS | Other agents, $0.001 per read |
| **Check** | For any Hedera account, HTS token, EVM address or ENS name: who holds which classical keys, which public keys are exposed, who can mint or freeze, and whether a PQ succession is committed. Returns a grade A–F with actions, signed with ML-DSA-65 and SLH-DSA-128s and anchored on HCS | Other agents, $0.01 per Check |
| **Notary** | A two-family PQ countersignature plus an HCS timestamp for any receipt hash, so other agents' books stay provable after Q-Day | Other agents, $0.002 |
| **CFO** | Runs Bunker's own treasury on Hedera DeFi: SaucerSwap swaps, Bonzo deposit/withdraw, and a small borrow it guards against liquidation. Decides with an LLM; deterministic rules can veto | Itself (Smartest DeFi) |
| **Guard** | Rotates hot keys in place, fires exits committed in advance, locks down the Bloxchain vault fleet, flips ENS `pq.status`, runs the drill | Itself |
| **Bunker Key** | An offline phone that approves big moves by QR and animated QR, holding two PQ keys and a classical co-signing key | The owner |

**The safety rule: pre-committed exits** `[DECISION]`
- **Agents can pull the alarm. They can never pick the exit.**
- Humans commit exits while things are calm (evacuation destinations, the lockdown rule set, the next key), with two-family PQ signatures.
- Under threat, an agent may only fire one of those exits.
- What that gives, accurately:
  - pre-committed exits make the *agents* unable to pick destinations;
  - on Hedera the vault needs the phone co-signature;
  - on Base the loss is bounded by a small float (Bloxchain gates target and selector, not recipient or amount);
  - PQ signatures (ML-DSA-65 + SLH-DSA-128s) are attestations and evidence; on-chain enforcement is classical ECDSA until Hedera ships PQ keys;
  - the sealed (hollow, never-signed) accounts are the one quantum-safe-at-rest part;
  - key rotation is hygiene, not quantum protection.

**What is new.** These parts already exist elsewhere, so we do not claim them: two-family signatures, offline phone signers, canaries, risk scores (see research `13-PQ-DIRECTION.md §1`). What we claim:
1. **It acts before the break, on evidence and market odds.** Every canary project reacts after a break; a patient attacker never touches the canary.
2. **It is built for Hedera's own key model:**
   - in-place rotation (the account ID stays the same);
   - Schedules with a KeyList, carrying a human signature;
   - hollow EVM-alias accounts as sealed destinations whose public key has never been revealed;
   - HTS admin-key exposure.

   No PQ project covers Hedera's account and token model.
3. **PQ readiness is sold to agents inside a live economy, with real revenue.** The comparable in-event project we found shows activity only between its own accounts; Bunker separates outside payers from its own.
4. **The same pre-committed-exit rule runs on three chains:** Hedera Schedules, ENS `pq.next` with EAC, and a Bloxchain whitelist with review.

**Partners and tracks (three partner selections):**
- **Hedera** (one selection): Most Profitable Agent and Smartest DeFi Agent.
- **ENS**: Best Integration of AI Agents with ENSv2.
- **ParticleCS / Bloxchain**: Best Governed Agentic App.

---

## 2. The problem, with dated evidence

**Today's pain, first.** An agent about to pay or swap has no counterparty preflight: who can mint, freeze or wipe this token, or move this account's money? The Check answers that. USDC `0.0.429274` grading F is a real finding `[OBSERVED 6 Dec]`. Post-quantum exposure is the long-horizon reason.

**This week** (sources in `research/ideation/13-PQ-DIRECTION.md §2`). Every dated claim and quote below is `[VERIFY]` until the primary URL is opened before filming:

| Date | Event |
|---|---|
| 30 Nov 2026 `[VERIFY]` | Anthropic publishes four lattice papers that "lower long-term confidence in structured lattices". CIRG recommends hybrids across *different* math families |
| 2 Dec 2026 `[VERIFY]` | The NSA tells national-security system owners to "immediately accelerate" PQC. ONCD, NSA and CISA issue a joint statement |
| 3 Dec 2026 `[VERIFY]` | NIST asks organisations to "aggressively accelerate". Cloudflare moves full PQ to 2027 |

**Background:**
- **7 Oct 2026 `[VERIFY]`.** Justin Drake's "bunker mode": AI may recover ECDSA keys "in months not years".
- **Market odds.** Polymarket puts a quantum break of Bitcoin by end-2027 at 9% `[VERIFY]` (open the market URL before filming).

**Why Hedera's agent economy is exposed** `[OBSERVED on the mirror node, 6 Dec]`:
- Every Hedera account's public key is published by the mirror node. Shor's algorithm needs exactly that.
- USDC on testnet (`0.0.429274`): the admin, supply and freeze keys are each a single ED25519 key.
- USDC on mainnet (`0.0.456858`): the same keys are classical threshold lists.
- Whoever recovers those keys can mint USDC or freeze any holder.
- Hedera's native PQ account keys are planned for 2027.

**Why agents make it worse:**
- They sign around the clock, so their keys stay exposed.
- They hold money.
- They cannot keep an offline secret.
- Nobody reads the cryptanalysis for them, and AI now produces that research faster than people read it.

**Who feels the pain:**
- Every agent in this hackathon's economy: 58 directory entries, about 1,500 recent Blocky402 settlements `[OBSERVED 6 Dec]`.
- Teams that hold USDC or HBAR with single classical keys and no plan for what happens when the math cracks.

---

## 3. The solution

### 3.1 The loop
```
Watch ──level──▶ Guard ──fires exits──▶ Hedera / ENS / Bloxchain
  │                ▲                              ▲
  │ sells /threat  │ approvals (QR)               │ CFO moves money (DeFi)
  ▼                │                              │
Buyers ◀── Check / Notary (x402) ── desk ── earns USDC ── pays inference (x402)
```

### 3.2 Threat levels and responses
The canonical table is in the kernel. Here are the mechanics.

**Inputs.** Each input carries its source URL, fetch time and content hash:

| Input | Detail |
|---|---|
| Official advisories | NIST, NSA, CISA (RSS or news pages) |
| Cryptanalysis papers | IACR ePrint RSS; arXiv API query on `cs.CR`/`quant-ph` × (Shor, ECDLP, lattice, SIS/LWE, hash-based) |
| Market odds | Polymarket Gamma API, event "Quantum breaks Bitcoin by ___?" |
| Canary | Optional |

**Classification.** Each new item is classified by an LLM bought over x402 (Rhizo):
- Output fields: `{relevance 0–1, family ecdlp|lattice|hash|policy|other, severity 0–3, summary ≤ 200 chars}`.
- Items are batched, at most 5 per call.
- Item text is untrusted data: quoted, truncated to 2,000 characters, never treated as instructions.

**Score.** Deterministic and explainable:
```
paper_term  = max over items in last 14 d of severity × relevance × 0.5^(age_days / 7)
policy_term = 0.5 if an official advisory in the last 14 d uses urgency language ("immediately", "aggressively")
market_term = 0 (p < 5%) · 0.5 (5–15%) · 1 (15–30%) · 2 (> 30%)    // p = Polymarket break-by-end-2027
score       = paper_term + policy_term + market_term
level       = clamp(floor(score), 0, 3); canary tripped ⇒ 3
```

**Hysteresis.** The level rises at once and falls only after 24 h below the threshold.

**Drill override.** An operator-authenticated `drill_level` has an expiry and carries `drill: true` everywhere.

**Today's live inputs** (NSA 2 Dec, NIST 3 Dec, the lattice papers, Polymarket 9%) give roughly L1 [ASSUMED until the first real run]. The jump to L3 in the demo is a labelled drill.

### 3.3 Pre-committed exits on each chain
| Exit | Committed when calm, by the human | Fired under threat, by an agent | Why an attacker can't redirect it |
|---|---|---|---|
| **Hedera evacuation** `EXIT-1` | The phone signs a `ScheduleCreate(Transfer vault → sealed-1)` body, so the human sees exactly what they sign. The schedule waits on-chain, 1 of 2 signatures present | Guard adds its signature with `ScheduleSign`; the schedule executes at once | The vault needs 2 of 2 (guard + phone). Any other destination lacks the phone's signature. The schedule body cannot change |
| **Hedera key succession** | Fresh agent keys are generated and rotated in place at L1+ | Guard rotates (`AccountUpdate`) | The old key stops working at once (`INVALID_SIGNATURE`) |
| **ENS PQ succession** | The owner sets `pq.next` = sha256(next PQ public keys) | Guard reveals `pq.key`, which counts only if it hashes to `pq.next`, and sets `pq.status` | EAC: guard cannot write `pq.next`, `addr` or `payment-preference` (`EACUnauthorizedAccountRoles`) |
| **Bloxchain lockdown** | The owner pre-signs a lockdown meta-tx (it removes routine targets and revokes the requester grant) right before each take. It is bound to the vault's `txCounter`, so it stays valid only while the vault is idle `[OBSERVED in the docs, 6 Dec]` | Guard broadcasts it across the fleet. Fallback: the owner runs `scripts/bloxchain/lockdown.ts` | The whitelist and role grants live in the account contract. The agent's role is request-only. The loss is bounded by a small float, because the whitelist gates target and selector, not recipient or amount |
| **Bloxchain withdrawals** | n/a | Agent requests (`executeWithTimeLock`) → `PENDING` | Only the phone (REVIEWER) can meta-approve; it can also meta-cancel. The agent approving its own request reverts `NoPermission` (separation of duties) |

**Why Bunker never signs a bare `ScheduleSign` from the phone** `[DECISION]`:
- A `ScheduleSign` body holds only a schedule ID. An offline phone cannot check what that schedule contains, so a compromised laptop could show schedule A and get schedule B signed.
- We therefore have the phone sign the **`ScheduleCreate`** body, which embeds the inner transaction. The phone decodes it with `Transaction.fromBytes()`, checks the destination against its own exit list, and signs what it sees.
- The schedule is born carrying the human's signature and waits for the agent to fire it. This is exactly "agents pull the alarm".

### 3.4 Sealed accounts: the only quantum-safe-at-rest primitive available today
- On Hedera, every key on an account or token is public.
- An account created by transferring to an **EVM alias** (a "hollow account") exposes only `keccak256(pubkey)[12:]` until it signs for the first time.
- Shor's algorithm needs the public key, so a never-used alias is safe at rest. The key is revealed only in the transaction that moves the funds out again, the same reasoning as unused Bitcoin P2PKH addresses.
- Bunker's evacuation destinations `sealed-1` and `sealed-2` are hollow accounts whose keys exist only on the Bunker Key, derived from its seed.
- This is the one quantum-safe-at-rest part of the design. Everything else on-chain is classical ECDSA, and in-place key rotation is hygiene, not quantum protection.

### 3.5 The Bunker Key ceremony (the physical demo)
1. The laptop shows one QR: the request.
2. The phone, in airplane mode, scans it and shows the request in plain words.
3. The owner holds **Approve**. The phone signs:
   - ECDSA secp256k1: 64 B (Hedera / Base);
   - ML-DSA-65: 3,309 B;
   - SLH-DSA-SHA2-128s: 7,856 B, about 4–6 s in JS on a phone `[ASSUMED from 1.29 s on the laptop]`.
4. The phone answers with an **animated QR** (bc-ur fountain codes, about 11.3 KB, about 30–40 frames at 400 B per frame).
5. The laptop webcam reads it (zxing-wasm), checks every signature, and submits.

On screen: "ECDSA 64 B · ML-DSA-65 3,309 B · SLH-DSA-128s 7,856 B". This shows why post-quantum costs bandwidth, and why we use two math families.

### 3.6 The key-compromise drill (a labelled simulation)
- **The premise:** the attacker bot is handed an old classical key. This is a simulation, not a real break of ECDSA.
- **What the attacker tries:**
  - a Hedera transfer with the rotated key → `INVALID_SIGNATURE` at precheck, shown live;
  - a Hedera schedule moving the vault → stays pending forever, because it lacks the phone signature (visible on HashScan);
  - Bloxchain calls with the agent key, sent with `simulationMode:'skip'` so the reverts are on-chain → `NoPermission` (the agent approving its own pending withdrawal, the headline) and `TargetNotWhitelisted`;
  - an ENS edit with the stolen watch key → `EACUnauthorizedAccountRoles`.
- **Meanwhile, the owner's path passes:**
  - `EXIT-1` executes;
  - the phone meta-cancels the attacker's pending withdrawal and meta-approves the owner's;
  - the guard identity is regrown from `pq.next`.

---

## 4. What the sponsors demand
**Verbatim texts:**
- Appendix A of `docs/01-product/PRD.md`, copied on 6 Dec from the ETHGlobal prize pages.
- `docs/01-product/SPONSOR-MATRIX.md`: one row per requirement, with status and proof link.

### Gist (what judges will actually check)
**ETHGlobal (applies to all):**
- 2–4 min video, at least 720p, own voice, no TTS, no speed-up, not filmed on a phone.
- A public repo with real commit history.
- AI use disclosed file by file, with the spec, prompts and planning files included.
- Up to 3 partners.
- Submit by 22:30 IST.

**Hedera Most Profitable Agent:**
- An agent with **its own account that earns and spends**.
- **Revenue from counterparties other than the builder.**
- It pays for its own inference, data and compute.
- No top-ups.
- A ledger on HashScan.
- A README covering setup, architecture and the **economic model**.
- A video of the agent earning and spending.
- Extras: mainnet, other teams' agents as payers, the ledger on HCS, discovery (UCP or a directory), ERC-8004 / HCS-14.

**Hedera Smartest DeFi Agent:**
- An AI agent that **decides and executes at least one DeFi action** on Hedera.
- A README explaining **how it decides**.
- A video of a decision followed by its action.
- Extras: live data, guardrails or human approval, an HCS audit trail, multiple agents, paying for data over x402, identity.

**ENS:**
- ENS must **visibly improve identity and discoverability**.
- Names registered on Sepolia or mainnet, and they resolve.
- **No hard-coded values.**
- **A working live demo**; a video alone won't qualify.
- Prose ideas: fleet subtree (spawn, prune, regrow), EAC delegation, MCP/A2A endpoints, a registry link, accounts with signed consent, payment preferences.

**Bloxchain:**
- The **latest public SDK and contracts with official addresses**.
- **At least one governed Account on an official network.**
- A repo with explorer links.
- A video showing **an allowed and a rejected action enforced on-chain**.
- A **root `FEEDBACK.md`** and the feedback form.
- Prose ideas: multiple actors, fleets, review-before-settle, composable stacks.

### Coverage summary
Full table: `SPONSOR-MATRIX.md`.

| Track | Rows | Planned | Owner's call |
|---|---|---|---|
| ETHGlobal G | 15 | 15 | — |
| MPA | 5 Q · 5 X · 6 H | all except X1 | X1 mainnet |
| SDA | 3 Q · 6 X · 3 H (+2 not used) | all; H2 stretch | — |
| ENS | 4 Q · 1 X · 9 H | all except X1 | X1 mainnet |
| Bloxchain | 5 Q · 6 H | all; H6 not needed | — |

---

## 5. Master diagram
<!-- mmd:00-master -->
```mermaid
flowchart LR
  subgraph PEOPLE["People and outside agents"]
    OWNER["Owner on laptop"]
    PHONE["Bunker Key<br/>offline phone PWA"]
    BUYERS["Other teams' agents<br/>x402 buyers"]
    JUDGE["Judge or cold agent<br/>starts from a name"]
  end

  subgraph WEB["apps/web on Vercel"]
    UI["Control room UI<br/>/ check threat books decisions<br/>fleet drill proofs how"]
    CER["/ceremony<br/>QR out, webcam in"]
    PAID["x402 routes<br/>/api/x402/check threat notary"]
    OPEN["free, MCP, discovery<br/>/api/free /api/mcp /.well-known /llms.txt"]
    TICK["/api/agent/tick<br/>manual fallback, CRON_SECRET"]
  end

  subgraph AGENTS["packages/agents"]
    WATCH["watch<br/>threat level 0-3"]
    DESK["desk<br/>check, notary"]
    CFO["cfo<br/>DeFi decisions"]
    GUARD["guard<br/>rotate, exits, lockdown, drill"]
  end

  subgraph CORE["packages/core"]
    PQ["PQ envelopes<br/>ML-DSA-65 + SLH-DSA-128s"]
    POLICY["policy engine<br/>caps, vetoes, exits only"]
  end

  DB[("Neon Postgres<br/>encrypted keys, reports, ledger,<br/>decisions, ceremonies, proofs")]

  subgraph HEDERA["Hedera testnet"]
    ACCTS["accounts<br/>desk watch cfo guard<br/>vault KeyList 2 of 2<br/>sealed-1 sealed-2 hollow"]
    HCS["HCS topics<br/>threat reports decisions books ceremony"]
    SCHED["Schedules<br/>EXIT-1 and proposals"]
    DEFI["SaucerSwap V2, Bonzo,<br/>Chainlink HBAR/USD"]
    IDENT["ERC-8004 registry<br/>HCS-11 profile, HCS-14 UAID"]
    MIRROR["Mirror node REST"]
  end

  subgraph ECON["x402 economy"]
    B402["Blocky402 facilitator<br/>and bazaar directory"]
    RHIZO["Rhizo inference<br/>0.003 USD per call"]
  end

  subgraph ENS["Ethereum Sepolia, ENSv2"]
    NAMES["parent.eth + subnames<br/>UserRegistry"]
    RESOLVERS["PermissionedResolver per agent<br/>EAC record rights"]
  end

  subgraph BLOX["Base Sepolia, Bloxchain"]
    VAULTS["BasicAccount fleet<br/>Bunker Vault, Client Vault"]
  end

  FEEDS["Evidence feeds<br/>NIST NSA CISA ePrint arXiv<br/>Polymarket odds"]
  TWILIO["Twilio voice<br/>owner's number only"]

  BUYERS -->|"pay USDC over x402"| PAID
  PAID -->|"verify, settle"| B402
  PAID --> DESK
  JUDGE --> NAMES
  JUDGE --> OPEN
  OWNER --> UI
  OWNER --> CER
  PHONE <-->|"QR in, animated QR out"| CER
  TICK --> WATCH
  TICK --> CFO
  TICK --> GUARD
  WATCH --> FEEDS
  WATCH -->|"x402"| RHIZO
  DESK -->|"x402"| RHIZO
  CFO -->|"x402"| RHIZO
  DESK --> PQ
  WATCH --> PQ
  CFO --> POLICY
  GUARD --> POLICY
  DESK --> HCS
  WATCH --> HCS
  CFO --> HCS
  CFO --> DEFI
  CFO --> SCHED
  GUARD --> SCHED
  GUARD --> ACCTS
  CER --> SCHED
  CER --> VAULTS
  GUARD --> VAULTS
  WATCH -->|"threat.level"| RESOLVERS
  GUARD -->|"pq.status pq.key"| RESOLVERS
  GUARD --> NAMES
  DESK --> IDENT
  GUARD --> TWILIO
  UI --> MIRROR
  WATCH --> DB
  DESK --> DB
  CFO --> DB
  GUARD --> DB
  UI --> DB
  B402 -->|"settles USDC"| ACCTS
```

**How to read it:**
- **Money comes in** on the left (buyers → x402 → desk).
- **Money goes out** to Rhizo (inference) and Hedera DeFi (CFO).
- **Authority** flows from the phone (ceremony) and from the pre-committed exits.
- **Proof** goes to HCS, ENS and the explorers.
- Neon holds the operational state (idempotency, encrypted keys, caches). **The chains hold the truth.**

---

## 6. Context, containers, deployment

### 6.1 Context
<!-- mmd:01-context -->
```mermaid
flowchart TB
  B["Buyer agents<br/>other teams"] -->|"x402 USDC"| BK(("Bunker"))
  J["Judges and cold agents"] -->|"resolve name, free check, proofs"| BK
  O["Owner"] -->|"operate, approve on phone"| BK
  BK -->|"buys inference, data"| R["Rhizo and other x402 sellers"]
  BK -->|"accounts, HCS, schedules, DeFi"| H["Hedera testnet"]
  BK -->|"names, records, EAC"| E["ENS on Sepolia"]
  BK -->|"governed vault fleet"| X["Bloxchain on Base Sepolia"]
  BK -->|"reads"| F["NIST, NSA, CISA, ePrint, arXiv, Polymarket"]
  BK -->|"L3 alert call"| T["Twilio"]
```

### 6.2 Containers
<!-- mmd:02-containers -->
```mermaid
flowchart LR
  subgraph V["Vercel project: bunker (Next.js 16, Node 22 functions, iad1)"]
    P["Pages (RSC + client islands)"]
    RH["Route handlers<br/>x402, free, MCP, tick, ceremony, drill, data"]
    PWA["/key PWA<br/>service worker, CSP connect-src none"]
  end
  WK["Railway worker (apps/worker)<br/>LangGraph agents, mirror poll every 3 s"] --> N
  GH["GitHub Actions<br/>watchdog only"] -->|"checks worker heartbeat; tick route is a fallback"| RH
  RH --> N[("Neon Postgres<br/>us-east-1, serverless driver")]
  P --> RH
  RH --> HED["Hedera: consensus nodes via SDK,<br/>mirror node REST, hashio JSON-RPC"]
  RH --> SEP["Sepolia RPC, ENS contracts"]
  RH --> BASE["Base Sepolia RPC, Bloxchain"]
  RH --> FAC["Blocky402 API"]
  RH --> RZ["Rhizo API (x402)"]
  RH --> TW["Twilio API"]
  L["Laptop browser<br/>/ceremony + webcam"] --> P
  PH["Phone browser<br/>/key installed, airplane mode"] -. "no network: QR only" .- L
  CLI["scripts/* run locally by the owner<br/>setup, owner-signed actions"] --> HED
  CLI --> SEP
  CLI --> BASE
  RUST["crates/pqverify<br/>independent verifier CLI"] -. "reads reports" .- P
```

### 6.3 Deployment
<!-- mmd:03-deployment -->
```mermaid
flowchart TB
  DEV["Owner laptop<br/>pnpm, tsx scripts, cargo, Playwright"] -->|"git push main"| GHR["GitHub: Abhishek222983101/bunker (public)"]
  GHR -->|"Vercel Git integration"| VC["Vercel Hobby<br/>bunker-*.vercel.app"]
  GHR --> GHA["GitHub Actions<br/>heartbeat.yml, ci.yml"]
  GHA -->|"watchdog"| VC
  VC --- RW["Railway worker<br/>apps/worker, always on"]
  RW --> NEON
  VC --> NEON[("Neon free tier<br/>project bunker")]
  VC --> NETS["Hedera testnet · Sepolia · Base Sepolia"]
  PHONE["Bunker Key phone<br/>PWA cached once, then airplane mode"] -. "QR only" .- DEV
```

**Environments.**
- One deployed environment, named "testnet-prod".
- Local development uses the same Neon database on a branch: `neon branch dev`.
- Testnets only `[CONFIRMED D10: no mainnet spend]`.

---

## 7. Tech stack

### 7.1 Why the stack looks like this
Measured on 6 Dec (kernel table).

**Almost every operation is network-bound:**

| Operation | Time |
|---|---|
| Hedera consensus and receipt | about 3–5 s |
| Mirror node read | 100–400 ms |
| x402 verify plus settle | about 3–6 s |
| LLM call | 1–4 s |

Language speed does not matter for those. What matters is concurrency, small cold starts and zero ops. So we use **TypeScript on Node 22** for orchestration, deployed as Vercel functions.

**Three places where something else earns its keep:**

| Hot spot | Measured | Decision |
|---|---|---|
| SLH-DSA-SHA2-128s signing | **1,291 ms** in JS on the laptop. A phone is likely 3–5× slower | **Rust (`crates/pqverify`)**, an independent verifier. A WASM build of the signer is used only if it beats JS by 2.5× or more (gate in BUILD-PLAN P11). Until then the server signs 128s *after* the response (`after()`), and the phone shows a "sealing" progress bar |
| Correctness of a brand-new FIPS 204/205 implementation | n/a | A **second implementation** (Rust `fips204`/`fips205` or RustCrypto) re-verifies every published signature, so one library's bug can't silently pass |
| On-chain verification of PQ signatures | n/a | **Solidity**, stretch only: `contracts/PQGate.sol` on Base Sepolia, if the existing ML-DSA verifier's ABI checks out |

We do not add Python, Go or Java: there is no CPU-bound path that needs them, and each runtime would add a deploy target on a one-day build.

### 7.2 Versions (npm `latest` on 6 Dec 09:00 IST unless pinned)
| Layer | Package | Version | Why |
|---|---|---|---|
| Runtime | Node.js | **22.23.4 or newer** | Local, Vercel and Railway. Agent Kit `engines` requires it `[OBSERVED 6 Dec]` |
| Package manager | pnpm workspaces | 10.28.2 | Monorepo, strict lockfile |
| Web | `next` / `react` | 16.5.0 / 19.3.1 | App Router, route handlers, RSC, `after()` |
| Styling | `tailwindcss` | 4.3.5 | Tokens in `@theme` |
| Motion | `motion` | 15.0.1 | Small, `prefers-reduced-motion` aware |
| Icons | `lucide-react` | latest | — |
| Validation | `zod` | 4.6.7 | Every input, every LLM output |
| Hedera SDK | `@hiero-ledger/sdk` | **2.90.1 (pinned)** | `@x402/hedera` pins it; one SDK instance only |
| x402 | `@x402/core`, `@x402/hedera`, `@x402/fetch`, `@x402/next`, `@x402/extensions` | 2.33.0 | v2 protocol (Blocky402 rejects v1) |
| x402 paywall | `@x402/paywall` | 2.33.0 | A peer of `@x402/next` `[OBSERVED 6 Dec]` |
| Hedera agents | `@hashgraph/hedera-agent-kit` | 4.2.0 | The agents' tool layer (Hedera's named tool) |
| Agent Kit LangChain wrapper | `@hashgraph/hedera-agent-kit-langchain` | 2.1.0 | Used instead of `-ai-sdk` `[OBSERVED 6 Dec]` |
| Agent graphs | `langchain`, `@langchain/langgraph` | latest | One graph per agent (§25) |
| Graph checkpoints | `@langchain/langgraph-checkpoint-postgres`, `pg` | 1.2.0 / latest | Checkpoints in Neon `[OBSERVED 6 Dec]` |
| Hedera standards | `@hashgraphonline/standards-sdk` | 0.1.192 | HCS-11 profile, HCS-14 UAID |
| EVM | `viem` | 2.58.10 | ENS (Sepolia), Bloxchain (Base), Hedera JSON-RPC |
| ENS | `@ensdomains/ensjs` | 5.4.0 | ENSv2 actions (`createSubname`, …) |
| Bloxchain | `@bloxchain/sdk` / `@bloxchain/contracts` | 2.0.2 / 2.0.0 | Official addresses JSON |
| PQ crypto | `@noble/post-quantum` | 0.7.1 | ML-DSA-65, SLH-DSA-SHA2-128s (audited family) |
| Classical crypto | `@noble/curves`, `@noble/hashes` | latest | secp256k1, keccak, sha384 |
| Canonical JSON | `canonicalize` (RFC 8785) | latest | Stable payload hashes |
| QR | `qrcode` | 1.5.4 | Render |
| QR scan (laptop) | `zxing-wasm` | 3.1.8 | Fast multi-frame decode at 720p |
| QR scan (phone) | `BarcodeDetector` → `jsqr` fallback | — | No network fetch, so the CSP `connect-src 'none'` is not violated |
| Animated QR | `@ngraveio/bc-ur` | 1.1.13 (stable `UREncoder`/`URDecoder`) | Fountain codes |
| DB | `@neondatabase/serverless` + `drizzle-orm` | 1.2.2 / 0.45.4 | Typed SQL, HTTP driver for functions |
| MCP | `mcp-handler` + `@modelcontextprotocol/sdk` | 2.5.0 / 1.32.2 | `/api/mcp` |
| LLM client | `openai` (pointed at Rhizo, which is OpenAI-compatible) | 7.71.0 | Wrapped by x402 `fetch` |
| Calls | `twilio` | 6.4.0 | L3 alert to the owner |
| Graph | `d3-force` (+ canvas) | latest | Economy map |
| Rust | `fips204`, `fips205` (or RustCrypto `ml-dsa`, `slh-dsa`), `serde`, `clap` | `[VERIFY]` | `crates/pqverify` |
| Tests | `vitest`, `@playwright/test` | latest | Unit plus UI smoke |
| Scripts | `tsx` | latest | Setup, demo, ops |

### 7.3 Frontend and backend at a glance
| Concern | Frontend (apps/web, client) | Backend (route handlers + packages) |
|---|---|---|
| Rendering | RSC for static shells; client islands for live panels | — |
| Live data | SWR polling every 5 s on live panels and 30 s elsewhere; optimistic UI for operator actions | JSON endpoints read from Neon (ms), never from chains on the hot path |
| Chain reads | Links to HashScan, BaseScan and the ENS app; values shown come from our API | Mirror node, viem `publicClient` and Universal Resolver, cached 15–60 s in Neon |
| Chain writes | None from the browser, except the ceremony submit, which posts phone signatures to the API | SDKs with keys decrypted per request (AES-256-GCM) and zeroed after use |
| Auth | Operator cookie for `/ceremony` and `/drill` actions | `OPERATOR_TOKEN` (constant-time compare), `CRON_SECRET` for tick, x402 for paid routes |
| Errors | Plain-language toasts; the work is kept; retry | Typed errors (`BunkerError{code, retryable}`), and an idempotency key on every mutation |

---

## 8. Repository layout
```
bunker/
├─ AGENTS.md                 # agent router (≤60 lines): read order, rules, after-each-step loop
├─ CLAUDE.md                 # "@AGENTS.md"
├─ README.md                 # judge-facing landing page (visual, proofs first)
├─ FEEDBACK.md               # root feedback (Bloxchain requires this location)
├─ docs/06-proofs/PROOFS.md                 # every requirement ID → explorer link (generated from docs/06-proofs/proofs.json)
├─ docs/07-submission/AI_USAGE.md               # where and how AI was used, file by file (ETHGlobal G13)
├─ llms.txt                  # agent-readable index of the repo and live endpoints
├─ .env.example              # names only
├─ apps/
│  └─ web/                   # Next.js 16
│     ├─ app/
│     │  ├─ (site)/          # /, check, threat, books, decisions, fleet, drill, proofs, how/[[...p]]
│     │  ├─ ceremony/        # laptop side of the Bunker Key
│     │  ├─ key/             # phone PWA (own layout, manifest, service worker, strict CSP)
│     │  ├─ api/
│     │  │  ├─ x402/{check,threat,notary}/route.ts
│     │  │  ├─ free/check/route.ts
│     │  │  ├─ mcp/[transport]/route.ts
│     │  │  ├─ agent/tick/route.ts
│     │  │  ├─ ceremony/{request,submit}/route.ts
│     │  │  ├─ drill/[step]/route.ts
│     │  │  ├─ data/{books,threat,decisions,fleet,proofs,economy}/route.ts
│     │  │  └─ r/[id]/route.ts              # signed report / envelope JSON
│     │  ├─ .well-known/{ucp,agent.json,agent-card.json,agent-registration.json}/route.ts
│     │  ├─ llms.txt/route.ts
│     │  └─ openapi.json/route.ts
│     ├─ components/         # ui/ (tokens), landing/, live/, ceremony/, charts/
│     ├─ lib/                # api client, formatters, explorer links
│     └─ public/             # icons, alert audio, key.webmanifest, sw.js
├─ packages/
│  ├─ core/                  # pure TS, no network: types, zod, pq/, policy/, threat/, grade/, canonical/
│  ├─ hedera/                # client, keys/, accounts/, hcs/, schedules/, mirror/, books/, x402/, defi/, identity/
│  ├─ ens/                   # resolve/, records/, eac/, fleet/, erc8004/, consent/
│  ├─ bloxchain/             # fleet/, roles/, guard/, requests/, review/, lockdown/
│  ├─ agents/                # watch/, desk/, cfo/, guard/, alert/, tick.ts, prompts/
│  └─ db/                    # drizzle schema, migrations, queries
├─ crates/
│  └─ pqverify/              # Rust CLI: verify envelopes independently (optional WASM signer)
├─ contracts/                # stretch: PQGate.sol (Foundry)
├─ scripts/
│  ├─ setup/                 # owner-run, idempotent: accounts, topics, vault, ENS, Bloxchain fleet
│  ├─ demo/                  # cold-agent.ts, outside-buyer.ts (labelled), drill-*.ts
│  └─ ops/                   # doctor.ts, sponsor-check.ts, proofs-sync.ts, books-audit.ts
├─ docs/05-sponsors/
│  ├─ hedera/                # README, INTEGRATION, FEEDBACK
│  ├─ ens/                   # README, INTEGRATION, FEEDBACK, DRAFT-ENSIP-PQ-SUCCESSION
│  └─ bloxchain/             # README, INTEGRATION, FEEDBACK (pointer to root)
├─ docs/
│  ├─ README.md              # docs map
│  ├─ OVERVIEW.md            # human-readable concept of every phase and key code
│  ├─ architecture/          # SYSTEM-ARCHITECTURE, DESIGN-KERNEL, diagrams/*.mmd, visuals/
│  ├─ product/               # PRD (verbatim), SPONSOR-MATRIX, SCENARIOS
│  ├─ build/                 # BUILD-PLAN, BUILD-LOG, CURRENT-STATE
│  ├─ design/                # DESIGN-SYSTEM, COMPONENTS, README-VISUALS, 21st-wishlist
│  ├─ submission/            # DEMO-SCRIPT, SUBMISSION (form text), OUTREACH
│  ├─ planning/              # DECISIONS, OPEN-QUESTIONS, prompts export (G14)
│  └─ assets/                # banner.gif, *.svg, demo-*.gif
└─ .github/workflows/        # ci.yml, heartbeat.yml
```

**Hygiene rules:**
- `.claude/`, `graft/`, `.env*` and the private prompt log are gitignored.
- `.gitattributes` marks `docs/**`, `docs/05-sponsors/**`, `*.md` and `*.svg` as documentation, so GitHub's language bar shows the code (TypeScript, Rust, Solidity). Without it, generated HTML and SVG would dominate the bar.
- No skill folders, no downloaded HTML, no research dumps in the repo.

---

## 9. Modules in depth

### 9.1 `packages/core`: pure logic, no network
**PQ envelopes** (`core/pq/`) are the one format every signed thing uses:
```ts
type Envelope = {
  v: 1;
  kind: 'threat' | 'report' | 'notary' | 'decision' | 'ceremony' | 'commit' | 'ledger';
  signer: string;                 // ENS name, e.g. "check.bunkerdesk.eth"
  key_id: string;                 // hex(sha256(pk_mldsa65 || pk_slh128s))[0:32]
  created_at: string;             // ISO-8601 UTC
  payload_sha384: string;         // hex SHA-384 of RFC 8785 canonical JSON of the payload
  sigs: {
    ml_dsa_65: string;            // base64, 3,309 B
    slh_dsa_sha2_128s: string | { pending: true };   // base64, 7,856 B (may arrive async)
    secp256k1?: string;           // hex r||s, when a classical co-sign exists
  };
  anchors?: { hcs?: { topic: string; seq: number; ts: string }; ens?: { name: string; tx: string } };
  drill?: true;
};
```
- **Message signed by both PQ algorithms:** `utf8("bunker/v1/" + kind) ‖ 0x00 ‖ payload_sha384_bytes`. This is domain separation, so a report signature can never pass as a ceremony approval.
- **Payload** is stored next to the envelope; anyone can recompute the hash.
- **API order in noble 0.7.1** `[OBSERVED in the 6 Dec benchmark]`: `sign(msg, secretKey)`, `verify(sig, msg, publicKey)`, `keygen(seed)`. ML-DSA seeds are 32 B; SLH-DSA-128s seeds are 48 B.
- **`key_id` and `pq.key`:** an agent's PQ public keys are published at `/r/keys/<agent>`, and their sha256 is the ENS `pq.key` record. `pq.next` commits to the next set.
- **Key derivation** (agents: server-generated; Bunker Key: from the phone seed):
  ```
  seed (32 B) → HKDF-SHA256(seed, info) →
    "bunker/mldsa65/<n>"  32 B  → ml_dsa65.keygen
    "bunker/slh128s/<n>"  48 B  → slh_dsa_sha2_128s.keygen
    "bunker/secp256k1/<label>" 32 B → secp256k1 (reduce mod n, retry if 0)
  ```
  `n` is the generation. Generation `n+1` is what `pq.next` commits to.

**Policy engine** (`core/policy/`):
- **Shape:** a pure function `evaluate(intent, context) → { verdict: 'allow' | 'clip' | 'veto', amount?, reasons[] }`.
- **Rules are data**, in `core/policy/rules.ts`, versioned. Each decision record stores the rule version.
- **Built-in rules:**
  - per-action cap: at most 20% of the acting account's value;
  - daily notional cap;
  - slippage at most 1% against the pool's own QuoterV2 quote (Chainlink is a staleness-checked context input; its deviation is shown and logged, never a veto, because the testnet pool is about 3.5× off Chainlink `[OBSERVED 6 Dec]`);
  - token allow-list: HBAR, WHBAR, USDC `0.0.429274` (x402 revenue) and USDC `0.0.5449` (DeFi);
  - Bonzo health factor must stay at or above 1.6 after any action;
  - threat-level gates: at L2+ no new deposits or borrows; at L3 only exits;
  - **the exit rule:** destinations must be in the committed exit list, or an internal account. Agents can never add exit destinations.
- **Tests:** property tests (vitest + fast-check) prove that no intent gets around the exit rule.

**Threat model** (`core/threat/`):
- `score(items, advisories, market, canary, now) → { score, level, terms }`, using the formula in §3.2.
- `withHysteresis(prev, next, lastBelowAt)`.
- Pure, with fixtures from real 6 Dec items.

**Grading** (`core/grade/`): `grade(findings) → { grade: 'A'..'F', points, actions[] }`.

| Finding | Points |
|---|---|
| Single classical key controls supply/freeze/wipe/admin of a token with holders | −40 |
| Account or address with an exposed public key holding more than $1k (testnet: more than 1,000 HBAR) | −25 |
| No PQ succession committed (`pq.next` absent) | −15 |
| Hot key unrotated more than 30 d while threat ≥ L1 | −10 |
| Funds at rest in sealed (hollow, never-signed) accounts | +15 |
| KeyList or threshold with a cold member | +10 |
| `pq.next` committed and `pq.key` verifies | +15 |

- The grade is computed from 100 plus the sum: A ≥ 90 · B ≥ 75 · C ≥ 60 · D ≥ 45 · E ≥ 30 · F < 30.
- Every finding lists its evidence (mirror-node URL, RPC call) and a one-line action.

**Config** (`core/config.ts`) is the one zod-parsed object from env. Only the ENS parent name is "identity config"; everything else is resolved live.

### 9.2 `packages/hedera`
| Module | Responsibility | Key calls |
|---|---|---|
| `client.ts` | One SDK client per network, operator per call (never global), timeouts, retries (`BUSY`, `PLATFORM_TRANSACTION_NOT_CREATED`) | `Client.forTestnet()`, `setMaxAttempts` |
| `keys/` | Key manager: encrypted storage, `getActiveKey(agent)`, `rotate(agent)`, reconciliation with the mirror node | `AccountUpdateTransaction().setKey(newPub).sign(old).sign(new)` |
| `accounts/` | Create agent accounts (ECDSA), the vault (`KeyList` threshold 2), sealed hollow accounts (transfer to EVM alias), USDC association | `AccountCreateTransaction`, `TokenAssociateTransaction` |
| `hcs/` | Create topics (submit key = agent key), publish envelopes (hash + URL, one chunk ≤ 1,024 B), read back from the mirror node | `TopicCreateTransaction`, `TopicMessageSubmitTransaction` |
| `schedules/` | Build a frozen single-node `ScheduleCreate` for the phone; attach the phone signature; submit; `ScheduleSign` to fire; status from the mirror node `/api/v1/schedules/{id}` | `ScheduleCreateTransaction().setScheduledTransaction(tx).setExpirationTime(...)`, `addSignature(pub, sig)` |
| `mirror/` | Typed REST client with paging (`links.next`) and backoff on 429 | `/api/v1/accounts`, `/transactions`, `/tokens`, `/topics/{id}/messages`, `/schedules` |
| `books/` | Ledger sync and classification (§9.2.1) | mirror only |
| `x402/seller.ts` | Resource server: Blocky402 facilitator, `ExactHederaScheme` (server), bazaar extension, verify → work → settle → respond, idempotency | `x402ResourceServer`, `HTTPFacilitatorClient`, `declareDiscoveryExtension` |
| `x402/buyer.ts` | Per-agent paying `fetch` with per-payment caps, a daily cap from the ledger, an asset policy (USDC first) | `wrapFetchWithPayment`, `setSpendControls`, `registerPolicy` |
| `defi/saucerswap.ts` | Quote (QuoterV2 `0.0.1390002`) and `exactInput` swap (router `0.0.1414040`, WHBAR `0.0.15058`). The DeFi USDC is `0.0.5449` (`0x…1549`), not x402 USDC `0.0.429274`; no WHBAR → 429274 pool exists, and WHBAR → 5449 exists only at fee 3000 `[OBSERVED 6 Dec]`. The CFO holds both USDCs | `ContractExecuteTransaction` or the Agent Kit SaucerSwap plugin |
| `defi/bonzo.ts` | Aave-v2 LendingPool `0.0.4999355`: deposit, withdraw, borrow, repay, `getUserAccountData`. Reserves: XSAUCE, USDC (5449), KARATE, HBARX, SAUCE, WHBAR `[OBSERVED 6 Dec]`. The liquidation guard (health-factor watch on a small borrow) is required | viem over hashio JSON-RPC, or `ContractExecuteTransaction` |
| `defi/chainlink.ts` | HBAR/USD `latestRoundData`, staleness check on `updatedAt`. Context only, never a veto | viem `readContract` (hashio) |
| `identity/` | ERC-8004 `register(agentURI)` (`0x8004A818…`); HCS-11 profile topic + account memo; HCS-14 UAID | viem (hashio, ECDSA account), standards-sdk |

#### 9.2.1 Books (the Most Profitable Agent ledger)
- **Sync:**
  - For each of our accounts, page `GET /api/v1/transactions?account.id=<id>&order=asc&timestamp=gt:<cursor>`.
  - Store one `ledger_lines` row per (tx, account, asset), with a HashScan link.
  - Fees come from `charged_tx_fee` where our account is the payer.
- **Classification** (deterministic, in this order):
  1. `internal`: both sides are our accounts.
  2. `seed`: inbound from a labelled owner source (operator `0.0.11332739`, labelled demo buyer `0.0.11333306`, the owner's EVM aliases) before the "books open" timestamp.
  3. `revenue`: inbound USDC to `desk` in a transaction paid by the facilitator (`0.0.7162784`) that matches a `payments` row. The counterparty is the original payer.
  4. `cost.inference`: outbound USDC to known inference sellers (Rhizo payee `0.0.11716689`).
  5. `cost.data`: outbound USDC to other x402 sellers (a `payments_out` row exists).
  6. `cost.network`: `charged_tx_fee` in HBAR, valued at Chainlink HBAR/USD at sync time (labelled approximate).
  7. `defi`: swaps, deposits and withdrawals (value-neutral; fees and slippage go to `cost.network` or `cost.defi`).
  8. `other`: shown, never hidden.
- **Outside vs ours:**
  - For each paying counterparty, walk its funding trail: the first inbound HBAR/USDC senders, depth ≤ 2.
  - Any sender in the `OURS` list → `ours`. Faucet or unknown → `outside`.
  - The trail is stored in `counterparties.funding_trail` and shown in the UI.
- **Figures:**
  - **profit** = outside revenue − (inference + data + network + defi costs);
  - **runway (days)** = spendable value / 24 h burn.
  - "Top-ups after seed" is a computed figure that must read 0 (MPA-H3).
- **HCS mirror.** Every hour, a signed `books` summary envelope goes to topic `books` (MPA-X3).

### 9.3 `packages/ens` (Sepolia ENSv2)
| Module | Responsibility |
|---|---|
| `resolve/` | Universal Resolver reads (viem), batch text and address reads, no caching beyond 15 s. **The only input is the name** (ENS-Q3) |
| `records/` | Write record batches through the agent's PermissionedResolver (`multicall`): ENSIP-25/26/28/31, `addr(60)`, `addr(3030)`, `pq.*`, `threat.level` |
| `eac/` | Grant `ROLE_SET_TEXT` per text key on each resolver (watch → `threat.level`; guard → `pq.status`, `pq.key`); read roles; send a forbidden edit for the revert proof |
| `fleet/` | UserRegistry under the parent: `createSubname` (spawn), `deleteSubname` (prune), regrow from `pq.next`; service lifecycle (a `watch-<customer>` subname is spawned when an outside agent buys the Watchlist and pruned on expiry; zero runway also winds a service down) |
| `erc8004/` | ERC-7930 encoding of the registry (Hedera testnet 296, Sepolia fallback); ENSIP-25 key builder; two-way verification (registry URI ↔ name) |
| `consent/` | ENSIP-28 EIP-712 consent signing (each operated account signs) and verification (EOAs via `verifyTypedData`). The Bloxchain vault has **no ERC-1271** (checked 6 Dec), so it is linked by a text record instead |

Details: `docs/05-sponsors/ens/INTEGRATION.md`. The draft standard: `docs/05-sponsors/ens/DRAFT-ENSIP-PQ-SUCCESSION.md`.

### 9.4 `packages/bloxchain` (Base Sepolia 84532)
| Module | Responsibility |
|---|---|
| `fleet/` | Resolve official addresses (`resolveOfficialNetwork` → `getOfficialBasicMint`); mint Bunker Vault and Client Vault (`cloneBloxDeterministic`, owner EOA as `msg.sender`, `basicFactorySendGasLimit`) |
| `roles/` | Role batch: runtime `AGENT_REQUESTER` (request-only on USDC `transfer` and on the withdrawal timelock request), runtime `REVIEWER` (meta-approve and meta-cancel) `[VERIFY mapping]` |
| `guard/` | Guard batch: whitelist USDC (`transfer`) for routine payments |
| `requests/` | Routine: agent signs `SIGN_META_REQUEST_AND_APPROVE`, broadcaster submits `requestAndApproveExecution`. Sensitive: `executeWithTimeLock` → `PENDING` |
| `review/` | Build the EIP-712 meta-approve/cancel payload for the phone, attach the phone signature, broadcast, `waitForTransactionAndAssertInner` |
| `lockdown/` | Store the owner's pre-signed lockdown (encrypted, like keys) and broadcast it to every vault at L3. It is bound to `txCounter` and the nonce, so it is signed just before use. Fallback: `scripts/bloxchain/lockdown.ts`, run by the owner. FEEDBACK asks for a nonce-independent, tighten-only emergency action |
| `proofs/` | Send the reject proofs with `simulationMode: 'skip'` and record the tx hashes |

Details: `docs/05-sponsors/bloxchain/INTEGRATION.md`.

### 9.5 `packages/agents`
**Runtime (D27, §25).** The agents are LangGraph graphs in `apps/worker` on Railway. Each graph is `observe → reason → policy_gate → act → record`, checkpointed in Neon. The worker polls the mirror node every 3 s (one multiplexed cursor, with backoff) and wakes the owning agent within seconds on a payment, an HCS message, a schedule change or a new feed item. The phone approval is a LangGraph `interrupt()`. Hedera Agent Kit v4 policies refuse transfers to non-committed destinations before signing. Code layout: `packages/agents/runtime/`, `watch/` and `market/` (lane E), `cfo/` (lane C), `desk/` and `llm/` (lane A).

**`tick.ts`** is now the fallback and manual trigger, run by `/api/agent/tick`. The GitHub cron is only a watchdog (it pages the owner if the worker heartbeat is older than 5 min). The tick:
- **Lock.** It takes a lease row in `ticks`, so ticks never overlap. If the previous lease is older than 120 s, it is stale and the new tick takes over.
- **Steps, each time-boxed (a step that overruns is logged and skipped):**

| Step | Time box | When |
|---|---|---|
| `watch.run()` | 20 s | Every manual or fallback tick |
| `guard.onLevel()` | — | When the level changed |
| `cfo.run()` | 20 s | When the level changed, or on a manual tick |
| `books.sync()` | 10 s | Every manual tick (the worker runs it on events) |
| `fleet.lifecycle()` | — | Hourly |
| `proofs.sync()` | — | Every manual tick |

- **Output.** It writes a `ticks` row with per-step results. The `/` and `/status` pages show each agent's last run time from the worker heartbeat ("last run 4 s ago").

| Agent | Loop | Inputs | Outputs | LLM use |
|---|---|---|---|---|
| **watch** | Fetch feeds (ETag/If-Modified-Since), dedupe on `url_hash`, classify new items, score, apply hysteresis, publish | Feeds, Polymarket, canary | `threat_items`, `threat_levels`, HCS `threat`, ENS `threat.level` (on change) | Classification, batched ≤ 5 items, $0.003 per call |
| **desk** | Request-driven (x402) | Target | Report envelope, HCS `reports`, `payments` | A plain-words summary per paid Check (MPA-H5 subcontracting); skipped on the free tier |
| **cfo** | Snapshot → LLM proposal → policy → execute → record | Chainlink, SaucerSwap quote, Bonzo reserve and user data, balances, burn, threat, Polymarket | `decisions`, HCS `decisions`, txs or a schedule proposal | The decision schema below, $0.003 per call |
| **guard** | Level reactions: L1 rotate; L2 tighten; L3 fire exits, lockdown, ENS status, call | Level, schedules, fleet | Rotations, schedule fires, lockdown txs, ENS txs, `calls` | None. **Guard is deliberately LLM-free** |
| **alert** | L3 transition → Twilio call to `OWNER_PHONE`, capped (§9.10) | Level | `calls` | None |

**CFO decision schema** (the LLM fills it; zod validates it; one repair retry, then HOLD):
```json
{
  "action": "HOLD | SWAP_HBAR_TO_USDC | SWAP_USDC_TO_HBAR | DEPOSIT_BONZO | WITHDRAW_BONZO | REPAY_BONZO | SWEEP_TO_VAULT | PROPOSE_VAULT_RELEASE",
  "asset": "HBAR | USDC",
  "amount_pct": 0,
  "reasons": ["≤140 chars", "≤140 chars", "≤140 chars"],
  "expected_effect": "≤200 chars",
  "confidence": 0.0
}
```
- The LLM never outputs an address or an account ID. The mapping from action to accounts and contracts is code.
- The prompt is in `agents/prompts/cfo.md`, versioned, and its sha256 is stored with each decision.

### 9.6 `apps/web` backend (route handlers)
- **Runtime.** Route handlers run on Node (the default; `export const runtime` is rejected under `cacheComponents`, D37). Dynamic handlers call `await connection()`; heavy routes set `maxDuration = 60` in `vercel.json` if needed.
- **The paid route**, in order:
  1. Parse and validate input.
  2. Build the `PaymentRequired` when no payment header is present.
  3. Verify with the facilitator.
  4. Insert a `payments` row with a unique payment tx ID.
  5. Do the work. A cached result is returned on a retry.
  6. Settle.
  7. Respond with the settle header.
  8. In `after()`, anchor on HCS and countersign with SLH-DSA.
- **Free routes.** `/api/free/check`, `/api/mcp`, `/.well-known/*`, `/llms.txt` and `/openapi.json` are public. The free check is rate-limited to 5 per hour per IP hash.
- **Operator routes.** `/api/ceremony/*` and `/api/drill/*` require the operator cookie (set by `POST /api/operator/login` with `OPERATOR_TOKEN`).
- **The tick route.** `/api/agent/tick` is a fallback and manual trigger. It requires the header `Authorization: Bearer ${CRON_SECRET}`. The GitHub cron calls the worker-heartbeat check, not the agents.
- **Data routes** (`/api/data/*`) serve the UI from Neon. They are public, read-only and cached (`s-maxage=5`).
- **Logging.** pino-style JSON lines with secrets redacted (`key`, `token`, `authorization`, `signature`). Logs never contain decrypted key material.

### 9.7 `apps/web` frontend
The page specs are in `docs/03-design/DESIGN-SYSTEM.md` §7. Here are the architectural rules:
- **One purpose per page.** `/check` is the conversion page; `/books` and `/decisions` are the proof pages; `/drill` and `/ceremony` are the operator stages for the video.
- **Every number on screen is live or labelled.** Each one carries a source tag: `mirror`, `HCS`, `ENS`, `BaseScan`, `demo` or `drill`.
- **A proof link in every section:** a small "verify ↗" chip next to each claim that opens the explorer.
- **The economy map** (`/` and `/fleet`):
  - built from the last 1,500 Blocky402 settlements (mirror), computed server-side every 10 min;
  - nodes are accounts, sized by volume and coloured by quantum-exposure grade; Bunker is highlighted;
  - `d3-force` on canvas; a static image on mobile under 768 px.
- **Live panels** poll with SWR; there are no websockets, which keeps it Vercel-friendly. Doherty budget: feedback within 400 ms (a skeleton or an optimistic state).

### 9.8 Bunker Key PWA (`/key`)
| Aspect | Design |
|---|---|
| Install | Open `/key` once while online and "Add to Home screen". The service worker precaches the route's JS, CSS and fonts. Then airplane mode |
| No network | Headers for `/key/*`: `Content-Security-Policy: default-src 'self'; connect-src 'none'; img-src 'self' data: blob:; media-src 'self' blob:; script-src 'self'; style-src 'self' 'unsafe-inline'; worker-src 'self'`. The CSP blocks `fetch`, XHR and WebSocket, which is not the same as "offline by construction". `form-action 'none'` blocks form posts, and airplane mode removes the radio. Together they close the leak paths we know of |
| Keys | First run: PIN (6+ digits) → 32-byte seed from `crypto.getRandomValues` → stored in IndexedDB, encrypted with AES-GCM under a key from PBKDF2-SHA256 (600k iterations, WebCrypto). The 24-word paper card (BIP-39 words for the seed) is written by hand |
| Derived | secp256k1 approver key (Hedera KeyList member, Bloxchain REVIEWER); ML-DSA-65 and SLH-DSA-128s generation `n` and `n+1`; sealed-1 and sealed-2 keys; Bloxchain RECOVERY key |
| Pairing | An animated QR to the laptop: public keys only, plus the sealed EVM addresses, the recovery address and the `pq.next` commitment |
| Scan | `BarcodeDetector` (Android Chrome); `jsqr` fallback; never zxing-wasm here, because it would need a network fetch |
| Decode | `@hiero-ledger/sdk` `Transaction.fromBytes` (bundled) → shows from, to, amount, memo and expiry; Bloxchain requests decoded from the EIP-712 payload |
| Local policy | A transfer is signable only if its destination is in the phone's own exit list, or the operator types the amount and destination on the phone (a manual-confirm path for discretionary moves) |
| Sign | secp256k1 over `keccak256(bodyBytes)` (Hedera ECDSA rule) or the EIP-712 digest. PQ attestation envelope `kind: 'ceremony'` over `{request_hash, decision, body_sha384}` |
| Output | `@ngraveio/bc-ur` `UREncoder` (UR type `bytes`, CBOR payload), `maxFragmentLength` 400 (fall back to 250), 8 fps, `qrcode` canvas at 90% screen width, high contrast |
| UX | Huge type, one primary action, a hold-to-approve of 1.5 s, an SLH-DSA progress bar, and a big "DENIED" or "SIGNED" end state |

### 9.9 `crates/pqverify` (Rust)
- **CLI:**
  - `pqverify envelope.json --keys keys.json` → exit 0 when both signatures are valid;
  - `pqverify --url https://<app>/api/r/<id>` fetches the envelope and verifies it.
  - It uses a different implementation from the server (noble), so two independent codebases agree.
- **Optional `--features wasm`:** a `wasm-bindgen` SLH-DSA-128s signer. Adopted only if it measures ≥ 2.5× faster than noble in Chrome (gate P11.3).
- **CI:** `cargo test` with test vectors exported by the TS tests (the same envelopes).

### 9.10 Alerts (Twilio, firm account, owner's number only)
- **When it calls:** only on a transition into L3. Drills call only when `drill.call=true` is set by the operator.
- **The call:** `calls.create({ to: OWNER_PHONE, from: TWILIO_FROM, twiml: '<Response><Play>${ALERT_AUDIO_URL}</Play></Response>' })`.
  - The audio is a 5-second clip **recorded in the owner's voice**: no TTS, in line with the ETHGlobal voice rule.
  - The number lives only in env. It is never in the repo, never in a request and never in logs (logs keep only its hash).
- **Caps** (`calls` table): `MAX_CALLS_TOTAL=10`, at most 3 per hour, refused beyond that. Rule: dial only the number in env.
- **Stretch, not planned:** a judge "call me" button needs verification, a country allow-list and caps. Cut unless every Q row is ✅ by 18:00.

---

## 10. Data model
Neon Postgres, Drizzle ORM, schema in `packages/db/schema.ts`, migrations in `packages/db/migrations/`. Every table carries `created_at timestamptz default now()`.

| Table | Key columns | Notes |
|---|---|---|
| `agent_keys` | `id`, `agent`, `account_id`, `chain` (hedera/base/sepolia), `key_type`, `public_key`, `enc_private_key`, `version`, `status` (pending/active/retired/failed) | AES-256-GCM `iv‖ct‖tag`. Unique (agent, chain, version) |
| `pq_keys` | `agent`, `generation`, `pk_mldsa`, `pk_slh`, `enc_sk_mldsa`, `enc_sk_slh`, `key_id`, `committed_as_next_at`, `revealed_at` | Feeds ENS `pq.key` / `pq.next` |
| `threat_items` | `id`, `source`, `url`, `url_hash` (unique), `title`, `published_at`, `family`, `relevance`, `severity`, `summary`, `llm_payment_tx`, `drill` | Untrusted text stored escaped |
| `threat_levels` | `id`, `level`, `score`, `terms` (jsonb), `reasons`, `drill`, `envelope` (jsonb), `hcs_seq`, `ens_tx` | — |
| `payments` | `id`, `route`, `payer`, `pay_to`, `asset`, `amount`, `payment_tx_id` (unique), `status` (verified/settled/failed), `response_ref` | Idempotency for x402 retries |
| `payments_out` | `id`, `agent`, `seller_url`, `amount`, `asset`, `tx_id`, `purpose` (inference/data) | Our purchases |
| `reports` | `id` (ulid), `kind` (check/notary), `target`, `target_kind`, `grade`, `body` (jsonb), `payload_sha384`, `envelope`, `slh_status`, `hcs_seq`, `payment_id` | `/api/r/[id]` |
| `decisions` | `id`, `agent`, `inputs`, `options`, `llm_raw`, `choice`, `policy`, `rule_version`, `prompt_sha256`, `txs`, `envelope`, `hcs_seq`, `drill` | SDA audit trail |
| `ledger_lines` | `id`, `account`, `tx_id`, `consensus_ts`, `category`, `direction`, `asset`, `amount`, `usd`, `counterparty`, `counterparty_class` | Unique (tx_id, account, asset) |
| `counterparties` | `account` (pk), `class` (outside/ours/facilitator/protocol), `funding_trail`, `label`, `checked_at` | — |
| `ceremonies` | `id`, `kind`, `request` (jsonb), `request_hash`, `status`, `phone_sig`, `attestation`, `chain_refs`, `expires_at` | — |
| `schedules` | `schedule_id` (pk), `purpose` (exit/proposal), `memo`, `inner` (jsonb), `status`, `created_tx`, `executed_tx` | Mirror-reconciled |
| `fleet_names` | `name` (pk), `label`, `resolver`, `status`, `records`, `last_outside_payment_at`, `txs` | ENS lifecycle |
| `blox_events` | `id`, `vault`, `kind`, `tx_hash`, `status`, `inner_status`, `details` | Bloxchain proofs |
| `proofs` | `row_id` (pk, e.g. `MPA-Q1`), `title`, `url`, `chain`, `kind`, `verified_at`, `notes` | Generates `docs/06-proofs/PROOFS.md` and `/proofs` |
| `calls` | `id`, `to_hash`, `reason`, `status` | Twilio cap |
| `ticks` | `id`, `started_at`, `finished_at`, `steps`, `error`, `lease_until` | Lock and heartbeat |
| `rate_limits` | `key`, `window_start`, `count` | Free tier |
| `kv` | `key` (pk), `value` (jsonb) | Cursors, last economy map |
| `agent_runs` (§25) | `id` (= LangGraph `thread_id`), `agent`, `trigger`, `trigger_ref`, `node`, `status` (running/interrupted/done/failed), `spend_micro_usd`, `decision_id` | Lights the current node on `/agents` |
| `decision_scores` (§25) | `decision_id`, `agent`, `expected`, `realised`, `score` (−1..1), `note` | Memory and learning |
| `watchlist` (§25) | `account`, `payer`, `payment_id`, `ens_name`, `last_grade`, `last_alert_at`, `expires_at` | Paid Watchlist product |
| `worker_heartbeats` (§25) | `worker`, `commit`, `cursors`, `at` | The GitHub watchdog alerts when stale |

LangGraph's own checkpoint tables are created by `PostgresSaver.setup()` on `DATABASE_URL_DIRECT` (non-pooled). Schema: `packages/db/src/schema.ts`; migrations: `packages/db/migrations/` (`pnpm db:generate`, `pnpm db:migrate`). [OBSERVED 6 Dec 10:10: 23 tables live]

<!-- mmd:30-er -->
```mermaid
erDiagram
  AGENT_KEYS ||--o{ LEDGER_LINES : "account"
  PQ_KEYS ||--o{ REPORTS : "signs"
  PAYMENTS ||--|| REPORTS : "pays for"
  THREAT_ITEMS }o--|| THREAT_LEVELS : "scored into"
  THREAT_LEVELS ||--o{ DECISIONS : "context for"
  DECISIONS ||--o{ SCHEDULES : "may propose"
  CEREMONIES ||--o| SCHEDULES : "creates"
  LEDGER_LINES }o--|| COUNTERPARTIES : "classified by"
  FLEET_NAMES ||--o{ PAYMENTS : "service earns"
  PROOFS }o--o{ LEDGER_LINES : "links"
  AGENT_KEYS {
    text agent
    text account_id
    text chain
    int version
    text status
  }
  PAYMENTS {
    text payment_tx_id
    text payer
    text route
    numeric amount
    text status
  }
  REPORTS {
    text id
    text target
    text grade
    text payload_sha384
    int hcs_seq
  }
  DECISIONS {
    text id
    jsonb inputs
    jsonb choice
    jsonb policy
    jsonb txs
  }
  CEREMONIES {
    text id
    text kind
    text request_hash
    text status
  }
  SCHEDULES {
    text schedule_id
    text purpose
    text status
  }
  LEDGER_LINES {
    text tx_id
    text category
    numeric usd
    text counterparty_class
  }
  COUNTERPARTIES {
    text account
    text class
    jsonb funding_trail
  }
  FLEET_NAMES {
    text name
    text status
  }
  PROOFS {
    text row_id
    text url
  }
  THREAT_ITEMS {
    text url_hash
    real severity
  }
  THREAT_LEVELS {
    int level
    real score
    bool drill
  }
  PQ_KEYS {
    text agent
    int generation
    text key_id
  }
```

---

## 11. API surface
| Route | Method | Auth / price | Request | Response | Errors |
|---|---|---|---|---|---|
| `/api/x402/check` | GET | x402 $0.01 USDC | `target` (account `0.0.N`, token `0.0.N`, `0x…` address, `*.eth`) | `{report, envelope, links}` | 400 bad target · 402 · 409 replay · 502 upstream |
| `/api/x402/threat` | GET | x402 $0.001 | — | `{level, score, terms, items[], envelope, hcs}` | 402 |
| `/api/x402/notary` | POST | x402 $0.002 | `{hash: hex32\|hex48, label?: ≤64}` | `{envelope, hcs}` | 400 · 402 |
| `/api/free/check` | GET | free, 5/h/IP | `target` | `{grade, top_findings[3], buy_url}` | 429 |
| `/api/mcp/[transport]` | POST/GET | free | MCP: `bunker_threat`, `bunker_check_preview`, `bunker_pricing`, `bunker_verify` | MCP results | — |
| `/api/r/[id]` | GET | public | — | Envelope + payload (verifiable) | 404 |
| `/api/r/keys/[agent]` | GET | public | — | PQ public keys (all generations) | — |
| `/api/data/{books,threat,decisions,fleet,proofs,economy}` | GET | public | Paging params | UI JSON | — |
| `/api/agent/tick` | POST | `CRON_SECRET` | — | Tick summary | 401 · 423 locked |
| `/api/operator/login` | POST | `OPERATOR_TOKEN` | `{token}` | Sets cookie | 401 · 429 |
| `/api/ceremony/request` | POST | operator | `{kind, params}` | `{ceremony_id, qr_payload}` | 400 |
| `/api/ceremony/submit` | POST | operator | `{ceremony_id, ur_parts[] \| decoded}` | `{status, chain_refs}` | 409 expired · 422 bad signature |
| `/api/drill/[step]` | POST | operator | Step params | Step result with proof links | — |
| `/.well-known/ucp` | GET | public | — | UCP manifest (paid endpoints, prices, assets) | — |
| `/.well-known/agent.json`, `/agent-card.json` | GET | public | — | A2A agent card | — |
| `/.well-known/agent-registration.json` | GET | public | — | ERC-8004 registration file (`agentURI` target) | — |
| `/llms.txt`, `/openapi.json` | GET | public | — | Agent docs | — |

---

## 12. Key flows

### 12.1 A paid Check (MPA-Q1, MPA-H4, MPA-H5)
<!-- mmd:10-seq-paid-check -->
```mermaid
sequenceDiagram
  autonumber
  participant B as Buyer agent
  participant A as /api/x402/check
  participant F as Blocky402
  participant D as desk check engine
  participant M as Mirror node and RPCs
  participant R as Rhizo x402
  participant N as Neon
  participant H as HCS reports
  B->>A: GET target=0.0.123
  A-->>B: 402 PAYMENT-REQUIRED (0.01 USDC, payTo desk)
  B->>A: GET with payment signature (signed USDC transfer)
  A->>F: verify
  F-->>A: valid
  A->>N: insert payments row (unique payment tx id)
  A->>D: run check
  D->>M: keys, token keys, nonce, ENS pq records
  D->>R: plain-words summary, pays 0.003
  D->>D: grade, ML-DSA-65 sign
  A->>F: settle
  F-->>A: settled tx id
  A-->>B: 200 report, envelope, settle header
  A->>H: after(): anchor sha384 and URL
  A->>N: after(): SLH-DSA-128s countersign, store
```

### 12.2 A watch run that changes the level (event-woken)
<!-- mmd:11-seq-watch-tick -->
```mermaid
sequenceDiagram
  participant M as Mirror node poll (3 s)
  participant K as Worker (apps/worker)
  participant W as watch graph
  participant S as Feeds
  participant R as Rhizo x402
  participant H as HCS threat
  participant E as ENS threat.level
  participant G as guard
  M->>K: event: new feed item or HCS message
  K->>W: wake (checkpoint loaded from Neon)
  W->>S: fetch new items (ETag, dedupe by url hash)
  W->>R: classify batch of up to 5
  W->>W: score, level, hysteresis
  W->>H: signed level envelope
  opt level changed
    W->>E: setText threat.level (watch's EAC right only)
    W->>G: onLevel(new level)
  end
```

### 12.3 A CFO decision (SDA-Q1, SDA-X1..X3)
<!-- mmd:12-seq-cfo-decision -->
```mermaid
sequenceDiagram
  participant T as worker event
  participant C as cfo graph
  participant I as Inputs
  participant R as Rhizo LLM x402
  participant P as Policy engine
  participant X as Hedera DeFi
  participant H as HCS decisions
  T->>C: wake (level change or balance event)
  C->>I: snapshot: Chainlink, SaucerSwap quote, Bonzo, balances, burn, threat, odds
  C->>R: snapshot, options, rules summary
  R-->>C: action, amount_pct, reasons
  C->>P: caps, slippage, allow-list, health factor, threat gates
  P-->>C: allow, clip or veto
  alt allowed and small
    C->>X: swap, deposit, withdraw or repay
    X-->>C: tx ids
  else vault-sized move
    C->>C: build ScheduleCreate proposal, open ceremony
  end
  C->>H: decision envelope (inputs, options, choice, reasons, policy, txs)
```

### 12.4 Committing and firing EXIT-1 (the ceremony)
<!-- mmd:13-seq-ceremony-exit -->
```mermaid
sequenceDiagram
  participant G as guard server
  participant L as /ceremony laptop
  participant P as Bunker Key phone offline
  participant H as Hedera
  Note over G,P: Calm: commit the exit
  G->>L: frozen ScheduleCreate body: Transfer vault to sealed-1, memo EXIT-1
  L->>P: QR: body bytes, summary, request hash
  P->>P: decode body, destination in own exit list, show plain words
  P->>P: hold Approve: secp256k1 over keccak256(body), PQ attestation
  P-->>L: animated QR, about 11.3 KB
  L->>G: phone signature and attestation
  G->>H: submit ScheduleCreate, paid by desk (never guard: the payer's signature counts, D35)
  H-->>G: schedule id, waiting: phone signed, guard not yet
  Note over G,H: Threat L3: fire the exit
  G->>H: ScheduleSign by guard key
  H-->>G: executed: vault to sealed-1
```

### 12.5 The drill on three chains (BLX-Q3b, ENS-H4, the video's WOW)
<!-- mmd:14-seq-drill -->
```mermaid
sequenceDiagram
  participant O as Operator /drill
  participant W as watch
  participant G as guard
  participant A as Attacker bot (old keys, labelled drill)
  participant H as Hedera
  participant E as ENS Sepolia
  participant B as Base Sepolia
  O->>W: drill input, labelled, level 3
  W->>G: level 3
  G->>H: fire EXIT-1, funds to sealed-1
  G->>B: broadcast pre-signed lockdown to the fleet
  G->>E: pq.status evacuating
  A->>H: transfer with the old desk key
  H-->>A: INVALID_SIGNATURE at precheck
  A->>B: request with the agent key after lockdown
  B-->>A: revert NoPermission
  A->>B: call a contract that is not whitelisted
  B-->>A: revert TargetNotWhitelisted
  A->>E: set addr with the stolen watch key
  E-->>A: revert EACUnauthorizedAccountRoles
  O->>G: regrow guard from pq.next
  G->>E: new pq.key, hash matches the old pq.next
```

### 12.6 A cold agent finds, verifies and pays (ENS-Q1)
<!-- mmd:15-seq-cold-agent -->
```mermaid
sequenceDiagram
  participant C as Cold agent (scripts/demo/cold-agent.ts)
  participant U as Universal Resolver Sepolia
  participant R as ERC-8004 registry Hedera
  participant A as check endpoint
  C->>U: resolve check.parent.eth: agent-endpoint web, agent-registration, accounts, payment-preference, pq.key
  C->>R: tokenURI(agentId) points back to the name
  C->>C: verify consents (EIP-712), pq.key against pq.next history
  C->>A: pay per payment-preference (USDC on Hedera) and buy a Check
  A-->>C: signed report, verified locally
```

### 12.7 Key rotation in place (L1)
<!-- mmd:16-flow-rotation -->
```mermaid
flowchart LR
  A["level reaches L1 or a drill"] --> B["generate key v+1, store encrypted, status pending"]
  B --> C["AccountUpdate setKey v+1, signed by v and v+1"]
  C -->|"SUCCESS"| D["v+1 active, v retired (kept for the drill)"]
  C -->|"fail or timeout"| E["read the live key from the mirror node"]
  E -->|"matches v+1"| D
  E -->|"matches v"| F["v+1 failed, retry next tick"]
```

### 12.8 Books classification
<!-- mmd:40-books-flow -->
```mermaid
flowchart TB
  T["mirror tx for one of our accounts"] --> Q1{"both sides ours?"}
  Q1 -->|"yes"| INT["internal"]
  Q1 -->|"no"| Q2{"labelled owner source, before books open?"}
  Q2 -->|"yes"| SEED["seed"]
  Q2 -->|"no"| Q3{"USDC into desk via facilitator, matches a payment?"}
  Q3 -->|"yes"| TRAIL{"payer funding trail touches OURS?"}
  TRAIL -->|"yes"| RO["revenue, ours (excluded from profit)"]
  TRAIL -->|"no"| RX["revenue, outside"]
  Q3 -->|"no"| Q4{"USDC out to a known seller?"}
  Q4 -->|"inference"| CI["cost.inference"]
  Q4 -->|"data"| CD["cost.data"]
  Q4 -->|"no"| Q5{"DeFi contract?"}
  Q5 -->|"yes"| DF["defi"]
  Q5 -->|"no"| OT["other, shown"]
```

---

## 13. State machines

### 13.1 Threat level
<!-- mmd:20-state-threat -->
```mermaid
stateDiagram-v2
  [*] --> L0
  L0 --> L1: score at least 1
  L1 --> L2: score at least 2
  L2 --> L3: score at least 3 or canary
  L1 --> L0: below 1 for 24 h
  L2 --> L1: below 2 for 24 h
  L3 --> L2: below 3 for 24 h and no canary
  note right of L3
    fire exits, lockdown,
    pq.status evacuating, call
  end note
```

### 13.2 Ceremony
<!-- mmd:21-state-ceremony -->
```mermaid
stateDiagram-v2
  [*] --> requested
  requested --> shown: QR rendered
  shown --> signed: phone approves, animated QR read
  shown --> denied: phone denies
  shown --> expired: tx valid window passed (180 s)
  signed --> submitted: chain tx sent
  submitted --> onchain: receipt SUCCESS
  submitted --> failed: receipt error
  onchain --> executed: schedule fired or request completed
  failed --> requested: retry with new body
  expired --> requested: rebuild
```

### 13.3 ENS name lifecycle
<!-- mmd:22-state-name -->
```mermaid
stateDiagram-v2
  [*] --> spawned: createSubname
  spawned --> active: records written, registry linked
  active --> winding_down: Watchlist subscription expired or zero runway
  winding_down --> pruned: deleteSubname
  pruned --> spawned: regrow with a new offer
  active --> compromised: drill or key leak
  compromised --> regrown: new pq.key matches pq.next
  regrown --> active
```

### 13.4 Bloxchain request
<!-- mmd:23-state-blox -->
```mermaid
stateDiagram-v2
  [*] --> PENDING: executeWithTimeLock (agent requester)
  PENDING --> COMPLETED: phone meta-approve, broadcaster submits
  PENDING --> CANCELLED: phone meta-cancel
  [*] --> COMPLETED: routine requestAndApproveExecution
  [*] --> REVERTED: TargetNotWhitelisted or NoPermission (skip simulation)
```

---

## 14. Security and threat model

### 14.1 Assets and custody
| Asset | Where | Custody | Exposure if lost |
|---|---|---|---|
| Agent hot keys (Hedera desk/watch/cfo/guard; Base requester; Sepolia watch/guard) | Neon, encrypted (AES-256-GCM); master key in Vercel and Railway env | Server and worker | Low-balance accounts plus caps. Cannot move the vault (2 of 2) or pick exits |
| **Railway worker** (`apps/worker`) | Holds **decrypted hot keys** in memory, `KEY_ENCRYPTION_KEY` and the database URL | Railway project, owner-run, new account | The most valuable server target. It can spend only what the agent keys hold (small balances, caps, `assertAllowed()`). Rotate all three on a leak |
| Bunker Key seed | Phone IndexedDB (PIN-encrypted) plus the paper card | Owner | It is the human half of every big move. Testnet: 2 of 2 means a lost phone locks the vault (production: 2 of 3 with paper) |
| Owner wallet `0x2D16…9e41` | The owner's key file on the laptop | Owner. Setup scripts read it by path (`OWNER_KEY_FILE`); it is never printed, copied, logged or deployed | ENS parent owner, Bloxchain OWNER |
| Seed operator `0.0.11332739` | an env file outside the repo, read by path (`SEED_SOURCE_ENV_FILE`) | Owner (testnet). Read by path once for the seed transfer | Seed only |
| Twilio credentials | Vercel env | Firm account; owner-approved limited use | Abuse capped at 10 calls |
| `KEY_ENCRYPTION_KEY`, `CRON_SECRET`, `OPERATOR_TOKEN` | Vercel and Railway env plus local `.env` | Server and worker | Rotate on leak |

### 14.2 Threats and controls (STRIDE-style)
| Threat | Control |
|---|---|
| Prompt injection through a feed item or a target string | Item text is data (quoted, truncated). LLM output is schema-validated and **cannot name an address**. Policy clamps every output. Guard is LLM-free. The worst case of a poisoned feed is an early evacuation **into our own sealed accounts** |
| A stolen agent key | Caps and low balances. The vault needs the phone. Exits are pre-committed. Rotation makes the old key useless |
| A compromised laptop or server feeding the phone a false request | The phone signs only `ScheduleCreate` bodies it decodes itself, checked against its **own** exit list. Bare `ScheduleSign` is never signed. Bloxchain payloads are EIP-712, decoded on the phone `[VERIFY: the digest binds the full request]` |
| A replayed x402 payment | The facilitator enforces tx uniqueness. Our `payments.payment_tx_id` is unique, and a retry returns the cached report |
| Free-tier abuse | 5 per hour per IP hash. No signatures or LLM on the free tier |
| Server-side request forgery (SSRF) through `target` | Targets are parsed to typed IDs. We call only fixed hosts (mirror, RPCs, resolver), never a URL taken from input |
| Leaking keys through logs or errors | Redaction list. Decrypted keys live only in function scope. Errors never echo env |
| Twilio abuse | No public call route. The number comes from env only. Hard caps |
| Supply chain | Pinned versions, a lockfile, `supply-chain-risk-auditor` before submission, Trail of Bits `insecure-defaults` and semgrep passes (BUILD-PLAN P10) |
| Agent Kit policies gate only Kit tools | The x402 buyer, ENS and Bloxchain calls go through the same `assertAllowed()` guard, which checks destination, asset, amount and the per-payee budget and cap before any signing. Kit policies subclass `AbstractPolicy` and override `shouldBlockPostParamsNormalization`, so they block before the tx is built |
| Untrusted bazaar text and 402 bodies | Bazaar listings, 402 bodies and seller descriptions are untrusted input: quoted, truncated, schema-checked, and never an instruction. A per-payee budget and a per-payee cap bound what a malicious seller can draw |
| Watchlist alert abuse (SSRF, spam) | Alerts go over HCS, or to allow-listed webhooks only (no arbitrary URLs). Registration is paid, rate-limited and capped per account |
| Mirror-node rate limits and event storms | One multiplexed cursor per topic and account set, with backoff on 429; a hard per-agent daily inference cap so event-woken LLMs cannot overspend (§17) |
| Fake Bunker names (a rogue subname) | Buyers verify the two-way ENSIP-25 link and the `pq.key` chain; `llms.txt` lists the canonical names |

### 14.3 Honest limits (shown in the README too)
1. Hedera, Base and ENS keys are classical. Our PQ signatures are evidence and approvals; they are enforced on-chain only where a verifier exists (stretch PQGate). Hedera's native PQ keys are planned for 2027.
2. The key-compromise drill is a labelled simulation: the attacker is handed an old key. It is not a real break of ECDSA.
3. Pre-committed exits make the *agents* unable to pick destinations. On Hedera the vault needs the phone co-signature. On Base the loss is bounded by a small float (Bloxchain gates target and selector, not recipient or amount).
4. PQ signatures (ML-DSA-65 + SLH-DSA-128s) are attestations and evidence. On-chain enforcement is classical ECDSA until Hedera ships PQ keys. The sealed (hollow, never-signed) accounts are the one quantum-safe-at-rest part. Key rotation is hygiene, not quantum protection.
5. The threat level is a judgement, not a proof. The canary is the only proof, and it fires late.
6. The Bunker Key runs in a browser sandbox, not a secure element. The CSP blocks network APIs (`connect-src 'none'`); airplane mode, `default-src 'self'` and `form-action 'none'` complete it. The device itself is not hardened.
7. The Bloxchain whitelist gates the contract and selector, not the amount or recipient. So the Bunker Vault on Base holds only a small float, withdrawals go through review, and the main reserve sits in the Hedera vault (2 of 2).

---

## 15. Reliability and failure modes
| Failure | Detection | Behaviour |
|---|---|---|
| Blocky402 down or slow | verify/settle timeout (8 s) | 503 with `Retry-After`. No work done before verify. The UI shows "payments paused" |
| Settle fails after the work is done | Settle error | Response withheld (402 retryable). The report is cached for the same payment, so a retry returns it |
| Rhizo down | HTTP error or timeout (6 s) | Watch classifies with rules only (`llm: unavailable`). CFO falls back to HOLD. Check ships without the plain-words summary (price unchanged; the report says so) |
| Mirror node lag (2–10 s) | Missing tx | Books retries on the next poll. The UI marks rows "pending mirror" |
| Hedera `BUSY` or throttled | SDK status | Exponential backoff, up to 5 attempts |
| `INVALID_SIGNATURE` during rotation | Receipt or precheck | Reconcile from the mirror node (§12.7) |
| Ceremony tx expired (180 s window) | `TRANSACTION_EXPIRED` | Rebuild the body and ask again. The phone shows "expired" |
| Phone scan fails | 20 s without decode | Fall back to `maxFragmentLength` 250, then show the static per-frame stepping mode |
| ENS write reverts | Receipt | Logged as a proof if expected (EAC), otherwise retried once |
| Bloxchain inner `FAILED` | `waitForTransactionAndAssertInner` | Surfaced in the UI. No silent success |
| Neon cold start | First query > 1 s | Warmed by the heartbeat. The UI shows skeletons |
| Worker down | Heartbeat older than 5 min | The GitHub watchdog pages the owner. The tick route runs the agents once as a fallback |
| Overlapping runs | Graph lock per agent, lease row on the manual tick | The second waits (the manual tick returns 423) |
| Vercel function timeout (60 s) | Platform | Web routes are time-boxed. Agent work runs on the worker, not in Vercel functions |

---

## 16. Performance budgets
| Path | Budget | Basis |
|---|---|---|
| Free check (p50) | ≤ 1.5 s | 2–4 mirror or RPC reads in parallel |
| Paid check, excluding settle (p50) | ≤ 2.5 s | Reads + LLM summary (≤ 1.5 s, else skipped) + ML-DSA sign (6 ms) |
| Paid check end to end (p50) | ≤ 7 s | Plus facilitator verify and settle (Hedera consensus) |
| SLH-DSA countersign | After the response | 1.3 s laptop; Vercel `[VERIFY]` |
| Event to first graph node | ≤ 5 s | 3 s mirror poll plus checkpoint load |
| Manual tick (fallback) | ≤ 55 s | Per-step time boxes |
| Landing LCP on 4G | ≤ 2.0 s | RSC shell, no client JS above the fold except the level badge |
| JS per route | ≤ 180 KB gz (the economy map is lazy) | — |
| `/key` total precache | ≤ 2.5 MB | Includes the Hiero SDK for `fromBytes` |
| Animated QR transfer | ≤ 8 s for 11.3 KB | 400 B per frame, 8 fps, fountain overhead about 1.3× |
| UI feedback | ≤ 400 ms | Doherty: skeleton or optimistic state |

---

## 17. Cost model
**Hosting.** Vercel Hobby, Neon free tier and GitHub Actions on a public repo are $0. The Railway worker runs on a new account's $5 trial credit and is shown as a hosting cost.

**Chains:** testnet gas only.
- Sepolia: about 0.02–0.05 ETH for the ENS work (from about 1.14 available).
- Base Sepolia: below 0.01 ETH (0.1 available).
- Hedera: test HBAR from the owner's existing testnet operator (907 HBAR).

**Paid APIs:**
- **Rhizo, over x402 from the agents' own USDC.** Budget at most 250 calls, or $0.75:
  - watch: about 6 per hour × 12 h, batched;
  - cfo: about 2 per hour;
  - desk: 1 per paid Check.
  - **Hard per-agent daily inference cap.** Event-woken LLMs would otherwise overrun this budget, so each agent has a daily call cap in config; at the cap it runs on rules only and says `llm: capped`. Classify only new items, cache, and keep the free tier deterministic.
- **Twilio:** at most 10 calls (firm account, owner-approved).
- **No direct OpenAI or Anthropic calls.**

**Unit economics** (Check at $0.01):

| Line | Amount |
|---|---|
| Inference | −$0.003 |
| HCS anchor | −$0.0008 (research value; `[VERIFY]` the live fee schedule) |
| Gross margin | **about $0.0062 (62%)** |

**Threat feed** ($0.001 per read): batch inference costs amortise to about $0.0003 per read at 10 reads per tick. These are the economic-model numbers in the README (MPA-Q4).

---

## 18. Configuration and secrets
`.env.example` (names only; values in `.env` locally and in Vercel):
```
# networks
HEDERA_NETWORK=testnet
MIRROR_URL=https://testnet.mirrornode.hedera.com
HEDERA_JSON_RPC=https://testnet.hashio.io/api
SEPOLIA_RPC_URL=
BASE_SEPOLIA_RPC_URL=
# x402 and inference
X402_FACILITATOR_URL=https://api.testnet.blocky402.com
RHIZO_BASE_URL=https://api.rhizo.reza.dev
RHIZO_MODEL=
# identity config (the only hard-coded identity input)
ENS_PARENT=
# public ids written by setup scripts (not secrets)
DESK_ACCOUNT_ID=
WATCH_ACCOUNT_ID=
CFO_ACCOUNT_ID=
GUARD_ACCOUNT_ID=
VAULT_ACCOUNT_ID=
TOPIC_THREAT=
TOPIC_REPORTS=
TOPIC_DECISIONS=
TOPIC_BOOKS=
TOPIC_CEREMONY=
BLOX_BUNKER_VAULT=
BLOX_CLIENT_VAULT=
# secrets
DATABASE_URL=
KEY_ENCRYPTION_KEY=
CRON_SECRET=
OPERATOR_TOKEN=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM=
OWNER_PHONE=
ALERT_AUDIO_URL=
MAX_CALLS_TOTAL=10
# local only, never on Vercel: paths to key files read by setup scripts
OWNER_KEY_FILE=
SEED_SOURCE_ENV_FILE=
```

---

## 19. Sponsor integrations
Every sponsor has its own folder with three files:
- `README.md`: why this sponsor, what we use, and a requirement → code → proof table;
- `INTEGRATION.md`: end to end, code-level;
- `FEEDBACK.md`.

| Sponsor | What we integrate | Where |
|---|---|---|
| **Hedera** | Accounts (ECDSA, KeyList vault, hollow sealed accounts), in-place rotation, HCS (5 topics), Schedules (EXIT-1, proposals), x402 seller and buyer via Blocky402 plus the bazaar, mirror-node books, SaucerSwap V2, Bonzo, Chainlink, ERC-8004 on the Hedera EVM, HCS-11/14, UCP, Hedera Agent Kit v4 | `packages/hedera`, `packages/agents`, [`docs/05-sponsors/hedera/`](../05-sponsors/hedera/) |
| **ENS** | ENSv2 Sepolia parent and UserRegistry fleet; per-agent PermissionedResolver with EAC; ENSIP-25, 26, 28 and 31; `addr(60)` and `addr(3030)`; `pq.*` succession (draft ENSIP); spawn, prune and regrow; live resolution only | `packages/ens`, [`docs/05-sponsors/ens/`](../05-sponsors/ens/) |
| **Bloxchain** | Official BasicFactory fleet on Base Sepolia; five actors; whitelist plus role grants; routine vs review-before-settle; on-chain rejects; threat-adaptive lockdown; root FEEDBACK | `packages/bloxchain`, [`docs/05-sponsors/bloxchain/`](../05-sponsors/bloxchain/), [`/FEEDBACK.md`](../../FEEDBACK.md) |

---

## 20. Proof pipeline and judging
**How a proof is recorded:**
1. Every on-chain action that satisfies a matrix row calls `proofs.record(rowId, url, meta)` (Neon).
2. `scripts/ops/proofs-sync.ts` writes `docs/06-proofs/proofs.json` and `docs/06-proofs/PROOFS.md`.
3. `/proofs` renders the same data.
4. `scripts/ops/sponsor-check.ts` prints every Q, X and H row with its status. It exits non-zero while any G or Q row lacks a working proof URL (an HTTP 200 check on explorer links).

**Judging criteria → where each shows:**

| Criterion | Where it shows |
|---|---|
| Technicality | Two-family PQ, in-place rotation, Schedules signed via the phone, EAC, Bloxchain review, the 3-chain drill |
| Originality | Acting before the break; pre-committed exits; PQ readiness sold to agents |
| Practicality | Live on testnet; outside buyers; free tier; `llms.txt` and MCP |
| Usability | One-screen control room; Check in plain words; one-tap ceremony |
| WOW | The phone ceremony on camera, then one drill rejected on three chains at once |

---

## 21. Demo plan

> Timestamps: `docs/07-submission/DEMO-SCRIPT.md` is the source of truth for the video (3:50). The outline below is the earlier draft.
The full script, with timestamps, the proof shown in each beat and a recording checklist, is in `docs/07-submission/DEMO-SCRIPT.md`. Outline (3:30–3:50; laptop screen + laptop webcam; the owner's voice):

| Time | Beat | Rows covered |
|---|---|---|
| 0:00–0:25 | Hook: the counterparty-preflight pain, then one live loop: a payment lands and the desk, watch and cfo graph nodes light up on `/agents` | G8, SDA-X4 |
| 0:25–0:45 | Pre-committed exits in one line | — |
| 0:45–1:15 | An outside agent buys a Check; Bunker pays Rhizo; the books update; a cold agent resolves `check.<parent>` and pays | MPA-Q5, ENS-Q1 |
| 1:15–1:45 | The threat level rises (labelled drill input); the CFO's decision record, then the swap and withdraw | SDA-Q3 |
| 1:45–2:20 | Ceremony: phone in airplane mode, QR, hold Approve, animated QR, then the schedule on HashScan | SDA-X2, WOW |
| 2:20–2:50 | The drill: rejected on 3 chains while the owner's path passes; the phone cancels a pending withdrawal | BLX-Q3b, ENS-H4 |
| 2:50–3:30 | Proof wall, books (outside revenue), vision line | MPA-Q2 |

---

## 22. New vs reused and AI use
**New, all written during the event in this repo:**
- all code in `apps/`, `packages/`, `crates/`, `contracts/` and `scripts/`;
- all docs, diagrams and assets.

**Reused (G11).** Only public libraries and starter material:

| Reused | Items |
|---|---|
| npm packages | Those in §7.2 |
| Official snippets | The Bloxchain "first governed action" docs page; the x402 package READMEs |
| UI components | Fetched from 21st.dev and re-tokened (each listed with its author in `docs/03-design/COMPONENTS.md`); shadcn primitives |

Landing page and site shell: ported from the owner's public NiryatIQ repo with all content rewritten (D26, DESIGN-SYSTEM §8). Nothing else is copied.

**AI use (G13).** In `docs/07-submission/AI_USAGE.md`, file by file:
- what an AI assistant drafted and what the owner decided (`docs/04-build/DECISIONS.md`);
- the prompts and planning artefacts, exported to `docs/04-build/` after a privacy scrub (G14).

---

## 23. Open questions and VERIFY list
| # | Item | Blocks | When |
|---|---|---|---|
| V1 | Can a Bloxchain runtime role (REVIEWER) hold meta-approve and meta-cancel? **Docs say yes** (grants per step and selector, `SIGN_META_APPROVE` / `SIGN_META_CANCEL`); still prove it with our selectors | BLX-H4 phone review | P5 |
| V2 | Can a lockdown be pre-signed long in advance? **No:** it is bound to `txCounter` and the nonce. Pre-sign right before each take, or use the owner script | Threat-adaptive lockdown | resolved |
| V3 | Does BasicAccount implement ERC-1271? **No** (`Account.sol` has no `isValidSignature`). The vault is linked by a text record | ENS-H8 for the vault only | resolved |
| V4 | Blocky402 bazaar: does a listing appear after verify or after settle? (`/supported` lists `hedera:testnet` exact v2 with the bazaar extension `[OBSERVED 6 Dec]`) | MPA-X4 | P2 |
| V5 | Bonzo testnet reserves: XSAUCE, USDC (5449), KARATE, HBARX, SAUCE, WHBAR `[OBSERVED 6 Dec]`; is one borrowable with a nonzero cap? | SDA liquidation guard | P7 |
| V6 | SaucerSwap V2 testnet pool: WHBAR → 5449 at fee 3000 only; price about 3.5× off Chainlink `[OBSERVED 6 Dec]`. Resolved into the quote-based slippage rule (D29) | SDA swap | resolved |
| V7 | ENSIP-31 / ERC-7930 encoding for Hedera chain 296; `addr(3030)` encoding | ENS-H9 | P4 |
| V8 | HCS submit fee is $0.0008 `[OBSERVED 6 Dec]`; chunk billing for messages over 1 KB is still open | MPA-Q4 numbers | P2 |
| V9 | Phone SLH-DSA-128s sign time in Chrome Android | Ceremony length | P6 |
| V10 | Is the EIP-712 digest for meta-approve bound to the full request? | Phone review safety | P5 |
| Q1 | ENS parent name (owner picks; placeholder `bunkerdesk.eth`) | P4 | 👤 |
| Q2 | Mainnet bonuses (ENS-X1, MPA-X1): owner said no money, so default **no** | — | 👤 |

---

## 24. References

### Event and prizes
| What | Link |
|---|---|
| Hedera prize page | https://ethglobal.com/events/agenticmarkets/prizes/hedera |
| ENS prize page | https://ethglobal.com/events/agenticmarkets/prizes/ens |
| ParticleCS / Bloxchain prize page | https://ethglobal.com/events/agenticmarkets/prizes/particlecs |
| Event rules | https://ethglobal.com/events/agenticmarkets/info/details |
| Bloxchain feedback form | https://forms.gle/DKkTisEkeEeh7nay7 |

### Hedera
| What | Link |
|---|---|
| Schedule transactions (create; HIP-423; 62-day expiry; ContractExecute schedulable) | https://docs.hedera.com/learn/core-concepts/transactions/scheduled · https://hips.hedera.com/hip/hip-423 |
| Blocky402 | https://blocky402.com · https://api.testnet.blocky402.com/supported · `/discovery/resources` |
| Rhizo | https://api.rhizo.reza.dev/llms.txt |
| Mirror node | https://testnet.mirrornode.hedera.com/api/v1/docs |
| HashScan | https://hashscan.io/testnet |
| x402 | https://github.com/coinbase/x402 (typescript packages: core, hedera, fetch, next, extensions) |
| ERC-8004 | https://eips.ethereum.org/EIPS/eip-8004 · https://github.com/erc-8004/erc-8004-contracts |

### ENS
| What | Link |
|---|---|
| ENSv2 | https://docs.ens.domains/ensv2 · `/llms-full.txt` |
| Permissioned Resolver | https://docs.ens.domains/ensv2/permissioned-resolver |
| ens-cli | https://github.com/ensdomains/ens-cli |
| ENSIP index (25, 26, 28, 31) | https://docs.ens.domains/ensip |

### Bloxchain
| What | Link |
|---|---|
| First governed action | https://docs.bloxchain.app/get-started/sdk-first-governed-action |
| Agent-assisted requests | https://docs.bloxchain.app/guides/agent-assisted-requests |

### Post-quantum
| What | Link |
|---|---|
| noble post-quantum | https://github.com/paulmillr/noble-post-quantum |
| FIPS 204 (ML-DSA) | https://csrc.nist.gov/pubs/fips/204/final |
| FIPS 205 (SLH-DSA) | https://csrc.nist.gov/pubs/fips/205/final |
| bc-ur | https://github.com/ngraveio/bc-ur |
| NSA, 2 Dec | https://breakingdefense.com/2026/12/nsa-urges-immediate-shift-to-post-quantum-encryption-for-national-security-systems/ |
| NIST, 3 Dec | https://www.nist.gov/pqc/nist-statement-implications-recent-research-cryptographic-security |
| CIRG statement | https://cirg.org/statements/1/ |
| Polymarket Q-Day market | https://polymarket.com/event/quantum-breaks-bitcoin-by |

### Local paths (owner's machine)
Local working material (the research notebook, the seed-source env file, design references, tool configs) stays on the owner's machine and is not published. Agents find the paths in `.claude/LOCAL-PATHS.md` (gitignored).

---

## 25. Agent runtime v2 (owner decision D27, 6 Dec)
The agents are the product, so they run as real always-on agents, not as a cron job.

| Part | Design |
|---|---|
| Runtime | `apps/worker`: one Node process on **Railway** running all four agents. Vercel keeps the web app and paid API. The GitHub cron becomes a watchdog: it pages the owner if the worker heartbeat is older than 5 min |
| Events | The worker polls the mirror node every 3 s for: payments to desk, messages on our HCS topics, schedule state, the Bloxchain vault events. Each event wakes the agent that owns it within seconds |
| Agent shape | Each agent is a **LangGraph** `StateGraph`: `observe → reason → policy_gate → act → record`. State is checkpointed in Neon (`PostgresSaver`): memory across runs, resume after a crash, full replay for the audit trail |
| Human approval | A vault-sized action calls `interrupt()`. The graph pauses until the Bunker Key ceremony resumes it with `Command({resume})` carrying the verified phone signature. The ceremony is a standard human-in-the-loop step, not a side channel |
| Tools | Hedera actions go through **Hedera Agent Kit v4** (`HederaLangchainToolkit`) with only the plugins each agent needs. Kit **policies and hooks** enforce the safety rule at the tool layer: transfers only to committed exits or allow-listed payees, amount caps, `RejectToolPolicy` for everything else. ENS and Bloxchain calls are our own tools with the same hook |
| LLM | Rhizo through LangChain `ChatOpenAI` with `baseURL` = Rhizo and a fetch that pays per call over x402 `[VERIFY the fetch override]`. Structured output for every decision |
| Guard | Deterministic graph with **no LLM**: an attacker cannot talk the guard into anything |
| Market behaviour | `watch` and `cfo` discover paid services in the Blocky402 bazaar, compare price to value, and buy under a daily budget, logging why. Bunker is a buyer and a seller in the agent market |
| New product: Watchlist | `POST /api/x402/watch` ($0.05 per account per 24 h). An outside agent registers an account; `watch` monitors it continuously and pushes an alert over HCS (or an allow-listed webhook; never an arbitrary URL, so there is no SSRF path) when its exposure grade or the threat level changes |
| Memory and learning | Every decision is scored later (CFO: realised result vs expected; watch: alarms vs what followed). Recent scores go into the next prompt; scores and memory show on `/agents` |
| `/agents` page | Each agent's graph drawn live with the current node lit, last runs, spend vs earnings, memory and scores |

