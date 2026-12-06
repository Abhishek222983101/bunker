# Lane C: CFO and DeFi (P7.1 - P7.9)

Status (6 Dec 2026, ~15:10 IST). Labels: `[OBSERVED]` seen on chain or in a run, `[ASSUMED]` model input, `[VERIFY]` unchecked.

## Sub-phases
| # | Status | Proof |
|---|---|---|
| P7.1 inputs | done | `packages/hedera/src/defi/{chainlink,saucerswap,bonzo}.ts`; `pnpm tsx scripts/demo/cfo-snapshot.ts` prints the snapshot (every value `{value, source, at, url?}`) |
| P7.2 policy | done | `packages/core/src/policy/rules.ts`; `packages/core/test/policy.test.ts` (5 properties, 1,000 seeded runs each, plain vitest loops: fast-check is not installed) |
| P7.3 decide | done | `packages/agents/src/cfo/decide.ts`, `packages/agents/prompts/cfo.md` (sha256 stored per decision), zod schema from ARCH 9.5, one repair retry then HOLD |
| P7.4 execute | done: swap; Bonzo deposit **blocked upstream** | swap https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913 ; Bonzo below |
| P7.5 record | done | `decisions` rows + PQ-signed envelopes on HCS decisions topic `0.0.11757070`; `GET /api/data/decisions[?id=]` |
| P7.6 coordination | done | level read from HCS threat topic `0.0.11757064` (seq 10) via the mirror; CFO to guard proposal https://hashscan.io/testnet/topic/0.0.11757070/message/6 (drill-labelled) |
| P7.7 liquidation guard | **partly**: Bonzo borrow/repay not provable; the same guard runs for real on a SaucerSwap V2 LP position (below) | `liquidationTrigger` (debt and HF under 1.6, or L2+) wakes a paid decision from any timer run; `hfAfterBorrow` + HF >= 1.6 rule tested. A live borrow to repay cannot run (Bonzo) |
| P7.8 three decisions | done | links below |
| P7.9 proofs | done | scored decision; LLM differing from the naive rule |

## Bonzo: blocked upstream (labelled)
`LendingPool.deposit` reverts `CALLER_NOT_AUTHORIZED` for the CFO with USDC 5449 and with WHBAR, and for every other caller: the mirror's contract results for `0.0.4999355` show all deposits (`0xe8eda9df`) failing the same way since about 5 Dec. Evidence: https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344 (USDC), https://hashscan.io/testnet/transaction/0.0.11757056%401796548459.030454395 (WHBAR). Approve, wrap (WHBAR deposit) and reads work. Bonzo mainnet lend was paused after an oracle exploit on 11 Jul 2026 (their blog); the testnet pool looks gated the same way `[VERIFY: cause]`. Consequences:
- The policy has a `bonzo_simulation` check: an `eth_call` of the exact call from the CFO account runs first, and a revert vetoes DEPOSIT/WITHDRAW/REPAY/BORROW. Every decision's menu shows DEPOSIT_BONZO rejected with that reason (real data, not mocked).
- Reads still work and are shown: reserves (6), `getReserveData`, `getUserAccountData` (HF null = no debt).
- Borrow to repay (P7.7) is not provable on chain today. Re-test: `bonzo.deposit` once the simulation in `/api/data/cfo` (`bonzo.deposit_simulation.ok`) turns true; the code path (approve, deposit, borrow, repay) is in `defi/bonzo.ts` and `cfo/execute.ts`.

## Decisions (non-obvious)
- Swap through the router directly (`multicall[exactInput, refundETH]`, HBAR as payable), not the Kit SaucerSwap plugin: worked first try, so the 15-minute plugin check was skipped (INTEGRATION 8.1 says the same). Writes are `ContractExecuteTransaction`s signed by the cfo key; reads over hashio (viem). The raw key never leaves the SDK.
- Observed pool price: 1 HBAR = 1.38 USDC vs Chainlink $0.049, that is about **28x** (the kernel says 3.5x) `[OBSERVED 6 Dec]`. Chainlink is context only; slippage (min-out 0.5% under, rule limit 1%) is against the pool's own QuoterV2 quote.
- The shared `policy_gate` node cannot persist refused decisions (it jumps to `record`), so the CFO runs its own policy inside `act` with a fresh quote and simulation, then records. The shared gate stays on for payee/transfer rules; the sweep calls `assertAllowed` itself.
- Event-woken runs only pay for the LLM on a manual/drill trigger, a changed level (`kv cfo.last_level`), or the liquidation guard; the 10-min timer is read-only. Total CFO inference is capped at 0.06 USDC (`decide.ts`, summed from `payments_out`) on top of the daily call cap.
- Caps: defaults in `core/policy`; kv `cfo.caps` is merged **tighten-only** (`mergeCaps`: lower caps, higher HF floor win; loosening is ignored).
- Expected value is a labelled model `[ASSUMED]`: P(adverse move 24 h) by level 2/5/12/30%, drawdown 30%, fee $0.03. Measured fee of a swap was 0.345 HBAR (about $0.017 at Chainlink, $0.47 at the pool price); the score note says so.
- A failed LLM call (402, invalid JSON, budget) records an honest fail-safe HOLD (reason says why) and `naive_rule.differs` is false.
- CFO inference needed USDC 0.0.429274: internal top-up 0.1 USDC watch to cfo (ours): https://hashscan.io/testnet/transaction/0.0.11757052%401796549020.810744733 .
- Drill runs use `levelOverride` (no drill message on HCS from lane P8 yet), labelled `drill:override` in the input source and `drill: true`. A drill-labelled run still executes real swaps (tiny).
- Neon connect timeouts (`ETIMEDOUT` in PostgresSaver) hit several runs after `act`; the swap and row existed, the run was marked failed. `scripts/demo/cfo-reanchor.ts <id>` re-publishes a row whose HCS publish was cut off (used once).

## Decisions for README "How the CFO decides" (HCS anchors, topic 0.0.11757070)
1. Real level L2 (HCS seq 10): SWAP_HBAR_TO_USDC 25%, rejected alternatives and EV recorded, swap tx above. Anchor https://hashscan.io/testnet/topic/0.0.11757070/message/3 , record `/api/data/decisions?id=01M95AQBYFZ41JRXZ2E5C956ZQ`. **Scored after the fact: +1** (received 6.264327 USDC vs quoted 6.264327).
2. Real level, new balances (4.55 then 3.32 then 2.40 HBAR clips): https://hashscan.io/testnet/topic/0.0.11757070/message/4 and message/5 (swap txs in the records).
3. Drill L3: PROPOSE_VAULT_RELEASE, the CFO to guard proposal: https://hashscan.io/testnet/topic/0.0.11757070/message/6 (`drill: true`).
4. **LLM differed from the naive rule**: drill L1, naive rule HOLD, LLM chose PROPOSE_VAULT_RELEASE (record 01M95BB8XERPVWKVBJ0V3SD0M2, anchor https://hashscan.io/testnet/topic/0.0.11757070/message/12). Its reasons ("highest positive expected value") follow the EV menu; judge for yourself whether that is smart or just EV-greedy.
Also anchored: seq 2 (fail-safe HOLD after a 402, no USDC on the CFO), 7-9 (HOLD cases), 10 and 11.

## Files
`packages/hedera/src/defi/**`, `packages/core/src/policy/**`, `packages/agents/src/cfo/**`, `packages/agents/prompts/cfo.md`, `apps/web/app/api/data/{decisions,cfo}/route.ts`, tests `core/test/policy.test.ts` + `agents/test/cfo.test.ts`, scripts `scripts/demo/cfo-{snapshot,run,score,reanchor,proofs,peek,show,fixscore}.ts`, `scripts/setup/cfo-topup.ts`. Small edits outside the lane paths: `exports` entries in `packages/{hedera,core,agents}/package.json` (`./defi`, `./policy`, `./cfo`) and `export * as cfo` in `packages/agents/src/index.ts`.

## Rerun
`pnpm tsx scripts/demo/cfo-snapshot.ts` (free) · `pnpm tsx scripts/demo/cfo-run.ts --trigger manual:x [--drill 2] [--scenario "..."]` (paid Rhizo ~0.003 USDC, real txs) · `pnpm tsx scripts/demo/cfo-score.ts <id>` · tests: `pnpm --filter @bunker/core test`, `pnpm --filter @bunker/agents test`.

## Requests for the main session
1. **Railway redeploy needed** (`railway up`): the worker still runs the observer placeholder. Add one line to `apps/worker/src/main.ts` before `registerDefaultGraphs()`: `import { registerCfo } from "@bunker/agents/cfo"; registerCfo();`. Then redeploy; timer runs are read-only and free.
2. Run `pnpm proofs:sync` (rows SDA-Q1, X3, X4, H2 recorded).
3. Vercel deploy of web for the two data routes; `APP_URL` (anchors link to `/api/data/decisions?id=`).
4. Two leftover scratch files I could not delete (the shell refused `rm`): `packages/hedera/src/defi/probe.ts` and `scripts/setup/cfo-probe.ts`. Please delete them.

## Risks
CFO HBAR is about 9.7 (5 HBAR fee reserve in policy); swaps use up usable balance. USDC 0.0.5449 on the CFO is about 17.9. The SWEEP_TO_VAULT path (HTS transfer to the vault via `assertAllowed`) is implemented but **not exercised** (vault may need an association with 5449). Liquidation guard and Bonzo paths untested live.


## Lane E additions (6 Dec 2026, evening) `[OBSERVED]` unless marked

### SDA-H3 Smart DCA (done, proof row recorded)
`packages/agents/src/cfo/dca.ts` (`planDca` pure + `runDcaTranche`), `scripts/demo/cfo-dca.ts`, `scripts/demo/cfo-dca-proof.ts`, tests `agents/test/dca.test.ts`. Rule: L2 de-risk (HBAR to USDC), L0 accumulate (USDC to HBAR), L1 accumulate at half size, L3 nothing (exits only). Size = base x level factor x volatility factor; volatility = the larger of the pool price move and the pool/Chainlink spread drift since the previous tranche (QuoterV2 vs Chainlink); a dislocation above 25 percent pauses accumulation; caps come from `kv cfo.caps` (tighten-only; `dcaPerDay` lower wins, `dcaMinIntervalSec` higher wins). Execution reuses `executeAction` (policy re-check, fresh quote, min-out 0.5 percent under the quote, rule limit 1 percent). No paid LLM call. Each tranche is a `decisions` row plus a PQ-signed envelope on HCS (kind `cfo.dca`).
- Tranche 1 swap https://hashscan.io/testnet/transaction/0.0.11757056%401796557197.721466850 (HCS message 14); tranche 2 https://hashscan.io/testnet/transaction/0.0.11757056%401796557406.022062261 (message 15, size x1.04 after a 0.18 percent move); tranche 3 https://hashscan.io/testnet/transaction/0.0.11757056%401796557570.569008019 (message 16). All three scored +1 (received = quoted).
- Drill-labelled L0 accumulate tranche (USDC to HBAR, `drill: true`): swap https://hashscan.io/testnet/transaction/0.0.11757056%401796557641.375000483 , HCS message 17.
- Worker: `timer:dca` every 30 min (pacing decides; a skipped check costs nothing on chain). Defaults after the cost review: 12 h apart, 2 a day, base 0.5 HBAR (sell) or 3 USDC (buy), skip a tranche whose fee is over 5 percent of its value.
- Honest cost finding: a sell swap costs 0.34 HBAR; a buy costs 2.85 HBAR (HTS approve 1.26 + swap 1.58, gas used 727k and 911k). At the testnet pool price (28x Chainlink) a 0.25 HBAR tranche pays a fee bigger than itself; the fee guard exists because of that. Gas limits are not the lever (limit 300k vs 1.2M charged 0.341 vs 0.339 HBAR, so the original limits stay).

### P7.7 Bonzo: researched, still blocked; guard built on SaucerSwap V2 LP instead
- Research (Exa, 17:10 IST): docs.bonzo.finance still lists the same testnet LendingPool `0xf67DBe9b...EbC2`, AddressesProvider `0x8735...6D68` (on chain, `getLendingPool()` returns the same pool, not paused, 6 reserves; docs list 14, so the testnet is not the documented set). No new testnet deployment, whitelist or faucet gate is documented. Mainnet lend has been paused since the 11 Jul 2026 oracle exploit; their blog (18 Aug, 12 Nov) describes recovery stages that used testnet rehearsals of repay/redemption contracts with white-listed accounts. Likely cause of `CALLER_NOT_AUTHORIZED` on testnet deposit: the same gating `[VERIFY]` (Discord not readable from here). No Bonzo tx was faked.
- Fallback, labelled exactly: **a range guard on a real SaucerSwap V2 concentrated-liquidity position** (USDC 0.0.5449 / WHBAR 0.3 percent), `packages/hedera/src/defi/saucerlp.ts`, `packages/agents/src/cfo/lpguard.ts`, `scripts/demo/cfo-lp.ts`, tests `agents/test/lpguard.test.ts`. It is not a loan and has no health factor; the watched risk is the price leaving the range (the position turns into one asset and earns nothing). Trigger: pool tick outside the range, within 20 percent of the width of an edge (40 percent at L2), or L3. Action: decreaseLiquidity(all) + collect + burn to the CFO's own account (the model names no address).
- Live: open https://hashscan.io/testnet/transaction/0.0.11757056%401796558050.385747767 (position #567, ticks 42720 to 42900, HCS message 18). Exit https://hashscan.io/testnet/transaction/0.0.11757056%401796558310.047580556 (HCS message 20) fired on the **drill-labelled L3 trigger** (`drill: true`, level override). The first exit attempt reverted (burn needs an NFT allowance for the position manager), recorded as an honest HOLD decision (HCS message 19): https://hashscan.io/testnet/transaction/0.0.11757056%401796558251.295546977 .
- Not shown live: the price-based trigger. A 0.45 HBAR sell moved the deep V2 pool by 1 tick (https://hashscan.io/testnet/transaction/0.0.11757056%401796558214.578709928), a 90-tick edge would need tens of HBAR. The price trigger is unit-tested only.
- Costs of this experiment (HBAR, all on the CFO): LP NFT association 1.02, mint 1.31 + mint fee 1.02, two USDC approves 1.26 each, exit 0.47 plus the NFT allowance. The CFO ran low on HBAR, so two internal rebalances desk to cfo (6 HBAR each): https://hashscan.io/testnet/transaction/0.0.11757048%401796558019.687802478 and https://hashscan.io/testnet/transaction/0.0.11757048%401796558441.378408403 . The books label them `internal`; they are not owner top-ups.
- Worker: `timer:lp` every 5 min (free while no position is open).

### Books: internal transfers, operating block (MPA-H3 recorded)
- `classify.ts` already marked transfers whose every counterparty is ours (and not an owner source) as `internal`; `totals()` now returns `internal {transfers, usdc, hbar}` and `/api/data/books` returns `topups {after_seed, internal_transfers, definition}`. A top-up is an inbound transfer from the owner's labelled seed sources after the books opened. Result: `after_seed: 0`, `internal_transfers: 3` (0.1 USDC watch to cfo, 2 x 6 HBAR desk to cfo).
- `books/operating.ts` + `/api/data/books` `operating`: outside revenue minus recurring costs (inference, data, HCS anchors, other network fees). Fee lines are classified by mirror transaction name (kv `books.txnames`, filled by `syncBooks`, backfill `scripts/demo/books-backfill-names.ts`). Every exclusion is listed with category, label, USD and line count: `excluded.setup`, `excluded.key_rotation`, `excluded.drill` (schedules), `excluded.drill_inference`, `excluded.treasury` (CFO swaps, DCA, approves, LP). Unknown transaction types count as recurring (against profit). `totals` is unchanged. Also `unit_economics` and `margins` (per paid job: price, Rhizo summary cost, average measured HCS anchor fee, margin).
- Numbers at 18:00 IST (HBAR at the mirror rate 0.0489): before this lane, totals profit -$1.054, operating profit -$0.049 (outside revenue $0.080, recurring costs $0.129). After: totals profit -$1.600 (the DCA tranches, LP experiment and failed exit are real costs, shown in `excluded.treasury` $0.936), operating profit -$0.051 (recurring costs $0.131). Operating is still slightly negative because fixed overhead (feed classification, dev-time CFO decisions, anchors, $0.097 so far) is not yet covered by 8 outside jobs; each outside Check earns $0.00666 after its direct cost ($0.003 Rhizo summary + $0.00034 anchor), so margin per job is positive on all 13 paid jobs. Break-even at the current overhead is about 51 outside Checks a day (`unit_economics`).
- Cost cuts made: DCA pacing 12 h / 2 per day and the fee-over-5-percent skip; LP approve reused when the allowance covers it (saves 1.26 HBAR); worker timers stay read-only. Not done (risk on deadline day, unproven): larger classification batches in watch (5 to 8 items per call would cut about a third of feed inference).
- Check price stays $0.01.

### Requests for the main session
1. **`railway up`**: worker now runs `timer:dca` (30 min) and `timer:lp` (5 min) through the CFO graph. Vercel redeploy for the new `operating`, `topups`, `internal` fields on `/api/data/books`.
2. Optional: `kv cfo.caps` `{ "dcaPerDay": 1 }` tightens DCA further.
3. Scratch scripts I added (safe to keep or delete): `scripts/demo/{books-analyze,bonzo-probe}.ts`.
