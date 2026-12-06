# Bunker: ETHGlobal submission text (ready to paste)

Event: ETHGlobal Agentic Markets. Deadline Sun 6 Dec 2026, 22:30 IST; plan to submit by 21:30. Written in P10 from the repo and the live site. Replace `<VIDEO_URL>` and `<JUDGE_CODE>` on the day. Character limits of the form were not published; trim if a field refuses. This file replaces the earlier draft (it is in git history).

## 1. Title
Bunker

## 2. Tagline
Agents that sell quantum-risk checks and move their own money first, but only through exits a human committed in advance.

## 3. Short description (under 280 characters)
Bunker is a small company of AI agents on Hedera, ENS and Bloxchain. It sells counterparty and post-quantum checks over x402, runs its own DeFi treasury, and at a threat level 3 fires only exits that a human pre-committed on an offline phone. Testnet only.

(Count: 256 characters.)

## 4. Long description
**Problem.** Before an agent pays or swaps, nobody checks who can mint, freeze or wipe the token or move the account's money. Underneath sits a longer risk: agents sign around the clock with classical keys, and on Hedera every key is public on the mirror node. Agents cannot read cryptanalysis papers or keep an offline secret.

**What Bunker is.** Four agents and one phone.
- `watch` reads advisories, papers and Polymarket odds and posts a signed threat level 0-3 to HCS and ENS.
- `desk` sells Check ($0.01), Threat ($0.001) and Notary ($0.002) over x402 and is the `payTo` account.
- `cfo` runs the treasury: an LLM fills a fixed form, a deterministic policy clips or vetoes it, and every decision is anchored on HCS.
- `guard` rotates keys in place, fires exits, locks down the vaults and flips the ENS status. It uses no LLM.
- The **Bunker Key** is a phone in airplane mode that approves big moves by QR.

**The one rule.** Agents can pull the alarm. They can never pick the exit. Humans commit every exit while things are calm. Under threat an agent can only fire an exit that already exists.

**What you can verify now.** A paid Check settles on HashScan. `/books` splits outside revenue from ours. `/decisions` shows three real CFO decisions with rejected options. A real phone signed an exit on Hedera. A drill fires the exit, locks both vaults, sets ENS to `evacuating`, rings the phone, and the attacker fails five ways on three chains.

**Honest limits.** Testnets only. Profit is negative (outside revenue $0.06 against about $1.07 of costs, mostly network fees). Bonzo testnet deposits revert for every caller. The drill is a labelled simulation. Post-quantum signatures are evidence, not on-chain enforcement. Full list: [README honest limits](https://github.com/Abhishek222983101/bunker/blob/main/README.md#honest-limits).

## 5. How it is made
| Part | Stack |
|---|---|
| App and API | Next.js 16 on Vercel, Neon Postgres (Drizzle), MCP server, `/docs` portal |
| Agents | `apps/worker` on Railway: one LangGraph graph per agent, checkpointed in Neon; Hedera Agent Kit v4 policies refuse bad spends before signing; the mirror node is polled every 3 s |
| Hedera | `@hiero-ledger/sdk` 2.90.1, HCS (5 topics), Schedules, hollow accounts, in-place key rotation, x402 via Blocky402, SaucerSwap V2, Chainlink, Rhizo inference |
| ENS | viem on Sepolia ENSv2: PermissionedResolver per agent, EAC, UserRegistry, ENSIP-25/26/28/31, ERC-8004 |
| Bloxchain | `@bloxchain/sdk` 2.0.2 on Base Sepolia, official BasicFactory, two governed vaults |
| Post-quantum | `@noble/post-quantum`: ML-DSA-65 and SLH-DSA-SHA2-128s, domain-separated envelopes |
| Phone | Offline PWA at `/key`, strict CSP (`connect-src 'none'`), animated QR (bc-ur) |
| Language | TypeScript. Not built: the Rust verifier and the PQGate contract |

Hacky bits: the phone signs the whole `ScheduleCreate` body so it can read what it approves; a Bloxchain pre-signed lockdown is bound to the owner nonce, so we re-sign before each drill (D44); BasicAccount has no ERC-1271, so ENS links the vault by a text record.

New vs reused: all code was written during the event in this repo. The landing shell was ported from the owner's earlier public NiryatIQ project with new content ([README](https://github.com/Abhishek222983101/bunker/blob/main/README.md#new-vs-reused)). AI use: [AI_USAGE.md](https://github.com/Abhishek222983101/bunker/blob/main/docs/07-submission/AI_USAGE.md).

## 6. Partner prizes selected (up to 3)
- Hedera (both tracks: Most Profitable Agent and Smartest DeFi Agent, one partner prize)
- ENS (Best Integration of AI Agents with ENSv2)
- ParticleCS / Bloxchain (Best Governed Agentic App)

## 7. How each partner is used
**Hedera, Most Profitable Agent.** `desk` earns USDC over x402 settled by Blocky402 and spends on Rhizo inference over x402. `/books` is built from the mirror node and separates outside revenue from ours. Rows MPA-Q1 to Q4, X2, X4, X5, H1 to H6 are in [PROOFS](https://github.com/Abhishek222983101/bunker/blob/main/docs/06-proofs/PROOFS.md). Settlement: [tx](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.266251122).

**Hedera, Smartest DeFi Agent.** `cfo` reads the level from HCS, an LLM proposes, a policy clips, SaucerSwap V2 executes, and the decision is anchored on HCS and scored after the fact ([swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913)). The vault is a 2-of-2 with the phone ([exit schedule](https://hashscan.io/testnet/schedule/0.0.11759370)). Bonzo is wired but blocked upstream and said so.

**ENS.** A cold agent starts from `check.bunkerdesk.eth` and resolves endpoints, ERC-8004 link, signed consents, payment preference and the PQ key chain, then pays. `watch` can write only `threat.level`; a forbidden edit reverts on-chain ([tx](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947)). A fleet subname is spawned, pruned and regrown (a labelled test customer).

**Bloxchain / ParticleCS.** A Bunker Vault and a Client Vault minted from the official factory. Five separate actors; the agent can only request. One allowed payment, two mined rejections (`NoPermission`, `TargetNotWhitelisted`), a review cancel and approve, and a lockdown ([lockdown tx](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633)).

## 8. Partner feedback
| Partner | Link |
|---|---|
| Hedera | [docs/05-sponsors/hedera/FEEDBACK.md](https://github.com/Abhishek222983101/bunker/blob/main/docs/05-sponsors/hedera/FEEDBACK.md) |
| ENS | [docs/05-sponsors/ens/FEEDBACK.md](https://github.com/Abhishek222983101/bunker/blob/main/docs/05-sponsors/ens/FEEDBACK.md) |
| Bloxchain | Root [FEEDBACK.md](https://github.com/Abhishek222983101/bunker/blob/main/FEEDBACK.md) (11 items, what worked, asks) |

**Bloxchain Builder Feedback Form completed.**

## 9. Links
| Item | Link |
|---|---|
| Live demo | https://bunker-delta-two.vercel.app |
| Public repo | https://github.com/Abhishek222983101/bunker |
| Video | `<VIDEO_URL>` |
| Proofs page / file | https://bunker-delta-two.vercel.app/proofs and [PROOFS.md](https://github.com/Abhishek222983101/bunker/blob/main/docs/06-proofs/PROOFS.md) (47 of 68 rows; the rest are video, form and owner rows) |
| Books, decisions, drill | https://bunker-delta-two.vercel.app/books · https://bunker-delta-two.vercel.app/decisions · https://bunker-delta-two.vercel.app/drill |
| Agent discovery | https://bunker-delta-two.vercel.app/llms.txt · https://bunker-delta-two.vercel.app/.well-known/ucp · https://bunker-delta-two.vercel.app/openapi.json |
| Worker health | https://bunker-worker-production.up.railway.app/healthz |
| Docs | [docs/README.md](https://github.com/Abhishek222983101/bunker/blob/main/docs/README.md) and https://bunker-delta-two.vercel.app/docs |
| Per-partner folders | [hedera](https://github.com/Abhishek222983101/bunker/tree/main/docs/05-sponsors/hedera) · [ens](https://github.com/Abhishek222983101/bunker/tree/main/docs/05-sponsors/ens) · [bloxchain](https://github.com/Abhishek222983101/bunker/tree/main/docs/05-sponsors/bloxchain) |
| Security pass | [SECURITY-PASS.md](https://github.com/Abhishek222983101/bunker/blob/main/docs/04-build/SECURITY-PASS.md) |
| AI use | [AI_USAGE.md](https://github.com/Abhishek222983101/bunker/blob/main/docs/07-submission/AI_USAGE.md) |
| Judge "call me" | Code `<JUDGE_CODE>`; the call is placed only while the owner's laptop service runs |

## 10. Judges' Q&A (G15)
Short on purpose. Every claim here matches the README and PROOFS.

| # | Question | Answer |
|---|---|---|
| 1 | Why post-quantum? Is this hype? | The risk is not proven, so the threat level is labelled a judgement and the drill a drill. Official bodies are telling owners to accelerate, and Hedera publishes every key. Bunker claims only that exits should be committed before a break, not after |
| 2 | How do you know revenue is outside? | Each payer's funding trail is traced two hops on the mirror node. Our wallets and the labelled demo buyer are "ours" and never count. Outside revenue today is $0.06 from 6 jobs. An unknown wallet we do not know about could still hide, and we say so |
| 3 | Is it profitable? | No. Per job the margin is positive, but network fees make profit about -$1.01. Break-even is about 34 Checks a day. We show the real books instead of hiding it |
| 4 | What stops the agent draining the vault? | Hedera: the vault is 2-of-2 (guard and phone), and the exit destination is fixed in the schedule the phone signed. Base: the agent only has a request role, and loss is capped by a small float because Bloxchain gates target and selector, not amount or recipient |
| 5 | Why a phone in airplane mode? | It is the signer no network can reach. The page sets `connect-src 'none'`; it decodes the request itself and signs only an exit it created. A real phone signed our Hedera exit |
| 6 | Can the LLM be tricked? | The CFO LLM fills a fixed form and never names an address. A policy checks caps, slippage, allow-list, health factor and threat gates and can veto. Feed text is data. At L3 only committed exits can fire |
| 7 | How does the CFO decide? Is it smart? | See the three decisions in the README. One was scored +1 after the fact; one differed from the naive rule and followed the expected-value menu, which may be EV-greedy rather than smart. We show both |
| 8 | What is mocked or simulated? | The drill attacker (handed a retired key) and the level-3 input are labelled `drill: true` everywhere. Everything is testnet. Post-quantum signatures are not enforced on-chain yet |
| 9 | What did Bonzo do? | Deposits revert with `CALLER_NOT_AUTHORIZED` for every caller on the testnet pool. Our policy simulates first and vetoes, and the menu shows that reason. We claim the SaucerSwap swap, not a Bonzo deposit |
| 10 | What was built here and what is reused? | All code was written during the event. Reused: public npm packages, official Bloxchain and x402 docs, 21st.dev and shadcn parts (credited), and the landing shell from the owner's earlier NiryatIQ project with new content. AI use is disclosed in AI_USAGE.md |
| 11 | How can I check without your keys? | The 60-second block in the README: curl the paid route (402), the free check (grade F), `/api/data/*`, and see operator routes return 401. `/proofs` links every claim to an explorer |
| 12 | Why two signature families, and the cost? | ML-DSA-65 (lattices) and SLH-DSA-128s (hashes) fail independently. Sizes are 3,309 B and 7,856 B, so the phone answers with an animated QR of about 11 KB |

Judge-time facts to read from the screen, not from here: live outside revenue and job counts (`/books`), the current threat level (`/threat`), and the drill step states (`/drill`).

## For judges: run the real ceremony

You can run a real post-quantum ceremony on Hedera testnet yourself, in your own sandbox vault (labelled JUDGE SANDBOX; the owner's vault is never touched).
1. Open https://bunker-delta-two.vercel.app/ceremony, pick **Run it for real**, then **I'm a judge**.
2. Enter the judge code `<JUDGE_CODE>`.
3. Phone: open https://bunker-delta-two.vercel.app/key on your phone (works offline) and show the pairing code to the laptop camera. No phone? Press **Use the virtual phone** (simulated key, real chain run).
4. We create a 2-of-2 vault for you (our guard plus your phone key). Press **Show request**, then on the phone **Scan a request** and hold to approve. The laptop verifies ECDSA, ML-DSA-65 and SLH-DSA, then creates the Hedera schedule (HashScan link).
5. Press **Fire as a drill**: the guard signs and the schedule executes (HashScan link). You never choose the amount (0.1 HBAR) or the destination (your phone's own exit account). Limits: 12 sandboxes in total, one per session.
