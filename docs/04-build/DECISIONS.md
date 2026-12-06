# Decisions

The owner's decisions and the design choices that follow from them. If another doc disagrees with this file, this file wins (`docs/02-architecture/DESIGN-KERNEL.md` defers to it).

Labels: `[CONFIRMED]` the owner said it. `[DECISION]` a design choice made with the owner's direction. `[ASSUMED]` an inference that waits for the owner.

## D1–D15 (carried over from the research notebook, short form)
| # | Date | Decision | Why | Label |
|---|---|---|---|---|
| D1 | 6 Dec | Solo entry | Owner's choice | [CONFIRMED] |
| D2 | 6 Dec | Classic "From Scratch" track. No code from the owner's earlier projects; only general patterns and two existing testnet accounts (seed source) | Keeps every main prize and Finalist open | [CONFIRMED] |
| D3 | 6 Dec | Use all 3 partner slots; Hedera is one of them (2 tracks) | Maximises tracks | [CONFIRMED] |
| D4 | 6 Dec | The demo must be visual and memorable: live system map, a human moment, a rejected path | Owner, from an earlier win | [CONFIRMED] |
| D5 | 6 Dec | The repo is written for judges' agents: sponsor docs per track, docs/06-proofs/PROOFS.md, FEEDBACK.md, AI_USAGE, AGENTS.md, a sponsor-check script | A proven playbook | [CONFIRMED] |
| D6 | 6 Dec 03:35 | Partners locked: Hedera (Most Profitable Agent and Smartest DeFi Agent), ENS (deep, not cosmetic), ParticleCS / Bloxchain. Uniswap and Tachi dropped | Owner took the default after the crowding discussion | [CONFIRMED] |
| D7 | 6 Dec 03:35 | Ambition over timeline: pick the most ambitious, useful, visual idea. Every integration must be natural. Deadline stays 22:30 IST | Owner | [CONFIRMED] |
| D8 | 6 Dec 06:00 | Direction: D4 "Bunker", a pre-break post-quantum readiness desk for the agent economy | Owner said yes | [CONFIRMED] |
| D9 | 6 Dec 06:00 | Repo is public from the start. Commits every 1–2 h with the noreply identity | Owner | [CONFIRMED] |
| D10 | 6 Dec 06:00 | No mainnet spend. Mainnet is a bonus only (MPA-X1, ENS-X1). Stay on free testnets | Owner: no money | [CONFIRMED] |
| D11 | 6 Dec 06:00 | The owner's own wallets fund gas and act as labelled demo buyers. They never count as outside revenue | MPA-Q3 rule text; Hedera traces funding | [DECISION] |
| D12 | 6 Dec 06:00 | The owner has an offline (airplane-mode) phone for the Bunker Key | Owner | [CONFIRMED] |
| D13 | 6 Dec 06:20 | Name "Bunker", fresh repo, free Vercel URL. No earlier brand or domain | Owner: from-scratch optics | [CONFIRMED] |
| D14 | 6 Dec 06:20 | Outside revenue plan: at least 1 independent payer by 14:00, aim for 5–10. Other teams' agents first, then real people with faucet-funded wallets. Every payer is labelled. Wallets we create never count | Rule text; Hedera "related accounts" tracing | [DECISION] |
| D15 | 6 Dec 06:20 | The Twilio voice alert is a stretch, to the owner's own number only (from env, never from a request). No public "call me" form | Toll-fraud and international-rate risk; call-safety rule | [ASSUMED] pending owner |

## New decisions (6 Dec 08:40 IST)
| # | Date | Decision | Why | Label |
|---|---|---|---|---|
| D16 | 6 Dec 08:40 IST | **Pre-committed exits are the safety rule.** Agents can pull the alarm; they can never pick the exit. Humans commit every exit while calm (evacuation destinations, lockdown rule set, next key set `pq.next`), signed with two PQ families and anchored on HCS and ENS. Agents may only fire a committed exit, and only tighten | A stolen key or a prompt-injected agent must not be able to send money anywhere new. The worst case of a poisoned feed is an early move into our own sealed accounts | [DECISION] |
| D17 | 6 Dec 08:40 IST | **The phone signs `ScheduleCreate` bodies, never a bare `ScheduleSign`.** The phone decodes the inner transfer and checks the destination against its own exit list | A `ScheduleSign` body holds only a schedule ID. An offline phone cannot see what that schedule does, so a compromised laptop could swap schedule A for B | [DECISION] |
| D18 | 6 Dec 08:40 IST | **Sealed hollow accounts are the evacuation targets.** `sealed-1` and `sealed-2` are created by sending HBAR to an EVM alias whose key exists only on the phone | A never-used alias exposes only a hash of its public key. Shor's algorithm needs the public key, so it is the one quantum-safe-at-rest primitive Hedera offers today | [DECISION] |
| D19 | 6 Dec 08:40 IST | **The Bloxchain lockdown is pre-signed just before the drill**, bound to the vault's `txCounter`. The fallback is the owner running `scripts/bloxchain/lockdown.ts`. FEEDBACK asks for a nonce-independent, tighten-only emergency action | Checked 6 Dec: a meta-tx binds to `txCounter` and the signer's nonce, so a lockdown signed at setup goes stale after the next vault transaction | [DECISION] |
| D20 | 6 Dec 08:40 IST | **The Bloxchain vault is linked in ENS by a text record** (`agent-context` and `vault.base`), not by an ENSIP-28 consent | Checked 6 Dec: BasicAccount has no ERC-1271, so the vault cannot sign a consent. Both FEEDBACK files say so | [DECISION] |
| D21 | 6 Dec 08:40 IST | **TypeScript plus a Rust verifier.** Solidity (`PQGate`) is a stretch only | The Rust CLI gives a second, independent implementation that checks every envelope. One day is too short to make an on-chain verifier a dependency | [DECISION] |
| D22 | 6 Dec 08:40 IST | **Neon for state, plus a GitHub Actions heartbeat** that calls the tick route every 10 min | Free tiers, no always-on server on Vercel. The heartbeat also keeps Neon warm | [DECISION] |
| D23 | 6 Dec 08:40 IST | **Twilio calls only the owner's number, capped at 10 calls (3 per hour), with a 5-second clip in the owner's own voice.** The number lives only in env | Call-safety rule; the ETHGlobal voice rule (no TTS); a firm account | [DECISION] |
| D24 | 6 Dec 08:40 IST | **HCS carries hashes and URLs, not full PQ signatures.** One message stays within 1,024 B; the full envelope sits at `/api/r/<id>` | An SLH-DSA-128s signature alone is 7,856 B. Anyone can recompute the hash from the stored payload | [DECISION] |
| D25 | 6 Dec 08:40 IST | **The Bunker Vault on Base holds only a float.** The reserve stays in the Hedera vault (2 of 2) | Bloxchain gates by target and selector, not by amount or recipient. The float bounds the loss | [DECISION] |
| D26 | 6 Dec | Reuse the NiryatIQ landing page and site shell (structure and motion), rewrite all content; disclose it in README "New vs reused" | Owner priority is the product, not the landing; disclosure keeps G11 safe | [CONFIRMED] |
| D27 | 6 Dec | Agents run always-on on Railway as LangGraph graphs with Hedera Agent Kit v4 tools, policies and hooks; guard stays LLM-free; add bazaar buying and the Watchlist product | Owner: the agent part must be the strongest in the event; cron-on-serverless was not autonomous enough | [CONFIRMED] |
