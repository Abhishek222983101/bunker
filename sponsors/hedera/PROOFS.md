# Hedera: proofs

Every link below is copied from `docs/06-proofs/PROOFS.md`, `docs/06-proofs/ADDRESSES.md` / `artefacts.json` or a lane note. Times are IST, 6 Dec 2026 (the time the artefact was recorded). Drill and test items are labelled.

## Outside buyer (fresh, 6 Dec)

| What | Link |
|---|---|
| An outside team's auditor agent ("Mystery Shopper", `auditor.mysteryshopper-x402.eth`) bought a Check from Bunker, about 14:15 IST (from the transaction id) | https://hashscan.io/testnet/transaction/0.0.7162784@1796546709.196266493 |
| Bunker's desk bought that auditor's `/report` for 0.002 USDC, about 15:00 IST; the endpoint was read from the auditor's ENS record | https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915 |
| Books at that time: 5 outside paid jobs = 0.05 USDC (source: main-session brief, 6 Dec ~15:20; live numbers at `/api/data/books`) | https://bunker-delta-two.vercel.app/api/data/books |

Note: `docs/06-proofs/PROOFS.md` was re-synced at about 15:30 IST (39 of 68 rows) and now records MPA-Q3, X2 and H1 with 4 outside counterparties, and the CFO rows SDA-Q1, X3, X4 and H2.

## By criterion

| ID | Status | Proof links | Note |
|---|---|---|---|
| MPA-Q1 | ✅ | [open](https://hashscan.io/testnet/account/0.0.11757048) |  |
| MPA-Q2 | ✅ | [open](https://bunker-delta-two.vercel.app/api/data/books) | books v0 (JSON). The /books page is part of the UI work. |
| MPA-Q3 | ✅ | [open](4 outside counterparties (0.0.11741433, 0.0.11708160, 0.0.11759570, 0.0.11644776) | Recorded in PROOFS.md: 4 outside counterparties. |
| MPA-Q4 | ✅ | - |  |
| MPA-Q5 | 🎬 video | - |  |
| MPA-X1 | ➖ not entered | - | Owner decision; default is no (D10, OPEN-QUESTIONS Q2: no money). |
| MPA-X2 | ✅ | [open](other teams' agents buy: Mystery Shopper auditor (auditor.mysteryshopper-x402.eth) | Recorded in PROOFS.md: 4 outside counterparties. |
| MPA-X3 | ✅ | [books topic message 2](https://hashscan.io/testnet/topic/0.0.11757073/message/2) |  |
| MPA-X4 | ✅ | [open](https://api.testnet.blocky402.com/discovery/resources) |  |
| MPA-X5 | ✅ | [open](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) · [HCS-11 profile topic](https://hashscan.io/testnet/topic/0.0.11758424) |  |
| MPA-H1 | ✅ | [open](real counterparties, not the builder; Bunker also buys from them (0.002 USDC report from the auditor: https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915) | Recorded in PROOFS.md: 4 outside counterparties. |
| MPA-H2 | ✅ | [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.032066301) · [desk buys the auditor's /report, 0.002 USDC](https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915) |  |
| MPA-H3 | ✅ | - |  |
| MPA-H4 | ✅ | [open](https://bunker-delta-two.vercel.app/llms.txt) |  |
| MPA-H5 | ✅ | [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770) · [desk buys the auditor's /report](https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915) | Bunker buys from other teams' agents: the Scoutbook feed and now an outside auditor's report. |
| MPA-H6 | ✅ | [open](https://hashscan.io/testnet/topic/0.0.11757073/message/2) | One real price change (Notary 2000 to 2500 microUSDC). The `winding-down` drill flag is not built. |
| SDA-Q1 | ✅ | [open](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) · [decision envelope on HCS decisions (seq 3)](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [Bonzo deposit reverted (USDC), evidence](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344) · [Bonzo deposit reverted (WHBAR), evidence](https://hashscan.io/testnet/transaction/0.0.11757056%401796548459.030454395) | CFO graph run: HCS level L2, the LLM chose SWAP_HBAR_TO_USDC 25%, policy clipped it, SaucerSwap V2 router swap of 4.55 HBAR for 6.264327 USDC (0.0.5449), scored +1 against the QuoterV2 quote. The Bonzo deposit is vetoed by its own simulation: the live pool reverts CALLER_NOT_AUTHORIZED for every caller since about 5 Dec (labelled, upstream). The borrow-then-repay path (P7.7) is logic plus tests only, not live. |
| SDA-Q2 | ✅ | - |  |
| SDA-Q3 | 🎬 video | - |  |
| SDA-X1 | ✅ | [open](https://bunker-delta-two.vercel.app/api/data/threat) |  |
| SDA-X2 | ✅ | [open](https://hashscan.io/testnet/schedule/0.0.11759370) · [guard ScheduleSign (executed)](https://hashscan.io/testnet/transaction/0.0.11757057%401796540481.125409714) · [ceremony record on HCS](https://hashscan.io/testnet/topic/0.0.11757074/message/6) | Human approval proven with the real phone; CFO caps are tighten-only (kv cfo.caps) and every decision carries policy checks. |
| SDA-X3 | ✅ | [open](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [decision anchor seq 3](https://hashscan.io/testnet/topic/0.0.11757070/message/3) · [decision anchor seq 4](https://hashscan.io/testnet/topic/0.0.11757070/message/4) · [decision anchor seq 5](https://hashscan.io/testnet/topic/0.0.11757070/message/5) · [decision anchor seq 6](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [decision anchor seq 12](https://hashscan.io/testnet/topic/0.0.11757070/message/12) | PQ-signed decision envelopes on topic 0.0.11757070, messages 3 to 6 and 12. |
| SDA-X4 | ✅ | [open](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [watch threat level read by the CFO (HCS seq 10)](https://hashscan.io/testnet/topic/0.0.11757064/message/10) · [CFO→guard proposal (seq 6, drill)](https://hashscan.io/testnet/topic/0.0.11757070/message/6) · [CFO→guard proposal (seq 12, drill, differs from naive rule)](https://hashscan.io/testnet/topic/0.0.11757070/message/12) | watch to cfo to guard: the CFO reads watch's level from HCS threat seq 10 and posts a drill-labelled vault-release proposal; only the human ceremony can act on it. |
| SDA-X5 | ✅ | [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770) |  |
| SDA-X6 | ✅ | [open](https://hashscan.io/testnet/topic/0.0.11758424) · [desk account (memo hcs-11:...)](https://hashscan.io/testnet/account/0.0.11757048) · [ERC-8004 registration (desk)](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) |  |
| SDA-H1 | ✅ | [open](https://hashscan.io/testnet/schedule/0.0.11759370) · [ceremony record on HCS](https://hashscan.io/testnet/topic/0.0.11757074/message/5) |  |
| SDA-H2 | ✅ | [open](https://hashscan.io/testnet/topic/0.0.11757070/message/3) | Partial: the CFO trades on the news-and-odds-derived threat level (HBAR to USDC at L2). It does not trade a prediction market. |
| SDA-H3 | ✅ | - | Optional, not built. |

## Every artefact (time order)

| Time | Name | Kind | Link | Note |
|---|---|---|---|---|
| 10:42 | `hedera:desk` | account | [open](https://hashscan.io/testnet/account/0.0.11757048) | ECDSA + EVM alias 0xd7c1b5f8023ad1dbcc794f115def0c770b5042ff; USDC associated |
| 10:42 | `hedera:watch` | account | [open](https://hashscan.io/testnet/account/0.0.11757052) | ECDSA + EVM alias 0x0b280ba0a5ac9014d2db45b571922c2108f03abc; USDC associated |
| 10:42 | `hedera:cfo` | account | [open](https://hashscan.io/testnet/account/0.0.11757056) | ECDSA + EVM alias 0xaadfda696d1091772cb6b651f1f8a367b6d87c46; USDC associated |
| 10:42 | `hedera:guard` | account | [open](https://hashscan.io/testnet/account/0.0.11757057) | ECDSA + EVM alias 0x0d95b9c940616e18f8a6e75e278d0193fbb0a080; USDC associated |
| 10:42 | `hcs:threat` | topic | [open](https://hashscan.io/testnet/topic/0.0.11757064) | submit key = posting agent; admin key = guard |
| 10:42 | `hcs:reports` | topic | [open](https://hashscan.io/testnet/topic/0.0.11757068) | submit key = posting agent; admin key = guard |
| 10:42 | `hcs:decisions` | topic | [open](https://hashscan.io/testnet/topic/0.0.11757070) | submit key = posting agent; admin key = guard |
| 10:42 | `hcs:books` | topic | [open](https://hashscan.io/testnet/topic/0.0.11757073) | submit key = posting agent; admin key = guard |
| 10:42 | `hcs:ceremony` | topic | [open](https://hashscan.io/testnet/topic/0.0.11757074) | submit key = posting agent; admin key = guard |
| 10:42 | `seed:0.0.11332739:1796533697.955402081` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11332739%401796533697.955402081) | labelled seed from an owner source (before books open) |
| 10:42 | `seed:0.0.11332739:1796533701.959312789` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11332739%401796533701.959312789) | labelled seed from an owner source (before books open) |
| 10:42 | `seed:0.0.11332739:1796533707.778652090` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11332739%401796533707.778652090) | labelled seed from an owner source (before books open) |
| 10:42 | `seed:0.0.11332739:1796533713.890074212` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11332739%401796533713.890074212) | labelled seed from an owner source (before books open) |
| 10:42 | `seed:0.0.11333306:1796533717.509673489` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11333306%401796533717.509673489) | labelled seed from an owner source (before books open) |
| 10:42 | `spike:phone-signed-schedule` | schedule | [open](https://hashscan.io/testnet/schedule/0.0.11757098) | P1.6: phone-style ECDSA signature on a frozen ScheduleCreate body; pending until guard ScheduleSign; 60-day expiry accepted |
| 10:42 | `spike:guard-fires-schedule` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11757057%401796533909.020272698) | P1.6: guard ScheduleSign → executed |
| 10:42 | `spike:payer-signature-counts` | schedule | [open](https://hashscan.io/testnet/schedule/0.0.11757101) | P1.6: guard as ScheduleCreate payer executes at once → payer must be outside the vault KeyList |
| 10:56 | `x402:first-paid-check` | tx | [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796534751.163744835) | P2.6: demo buyer 0.0.11333306 (ours) paid 0.01 USDC to desk via Blocky402; report 01M94X1T57EZHJEWAJ5463BBYR |
| 10:56 | `hcs:first-report-anchor` | message | [open](https://hashscan.io/testnet/topic/0.0.11757068) | Report anchor: sha384 + ML-DSA sig hash + verify URL; ML-DSA and SLH both verify |
| 11:12 | `x402:prod-paid-check` | tx | [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.266251122) | first paid Check on production; report 01M94XY9TR5AK7R45051D61J0T verifies (ML-DSA + SLH), HCS reports seq 5 |
| 11:12 | `x402:rhizo-inference` | tx | [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.032066301) | desk → Rhizo 0.003 USDC for the report summary |
| 11:34 | `hcs:threat-level-1` | message | [open](https://hashscan.io/testnet/topic/0.0.11757064) | first scored level with the market term: L1 watch, score 0.478, ML-DSA + SLH signed by watch |
| 11:34 | `hcs:threat-level-0` | message | [open](https://hashscan.io/testnet/topic/0.0.11757064) | first scored level (rules + CISA joint statement): L1, 0.403 |
| 12:16 | `vault` | account | [open](https://hashscan.io/testnet/account/0.0.11758134) | P6.1: KeyList [guard, Bunker Key phone] threshold 2; 100 HBAR + 2 USDC |
| 12:17 | `sealed-1` | account | [open](https://hashscan.io/testnet/account/0.0.11758135) | P6.1: hollow account (key null) at the phone-derived EVM alias; never signed |
| 12:17 | `sealed-2` | account | [open](https://hashscan.io/testnet/account/0.0.11758139) | P6.1: hollow account (key null) at the phone-derived EVM alias; never signed |
| 12:20 | `ceremony-test-vault` | account | [open](https://hashscan.io/testnet/account/0.0.11758168) | P6 simulated-phone test vault (test seed, 5 HBAR). Drill/test only. |
| 12:22 | `ceremony-test-schedule` | schedule | [open](https://hashscan.io/testnet/schedule/0.0.11758184) | P6.5 simulated phone (test seed): ScheduleCreate paid by desk, phone-signed, verified ECDSA+ML-DSA+SLH-DSA, pending until guard fires |
| 12:22 | `ceremony-test-hcs` | hcs-message | [open](https://hashscan.io/testnet/topic/0.0.11757074/message/3) | P6.5 ceremony envelope anchored on HCS by guard |
| 12:22 | `ceremony-test-fire` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11757057%401796539944.348128418) | P6.6 guard ScheduleSign on 0.0.11758184; executed=true |
| 12:30 | `ceremony-test-proposal-schedule` | schedule | [open](https://hashscan.io/testnet/schedule/0.0.11758266) | P6.5 proposal via simulated phone (test seed): ScheduleCreate paid by desk, phone-signed, verified ECDSA+ML-DSA+SLH-DSA, pending until guard fires |
| 12:30 | `ceremony-test-proposal-hcs` | hcs-message | [open](https://hashscan.io/testnet/topic/0.0.11757074/message/5) | P6.5 ceremony envelope anchored on HCS by guard |
| 12:31 | `ceremony-test-exit-schedule` | schedule | [open](https://hashscan.io/testnet/schedule/0.0.11758273) | P6.5 exit via simulated phone (test seed): ScheduleCreate paid by desk, phone-signed, verified ECDSA+ML-DSA+SLH-DSA, pending until guard fires |
| 12:31 | `ceremony-test-exit-hcs` | hcs-message | [open](https://hashscan.io/testnet/topic/0.0.11757074/message/6) | P6.5 ceremony envelope anchored on HCS by guard |
| 12:31 | `ceremony-test-exit-fire` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11757057%401796540481.125409714) | P6.6 guard ScheduleSign on 0.0.11758273; executed=true |
| 12:33 | `erc8004-check` | erc8004 | [open](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) | ERC-8004 register on 0x8004A818BFB912233c491871b3d84c89A494BD9e (chain 296) for check.bunkerdesk.eth |
| 12:34 | `erc8004-watch` | erc8004 | [open](https://hashscan.io/testnet/transaction/0x1f0149b2051c070d613a64ad56e4e2dee23bb3e818683b15ebd979560b964829) | ERC-8004 register on 0x8004A818BFB912233c491871b3d84c89A494BD9e (chain 296) for watch.bunkerdesk.eth |
| 12:34 | `erc8004-cfo` | erc8004 | [open](https://hashscan.io/testnet/transaction/0x1d0e13b84f918adc20989261a65a3b0d73c794752657a1df78f330b376efeaee) | ERC-8004 register on 0x8004A818BFB912233c491871b3d84c89A494BD9e (chain 296) for cfo.bunkerdesk.eth |
| 12:35 | `erc8004-guard` | erc8004 | [open](https://hashscan.io/testnet/transaction/0xada2a106dcb47336851b09e0cd7466e3cb9229ad9c88d58496567cb495e36ff1) | ERC-8004 register on 0x8004A818BFB912233c491871b3d84c89A494BD9e (chain 296) for guard.bunkerdesk.eth |
| 12:40 | `worker-railway` | service | [open](https://bunker-worker-production.up.railway.app/healthz) | PE.2 worker on Railway: four graphs, mirror cursor, heartbeat |
| 12:40 | `market-purchase-scoutbook` | tx | [open](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770) | PE.6 watch graph bought the Scoutbook feed (another team's agent) for 0.003 USDC, policy-guarded, reasons logged |
| 12:40 | `hcs-price-change-notary` | hcs | [open](https://hashscan.io/testnet/topic/0.0.11757073/message/2) | PE.8 Notary price 2000 → 2500 µUSDC: measured cost 800 gave 60% margin below the 62% target |
| 12:40 | `hcs-watchlist-alert` | hcs | [open](https://hashscan.io/testnet/topic/0.0.11757064/message/9) | PE.6 baseline Watchlist alert for 0.0.429274 (labelled demo registration, ours) |
| 12:40 | `hcs-leaderboard-notice` | hcs | [open](https://hashscan.io/testnet/topic/0.0.11757064/message/7) | PE.6 agent-economy exposure leaderboard notice (12 bazaar payees graded) |
| 12:44 | `hcs11-desk-profile` | hcs-topic | [open](https://hashscan.io/testnet/topic/0.0.11758424) | HCS-11 profile; account memo bunker:desk; UAID uaid:aid:2jjYxRKn5NSXtchSrKe8cf1iBMdNrmPwiFy57WaoEDdDAG69FWpEcC6uatFHnKnX2S;uid=0.0.11757048;registry=erc8004;proto=mcp;nativeId=hedera:testnet:0.0.11757048 |
| 12:46 | `hcs-watchlist-alert-paid` | hcs | [open](https://hashscan.io/testnet/topic/0.0.11757064/message/11) | PE.6 baseline alert pushed by the watch graph on the Railway worker for the paid registration |
| 14:00 | `Real-phone exit EXIT-1 (schedule)` | kind | [open](https://hashscan.io/testnet/schedule/0.0.11759370) | owner's real phone signed ECDSA + ML-DSA-65 + SLH-DSA offline; laptop verified all 3; guard co-signed; 1 HBAR vault -> sealed-1 |
| 14:00 | `Real-phone exit fired (ScheduleSign by guard)` | kind | [open](https://hashscan.io/testnet/transaction/0.0.11757057%401796545766.788209165) | executed 1796545771.787 |
| 14:00 | `Real-phone ceremony record` | kind | [open](https://hashscan.io/testnet/topic/0.0.11757074/message/8) | HCS ceremony topic |
| 14:44 | `drill.rotate.desk.1796548492928` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11757048%401796548476.414488918) | P8.1 key rotation in place: desk 0.0.11757048: key v1 retired, v2 active; 2 topic submit key(s) follow [drill] |
| 14:52 | `drill.attacker.b` | drill-attempt | [open](https://hashscan.io/testnet/schedule/0.0.11760009) | DRILL ATTACKER: ScheduleCreate vault -> attacker (50 HBAR): rejected PENDING_NEVER_EXECUTES [drill attacker bot, labelled] |
| 14:52 | `drill.attacker.a` | drill-attempt | [open](https://hashscan.io/testnet/transaction/0.0.11757048%401796548916.105869230) | DRILL ATTACKER: transfer from desk signed with the retired key: rejected INVALID_SIGNATURE [drill attacker bot, labelled] |
| 14:53 | `cfo-inference-topup` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11757052%401796549020.810744733) | internal, ours: 0.1 USDC watch -> cfo so the CFO can pay Rhizo for decisions |
| 15:07 | `cfo-swap-1` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) | SaucerSwap swap decided by the CFO graph (decision 01M95AQBYFZ41JRXZ2E5C956ZQ) |
| 15:07 | `cfo-swap-probe` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11757056%401796548346.508216593) | first 1 HBAR router swap (setup check, not a decision) |
| 15:07 | `cfo-bonzo-deposit-reverted` | tx | [open](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344) | Bonzo deposit reverts CALLER_NOT_AUTHORIZED for all callers (mirror shows other accounts' deposits failing the same way since ~5 Dec) |
