# Hedera: session log (6 Dec 2026, IST)

Reconstructed only from `docs/04-build/BUILD-LOG.md`, `docs/04-build/DECISIONS.md`, the lane notes, `docs/06-proofs/artefacts.json` (recorded times, UTC converted to IST), transaction IDs (the seconds in a transaction ID converted to IST) and the brief for today's outside-buyer facts. "~" means approximate.

| Time (IST) | What | Evidence |
|---|---|---|
| ~08:45 to ~09:00 | Docs set written, scrubbed and committed; build not started | BUILD-LOG |
| 10:15 | P0 done: workspace, `@hiero-ledger/sdk` at exactly 2.90.1, Neon, health endpoint, CI green | BUILD-LOG |
| ~10:38 to 10:42 | Four ECDSA agent accounts seeded (desk, watch, cfo, guard) from labelled owner sources; five HCS topics created | [desk](https://hashscan.io/testnet/account/0.0.11757048), [guard](https://hashscan.io/testnet/account/0.0.11757057), [threat topic](https://hashscan.io/testnet/topic/0.0.11757064) |
| ~10:41 | P1.6 spike: phone-style ECDSA signature on a frozen ScheduleCreate (60-day expiry accepted); desk as payer stays pending until the guard signs; guard as payer executes at once. First run had failed on the `@noble/curves` v1 Signature object (D36); payer rule recorded as D35 | [pending 0.0.11757098](https://hashscan.io/testnet/schedule/0.0.11757098), [executed at once 0.0.11757101](https://hashscan.io/testnet/schedule/0.0.11757101) |
| ~10:55 | First paid Check through Blocky402 (labelled demo buyer, ours): 0.01 USDC | [tx](https://hashscan.io/testnet/transaction/0.0.7162784%401796534751.163744835) |
| 11:15 | P1 done: `pnpm doctor` all green | BUILD-LOG |
| ~11:11 | First paid Check on production and desk pays Rhizo 0.003 USDC for the summary in the same job | [settlement](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.266251122), [Rhizo](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.032066301) |
| 11:34 | First scored threat levels anchored on HCS | [threat topic](https://hashscan.io/testnet/topic/0.0.11757064) |
| 11:40 to 12:25 | Decisions D38 to D43: Check scoring, `withX402` seller, two-step buyer, Rhizo model fix, threat score | DECISIONS |
| 12:30 | P2, P3 and B0 done and live on Vercel (BUILD-LOG 12:30 entry); Bunker Check listed in the Blocky402 bazaar | BUILD-LOG |
| 12:16 to 12:17 | Vault (KeyList guard plus phone) and two hollow sealed accounts created (phone pairing is real) | [vault](https://hashscan.io/testnet/account/0.0.11758134), [sealed-1](https://hashscan.io/testnet/account/0.0.11758135) |
| 12:20 to 12:31 | Simulated-phone ceremony (test seed): proposal and exit schedules, three-family verify, guard fires | [test exit schedule](https://hashscan.io/testnet/schedule/0.0.11758273), [fire](https://hashscan.io/testnet/transaction/0.0.11757057%401796540481.125409714) |
| ~12:31 | Watch graph buys the Scoutbook feed (0.003 USDC, human allow-list) | [tx](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770) |
| 12:33 to 12:36 | ERC-8004 registrations on Hedera (agentIds 501 to 504) | [501](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) |
| 12:40 | Worker live on Railway; Notary repriced 2000 to 2500 microUSDC (HCS books note); Watchlist alert on HCS | [healthz](https://bunker-worker-production.up.railway.app/healthz), [books message 2](https://hashscan.io/testnet/topic/0.0.11757073/message/2) |
| 12:44 | HCS-11 profile for the desk (HCS-1 file; standards inscriber got HTTP 401) | [topic](https://hashscan.io/testnet/topic/0.0.11758424) |
| 12:46 | Paid Watchlist call 0.05 USDC (labelled demo buyer, ours) | [tx](https://hashscan.io/testnet/transaction/0.0.7162784%401796541075.558840118) |
| ~13:30 | PE, P4, P5, P6 done in four parallel lanes; the ceremony passes on a production build after `serverExternalPackages: ["@hiero-ledger/sdk"]` | BUILD-LOG |
| 13:59 to 14:00 | Real-phone ceremony: the offline phone signed EXIT-1 with ECDSA, ML-DSA-65 and SLH-DSA-128s; the laptop read the 11,279 B animated QR and verified all three; desk paid the ScheduleCreate; guard fired: 1 HBAR from the vault to sealed-1 | [schedule 0.0.11759370](https://hashscan.io/testnet/schedule/0.0.11759370), [guard ScheduleSign](https://hashscan.io/testnet/transaction/0.0.11757057%401796545766.788209165), [HCS message 8](https://hashscan.io/testnet/topic/0.0.11757074/message/8) |
| ~14:15 | An outside team's auditor agent ("Mystery Shopper") buys a Check from Bunker | https://hashscan.io/testnet/transaction/0.0.7162784@1796546709.196266493 |
| 14:44 | Drill: desk rotated in place (rotation 1); two topics' submit keys follow | [tx](https://hashscan.io/testnet/transaction/0.0.11757048%401796548476.414488918) |
| ~14:52 | Drill: rotation 2 and the attacker bot (5 of 5 rejected, incl. a vault-to-attacker schedule that stays pending); whole L3 list in 34 s | [rotation 2](https://hashscan.io/testnet/transaction/0.0.11757048%401796548916.105869230), [schedule 0.0.11760009](https://hashscan.io/testnet/schedule/0.0.11760009) |
| 14:53 | One alert test call to the owner's own phone (ledger 1 of 10); internal 0.1 USDC from watch to cfo (ours) so the CFO can pay Rhizo | `drill.alert.test-call`, [top-up](https://hashscan.io/testnet/transaction/0.0.11757052%401796549020.810744733) |
| ~15:00 | Bunker's desk buys the outside auditor's `/report` for 0.002 USDC; the endpoint was read from its ENS record | https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915 |
| ~15:20 | Books: 5 outside paid jobs = 0.05 USDC | https://bunker-delta-two.vercel.app/api/data/books |
| ~14:50 to ~15:10 | P7 CFO: level L2 read from HCS (watch's threat seq 10); the LLM chose `SWAP_HBAR_TO_USDC` 25%; policy clipped it; SaucerSwap V2 swap of 4.55 HBAR for 6.264327 USDC, scored +1. Decisions anchored on `decisions` (seq 3 to 6 and 12). Internal 0.1 USDC watch to cfo top-up (14:53) paid for the inference | [swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913), [seq 3](https://hashscan.io/testnet/topic/0.0.11757070/message/3), [seq 6](https://hashscan.io/testnet/topic/0.0.11757070/message/6), [seq 12](https://hashscan.io/testnet/topic/0.0.11757070/message/12) |
| ~15:10 | Bonzo deposit reverts `CALLER_NOT_AUTHORIZED` for the CFO (USDC and WHBAR) and for every caller since about 5 Dec; policy vetoes it by simulation; borrow-then-repay not live | [USDC](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344), [WHBAR](https://hashscan.io/testnet/transaction/0.0.11757056%401796548459.030454395) |
| ~15:30 | PROOFS.md re-synced to 39 of 68 rows; MPA-Q3, X2, H1 recorded (4 outside counterparties) | `docs/06-proofs/PROOFS.md` |

## Friction hit in the session
| When | What | Feedback item |
|---|---|---|
| ~10:41 | noble-curves v1 Signature silently ignored | H3 |
| ~10:41 | Payer signature counts toward the schedule | H2 |
| ~13:30 | `Transaction.fromBytes` fails in a Next production build | H1 |
| P6 | ScheduleCreate decode loses expiry; 180 s window with slow SLH-DSA | H4, H5 |
| P7 | Two USDCs; pool 28x off Chainlink | H8 |
| ~15:10 | Bonzo deposit `CALLER_NOT_AUTHORIZED` for every caller | H17 |
| 12:44 | HCS-11 inscriber HTTP 401 | H10 |
| ~12:29 | Rhizo model swap, four paid calls wasted | H15 |
