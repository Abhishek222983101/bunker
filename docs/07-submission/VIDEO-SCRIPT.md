# Video script: 3:30, owner's own voice

For the owner to record (G3 to G8: 2 to 4 min, own voice, no TTS, no speed-up, laptop screen at 1080p, at most 4 bullets per slide, not recorded on a phone). The longer plan with coverage tables and fallbacks is [DEMO-SCRIPT.md](DEMO-SCRIPT.md); this is the shorter cut. Say numbers only as you see them on screen.

## Before you record
| Step | Command or action |
|---|---|
| Phone | `/key` open, airplane mode, brightness up. Cover the screen when the alert call comes in |
| Laptop | Tabs ready: `/` , terminal, `/decisions`, `/ceremony`, `/drill`, `/books`, `/proofs`. `OPERATOR_TOKEN` at hand (never show it) |
| Lockdown | Owner presign, right before each take: `pnpm tsx scripts/bloxchain/presign-lockdown.ts --fleet` |
| Check | `curl -s https://bunker-delta-two.vercel.app/api/health` returns ok; worker healthz returns ok |
| After a take | `pnpm tsx scripts/demo/drill-run.ts --reset`, then `pnpm tsx scripts/bloxchain/lockdown.ts --fleet --rearm` |

## Script
| Time | Screen | Say (own words, about this) | Slide bullets (max 4) |
|---|---|---|---|
| 0:00-0:20 | Slide, then `/` | "Before an agent pays or swaps, who can mint, freeze or wipe this token? Today nobody checks. And underneath, every key on Hedera is public, while quantum risk is moving from theory to planning. Bunker is a small company of agents that checks, and moves first." | Agents pay with nobody checking / Keys are public and classical / Bunker checks and moves first / Testnet only |
| 0:20-0:50 | Terminal: `curl -i "https://bunker-delta-two.vercel.app/api/x402/check?target=0.0.429274"` shows the 402; then the paid result (grade F); HashScan settlement | "A paid check over x402. The server answers 402 with a price. The buyer pays in USDC on Hedera, and here is the settlement on HashScan. Grade F: one classical key can mint this token. Bunker also bought inference from Rhizo to write it: it earns and it spends." | none |
| 0:50-1:10 | `/threat`, then slide | "Watch scores a threat level from advisories, papers and prediction-market odds. It is a judgement, not a proof. One rule: agents can pull the alarm, they can never pick the exit." | Agents pull the alarm / They never pick the exit / Humans commit exits while calm / The vault needs the phone |
| 1:10-1:45 | `/decisions`: open the swap decision; then the HCS anchor | "The CFO reads the level from HCS. An LLM fills a fixed form and never names an address. A policy clips it. Here it swapped HBAR to USDC at level 2, with the rejected options and the expected value. Scored after the fact: got what the quote said. One case where the LLM differed from the naive rule, and you can judge it. Bonzo deposits revert for everyone on testnet, and the page says so." | none |
| 1:45-2:20 | `/ceremony` on the laptop; webcam on the phone in airplane mode | "Now the Bunker Key. This phone is in airplane mode. The laptop shows a QR. The phone decodes the transaction itself and shows it in plain words: move funds to sealed exit one, an exit I made while calm. I hold to approve. It answers with an animated QR of three signatures, about 11 kilobytes, two of them post-quantum. The laptop checks all three. The schedule now waits with the phone's signature." | none |
| 2:20-3:00 | `/drill` (start with `drill-run.ts --call --lockdown fleet --owner-wait 120 --regrow`) | "Key-compromise drill. It is a labelled simulation: the attacker is handed an old key. Level three. Watch the page: the desk key rotates, caps tighten, the guard fires the exit I committed, both vaults lock, ENS says evacuating, and my phone rings." (Answer the call.) "Now the attacker: invalid signature, a transfer that never executes, no permission, target not whitelisted, and an ENS write that reverts. Five attempts, three chains, all fail." | none |
| 3:00-3:15 | `/books` | "These are the books, built from the mirror node. Outside revenue is separate from our own purchases. Outside revenue is small, and profit is negative because network fees are bigger. I would rather show that than hide it." (Read the live numbers.) | none |
| 3:15-3:30 | `/proofs`, open one row | "Don't trust me. Every claim has a link. All of it is testnet and every drill is labelled. Repo and live link below." | Testnet only / Drills are labelled / Every claim has a link / Repo and live link on screen |

## Order check against the brief
problem, landing, paid check over x402 (curl), threat, CFO decision on `/decisions`, real phone ceremony on `/ceremony`, drill on `/drill` (exit fires, lockdown, ENS evacuating, phone rings, attacker fails five ways), `/books`, `/proofs`.

## Notes
- Cut waiting (settlement, one QR loop pass) in the edit. Never speed up.
- Owner cancel in the drill (DEMO-SCRIPT beat 3:20) is optional here; it needs the Bloxchain review path before the lockdown ([lanes/drill.md](../04-build/lanes/drill.md), open issue 1).
- Never show the phone number, tokens or `.env`.
- Judge "call me" only works while the laptop service runs (`drill-run.ts --judge-calls`).
