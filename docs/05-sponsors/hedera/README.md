# Bunker on Hedera

Hedera sponsor page for ETHGlobal Agentic Markets, 3–10 Dec 2026. Tracks entered: **Most Profitable Agent** (MPA) and **Smartest DeFi Agent** (SDA).

- Status marks: ⬜ not done, ⏳ waiting for a proof link, ✅ done and linked, ❌ dropped.
- `⏳ PROOF:<ID>` is a slot. The build agent replaces it with a HashScan link or a repo path and flips the mark to ✅.
- `[VERIFY]` means check during the build. The design kernel is `docs/02-architecture/DESIGN-KERNEL.md`. It wins over any other doc.
- Companion files: [INTEGRATION.md](INTEGRATION.md) (code-level, end to end) and [FEEDBACK.md](FEEDBACK.md) (what we hit while building).

## 1. Why Hedera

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

## 2. What we use

| Primitive or tool | What for | Code path | Proof |
|---|---|---|---|
| Account create (ECDSA) | Own account for `desk`, `watch`, `cfo`, `guard`, `vault` | `packages/hedera/src/accounts/create.ts`, `scripts/setup/create-accounts.ts` | ⏳ PROOF:ACCOUNTS |
| Encrypted key store (`agent_keys`, AES-256-GCM) | Hot keys at rest, never in env except the master key | `packages/hedera/src/keys/manager.ts` | ⏳ PROOF:KEYSTORE |
| `AccountUpdateTransaction` | In-place key rotation, same account ID | `packages/hedera/src/keys/rotate.ts` | ⏳ PROOF:ROTATE |
| KeyList threshold 2 | `vault` account key (guard + phone) | `packages/hedera/src/accounts/vault.ts` | ⏳ PROOF:VAULT |
| Hollow account via EVM alias | `sealed-1`, `sealed-2` evacuation targets | `packages/hedera/src/accounts/sealed.ts` | ⏳ PROOF:SEALED |
| HCS topics (5) | `threat`, `reports`, `decisions`, `books`, `ceremony` | `packages/hedera/src/hcs/topics.ts`, `publish.ts` | ⏳ PROOF:HCS-TOPICS |
| `ScheduleCreateTransaction` (Transfer) | Pre-signed evacuation `EXIT-1`; large CFO moves | `packages/hedera/src/schedules/create.ts` | ⏳ PROOF:SCHEDULE-EXIT1 |
| `ScheduleSignTransaction` + external signature | Phone co-signs the schedule | `packages/hedera/src/schedules/sign.ts` | ⏳ PROOF:SCHEDULE-SIGN |
| Mirror node REST | Books, funding trails, key checks, schedule status | `packages/hedera/src/mirror/client.ts` | ⏳ PROOF:MIRROR |
| x402 seller (`@x402/next` or `x402ResourceServer`) | Sell Threat, Check, Notary | `packages/hedera/src/x402/seller.ts`, `apps/web/app/api/x402/*/route.ts` | ⏳ PROOF:X402-SELL |
| x402 buyer (`@x402/fetch`) | Buy Rhizo inference and one data feed | `packages/hedera/src/x402/buyer.ts` | ⏳ PROOF:X402-BUY |
| Blocky402 testnet facilitator | Verify and settle USDC payments | `packages/hedera/src/x402/seller.ts` (config) | ⏳ PROOF:BLOCKY402 |
| Bazaar `declareDiscoveryExtension` | Listing in the Blocky402 directory | `packages/hedera/src/x402/discovery.ts` | ⏳ PROOF:BAZAAR |
| SaucerSwap V2 `exactInput` | CFO swaps HBAR and USDC | `packages/hedera/src/defi/saucerswap.ts` | ⏳ PROOF:SWAP |
| Bonzo LendingPool (Aave v2 ABI) | CFO deposit, withdraw, small guarded borrow | `packages/hedera/src/defi/bonzo.ts` | ⏳ PROOF:BONZO |
| Chainlink HBAR/USD feed | Live price input | `packages/hedera/src/defi/chainlink.ts` | ⏳ PROOF:CHAINLINK |
| ERC-8004 IdentityRegistry | On-chain agent identity | `packages/hedera/src/identity/erc8004.ts` | ⏳ PROOF:ERC8004 |
| HCS-11 profile + HCS-14 UAID | Second identity path, in the account memo | `packages/hedera/src/identity/hcs11.ts` | ⏳ PROOF:HCS14 |
| `/.well-known/ucp` | Discovery by agent commerce clients | `apps/web/app/.well-known/ucp/route.ts` | ⏳ PROOF:UCP |
| Hedera Agent Kit v4 (`@hashgraph/hedera-agent-kit` 4.2.0) | CFO tool set with a spend policy and an HCS audit hook | `packages/agents/src/cfo/toolkit.ts` | ⏳ PROOF:AGENTKIT |
| `@hiero-ledger/sdk` 2.90.1 | Everything the Agent Kit does not cover | `packages/hedera/src/client.ts` | ⏳ PROOF:SDK |

## 3. Most Profitable Agent

Prize text (verbatim): "An agent that costs money to run is a tool. An agent that earns more than it costs is a business. Build an agent on Hedera that pays its own way. It should earn from real counterparties, pay for its own inference, data and compute, and keep running without you topping it up. The agent with the healthiest books wins."

| ID | Requirement (verbatim) | How Bunker meets it | Code path | Proof |
|---|---|---|---|---|
| MPA-Q1 | "An agent with its own Hedera account that both earns and spends. It must receive at least one payment for work done and pay for at least one of its own inputs." | `desk` is an ECDSA account. It earns USDC for Check, Threat and Notary over x402. It spends USDC on Rhizo inference over x402 and HBAR on HCS fees | `packages/hedera/src/x402/seller.ts`, `buyer.ts` | ⏳ PROOF:MPA-Q1 |
| MPA-Q2 | "A revenue and cost ledger covering the demo period, with transactions viewable on HashScan." | `/books` is built from the mirror node, not from our logs. Every line has its HashScan link, from the seed transfer to submission. x402 sales show under the facilitator's tx id (fee payer `0.0.7162784`), with our account credited in `token_transfers` | `packages/hedera/src/books/sync.ts`, `apps/web/app/books/page.tsx` | ⏳ PROOF:MPA-Q2 |
| MPA-Q3 | "Revenue must come from counterparties other than the builder. Payments from your own wallets do not count." | Sell to other teams' agents (bazaar listing, outreach post). Each payer's funding trail is traced on the mirror node. Our own wallets are labelled and excluded from profit (section 5) | `packages/hedera/src/books/classify.ts` | ⏳ PROOF:MPA-Q3 |
| MPA-Q4 | "Public GitHub repo with a README covering setup, architecture and the economic model." | Root README has `Setup`, `Architecture` and `Economic model`. This page holds the Hedera detail (section 5). Going public needs the owner's OK | `README.md`, this file | ⏳ PROOF:MPA-Q4 |
| MPA-Q5 | "Demo video of five minutes or less showing the agent earning and spending." | Video 0:45–1:15: an outside agent pays for a Check, Bunker pays Rhizo, the books update. The submission video is 3:30–3:50 | `SUBMISSION.md` | ⏳ PROOF:MPA-Q5 |
| MPA-X1 | "Running on mainnet with real revenue, however small" | Optional, the owner's call (real money). Same seller on `hedera:mainnet`. Blocky402 mainnet settle needs an `X-Api-Key`; how to get one is `[VERIFY]` | `packages/hedera/src/x402/seller.ts` (network switch) | ⏳ PROOF:MPA-X1 (or ❌ if not run) |
| MPA-X2 | "Earning from other teams' agents during the hackathon" | Same work as Q3. The books name each outside payer by ENS name or directory entry where known | `packages/hedera/src/books/classify.ts` | ⏳ PROOF:MPA-X2 |
| MPA-X3 | "Revenue and cost ledger published on HCS" | Every books line is also posted to topic `books`, signed with both PQ families | `packages/hedera/src/books/publish.ts` | ⏳ PROOF:MPA-X3 |
| MPA-X4 | "Discoverable by other agents through UCP or a directory" | Three paths: Blocky402 bazaar listing, `/.well-known/ucp`, ENS endpoints (ENSIP-26) | `packages/hedera/src/x402/discovery.ts`, `apps/web/app/.well-known/ucp/route.ts` | ⏳ PROOF:MPA-X4 |
| MPA-X5 | "On-chain agent identity using ERC-8004 or HCS-14" | Both. ERC-8004 `register(agentURI)` on `0x8004A818BFB912233c491871b3d84c89A494BD9e` (`0.0.7919997`). HCS-14 UAID inside an HCS-11 profile, pointed to by the account memo | `packages/hedera/src/identity/erc8004.ts`, `hcs11.ts` | ⏳ PROOF:MPA-X5 |
| MPA-H1 | "earn from real counterparties" | Same as Q3 | — | ⏳ PROOF:MPA-H1 |
| MPA-H2 | "pay for its own inference, data and compute" | Inference: Rhizo over x402. Data: one other team's paid feed over x402, picked live from the directory. Compute: HBAR network and HCS fees from its own account. Hosting is not paid on-chain; we say so | `packages/hedera/src/x402/buyer.ts`, `books/classify.ts` (cost categories) | ⏳ PROOF:MPA-H2 |
| MPA-H3 | "keep running without you topping it up" | One labelled seed: HBAR from the owner's operator `0.0.11332739` and 5 USDC from `0.0.11333306`. No top-ups after it. The books show "top-ups after seed: 0" | `packages/hedera/src/books/sync.ts` | ⏳ PROOF:MPA-H3 |
| MPA-H4 | Idea: "Service agent. Sells inference, research or data behind x402 and pays its own model costs from the earnings." | Threat sells research, Check sells data, earnings pay for the models | `apps/web/app/api/x402/*/route.ts` | ⏳ PROOF:MPA-H4 |
| MPA-H5 | Idea: "Subcontracting agent. Takes on a job, hires other agents for parts of it, and keeps the margin." | A Check buys parts from other agents (inference, plus a payee check or price feed when useful) and keeps the margin. Margin per job is in the books | `apps/web/app/api/x402/check/route.ts`, `packages/hedera/src/x402/buyer.ts` | ⏳ PROOF:MPA-H5 |
| MPA-H6 | Idea: "Adaptive agent. Raises prices, cuts spending or shuts down gracefully as its balance changes." | Price rises with demand and inference cost. At low runway it switches to a cheaper model. At zero runway it sets ENS `status=winding-down` and delists (section 5) | `packages/agents/src/desk/pricing.ts` | ⏳ PROOF:MPA-H6 |
| — | Idea: "Market agent. Makes markets in HTS tokens and funds itself from the spread." | Not used. Testnet pools are thin | — | — |

## 4. Smartest DeFi Agent

Prize text (verbatim): "Most DeFi apps follow rules. We want ones that make decisions. Build an AI agent that thinks for itself on Hedera. It might trade a prediction market on breaking news, move limit orders as the market shifts, or step in before a leveraged position gets liquidated. Build your own protocol, plug into an existing one, or start from one of the templates below. We're judging how smart and useful your agent is, not how much it makes."

| ID | Requirement (verbatim) | How Bunker meets it | Code path | Proof |
|---|---|---|---|---|
| SDA-Q1 | "An AI agent that decides on and executes at least one DeFi action on Hedera testnet or mainnet, such as a trade, order, deposit, repayment or vote." | `cfo` asks an LLM (Rhizo, paid over x402) to fill a fixed decision schema. Rules can veto. Then it executes on testnet: a SaucerSwap V2 swap (router `0.0.1414040`) and a Bonzo deposit or withdraw (LendingPool `0.0.4999355`) | `packages/agents/src/cfo/decide.ts`, `packages/hedera/src/defi/*` | ⏳ PROOF:SDA-Q1 |
| SDA-Q2 | "Public GitHub repo with a README covering setup, architecture and how the agent makes its decisions." | Section 6 below: inputs, options, schema, veto rules, thresholds, three real decisions | this file | ⏳ PROOF:SDA-Q2 |
| SDA-Q3 | "Demo video of five minutes or less showing the agent making a decision and acting on it." | Video 1:15–1:45: the threat level rises, the CFO states its reasons, the swap and withdraw execute | `SUBMISSION.md` | ⏳ PROOF:SDA-Q3 |
| SDA-X1 | "Reacts to live data such as oracle prices, news or onchain events" | Chainlink HBAR/USD, Q-Day news (NIST, NSA, CISA, IACR ePrint, arXiv), Polymarket odds, mirror-node events. Each decision record lists inputs with timestamps | `packages/hedera/src/defi/chainlink.ts`, `packages/agents/src/cfo/inputs.ts` | ⏳ PROOF:SDA-X1 |
| SDA-X2 | "Guardrails like spending limits or human approval for large moves" | Per-payment cap (x402 `setSpendControls`), daily cap, token and pool allow-list, slippage cap. Moves above the threshold become a Schedule on the 2-of-2 style KeyList that the phone co-signs | `packages/agents/src/cfo/veto.ts`, `packages/hedera/src/schedules/create.ts` | ⏳ PROOF:SDA-X2 |
| SDA-X3 | "Useful decision audit trail on HCS" | Topic `decisions`: input values and source hashes, options weighed, choice, reasons, guardrail results, resulting tx ids. Signed with both PQ families | `packages/hedera/src/hcs/publish.ts`, `apps/web/app/decisions/page.tsx` | ⏳ PROOF:SDA-X3 |
| SDA-X4 | "Multiple agents coordinating or competing" | `watch`, `cfo` and `guard` each have their own Hedera account and ENS subname and coordinate over HCS. Bunker also buys from other teams' agents | `packages/agents/src/*` | ⏳ PROOF:SDA-X4 |
| SDA-X5 | "Pays for its own data via x402" | Pays Rhizo and one data seller from its own account | `packages/hedera/src/x402/buyer.ts` | ⏳ PROOF:SDA-X5 |
| SDA-X6 | "On-chain agent identity using ERC-8004 or HCS-14" | Same as MPA-X5 | `packages/hedera/src/identity/*` | ⏳ PROOF:SDA-X6 |
| SDA-H1 | Idea: "Treasury agent. Proposes moves for a multisig to approve, then executes them once signed." | Big moves become a Schedule. The phone co-signs. It executes | `packages/hedera/src/schedules/*` | ⏳ PROOF:SDA-H1 |
| SDA-H2 | Idea: "News trader. Reads the headlines and trades YES and NO positions on a prediction market." | Stretch only. Predera is live on testnet but every market there is settled, so the agent would have to `createMarket` itself | — | ⏳ PROOF:SDA-H2 (stretch) |
| SDA-H3 | Idea: "Smart DCA. A recurring buy that sizes each purchase based on price and volatility." | Partly. Runway top-ups (USDC bought with HBAR) are sized by price and volatility | `packages/agents/src/cfo/runway.ts` | ⏳ PROOF:SDA-H3 (optional) |
| — | Idea: "Order manager. Places, moves and cancels limit orders on SaucerSwap as conditions change." | Not used. The SaucerSwap V3 order-book testnet API returned 503 on 5 Dec | — | — |
| — | Idea: "Liquidation guardian. Watches leveraged positions and tops up collateral before liquidation hits." | Not used as a product feature. The CFO does watch the health factor of its one small borrow and repays on a drop, but we do not claim the idea | — | — |

## 5. Economic model

### Price list (from the kernel)

| Route | Price | Returns |
|---|---|---|
| `GET /api/x402/threat` | $0.001 | Current level, inputs, signatures, HCS sequence number |
| `GET /api/x402/check?target=` | $0.01 | Quantum-exposure report and grade A–F, signed ML-DSA-65 then SLH-DSA-128s, anchored on HCS `reports` |
| `POST /api/x402/notary` | $0.002 | Two-family countersignature and an HCS anchor for a 32- or 48-byte hash |

Free: `GET /api/free/check?target=` (grade only, unsigned, rate-limited) and the MCP teaser at `/api/mcp`.

### Unit cost per call

| Cost | Amount | Source |
|---|---|---|
| Rhizo inference, per request | $0.003 flat, OpenAI-compatible at `/v1/chat/completions`; accepts `hedera:testnet` USDC `0.0.429274` (payTo `0.0.11716689`) `[OBSERVED 6 Dec]` | live check 6 Dec |
| HCS `TopicMessageSubmit` | $0.0008 per message `[OBSERVED 6 Dec]` | live check 6 Dec |
| x402 settle network fee | $0 to us. The facilitator (fee payer `0.0.7162784`) pays it | research §2 |
| `TransferTransaction` | $0.0001 | research §5 |
| `ScheduleCreate` / `ScheduleSign` | $0.01 / $0.001 `[OBSERVED 6 Dec]` | live check 6 Dec |
| Hosting | not paid on-chain. We state this | kernel and matrix MPA-H2 |

### Margin per Check

Planning model, to be replaced by measured numbers from the build. `[ASSUMED]`: one Rhizo call and one HCS `reports` anchor per Check. The two PQ signatures are computed locally and cost no money.

| Line | USD |
|---|---|
| Price | 0.0100 |
| Rhizo inference | −0.0030 |
| HCS anchor | −0.0008 |
| **Margin** | **0.0062 (62%)** |

Measured signing time is ML-DSA-65 6.35 ms and SLH-DSA-SHA2-128s 1,291 ms on the build laptop. SLH-DSA is therefore async and arrives shortly after the first response (kernel).

### Burn per day (planning estimate, `[ASSUMED]`)

| Loop | Rate | Cost per day |
|---|---|---|
| `watch`: one batched Rhizo call per batch of new items (event-woken; at most 144 a day, the planning ceiling) | 144 × $0.003 | 0.432 |
| `watch`: one HCS `threat` post per change or cycle | 144 × $0.0008 | 0.115 |
| `cfo`: 24 decisions (one Rhizo call + one HCS post each) | 24 × $0.0038 | 0.091 |
| **Total** | | **≈ 0.64** |

Break-even at this burn is 0.64 / 0.0062 ≈ 103 paid Checks per day. That is high for testnet. The adaptive rule below exists to close that gap: post to HCS on change only, classify only new items, cache, keep the free tier deterministic and switch to a cheaper model. A hard per-agent daily inference cap stops event-woken agents from overspending. A break-even chart ("N paid Checks per day") sits next to the real P&L. Extra revenue: the Watchlist ($0.05 per account per 24 h), offered to F-graded teams found by the exposure leaderboard.

### Runway

```
runway_days = (usdc_balance + hbar_balance * hbar_usd - reserve_floor) / burn_per_day_7d_avg
```

- `hbar_usd` comes from the Chainlink feed.
- `reserve_floor` is the minimum we keep to pay one more day of HCS fees and the final ENS write.
- `burn_per_day_7d_avg` uses the mirror-node cost lines, not the plan table above.

### Adaptive rule (MPA-H6)

| Condition | Action |
|---|---|
| Demand up (paid calls per hour above the trailing median) | Raise the Check price one step. Steps and ceiling are set in `packages/agents/src/desk/pricing.ts` |
| Inference cost up (Rhizo price or model change) | Raise prices so that margin per Check stays at or above the 62% target |
| Runway under 3 days | Switch `watch` and `cfo` to the cheaper model. Post to HCS on change only |
| Runway under 1 day | Pause the free MCP teasers and the CFO's non-urgent decisions |
| Runway at zero | Set ENS `status=winding-down` (and `pq.status` unchanged), delist from the bazaar, post a final line to `books`, stop |

Thresholds are `[ASSUMED]` defaults and live in `packages/core/src/config.ts`. Every change posts a line to `books` with the reason.

### Outside revenue versus ours

The judges check where the money comes from. Jake Hall said they will look at whether payments come "from the same account or accounts which are related" (Hedera workshop, 3 Dec; research §8).

1. For each inbound x402 credit to `desk`, read the payer account from `token_transfers`.
2. Walk the payer's funding trail on the mirror node: its creator, and the accounts that sent it HBAR or USDC before its first payment to us.
3. Label the payer `ours` if any account in that trail is one of ours: the owner's operator `0.0.11332739`, `0.0.11333306`, `desk`, `watch`, `cfo`, `guard`, `vault`, `sealed-1`, `sealed-2`, or a test account we created.
4. Label it `outside` otherwise, and name it by ENS name or directory entry where known.
5. Profit is computed from `outside` revenue only. `ours` rows stay visible with the label. The seed is a separate row, not revenue.

Full rules and a flow chart: INTEGRATION.md, "Mirror node and books".

## 6. How the CFO decides

### Inputs

| Input | Source | Used for |
|---|---|---|
| HBAR/USD | Chainlink feed `0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a` through hashio JSON-RPC. `updatedAt` older than the stale limit disqualifies the input | Value of the HBAR reserve, swap sizing |
| Swap quotes | SaucerSwap V2 QuoterV2 `0.0.1390002` | Expected output and price impact |
| Bonzo reserve data | LendingPool `0.0.4999355` (`getReserveData`, `getUserAccountData`) | Supply rate, health factor of the small borrow `[VERIFY which reserves exist on testnet]` |
| Own burn and runway | Mirror-node books | Runway target |
| Threat level (0–3) | HCS `threat`, signed by `watch` | De-risk or not |
| Polymarket Q-Day odds | Polymarket public API `[VERIFY endpoint]` | Context for the threat level |

### Options

| Option | Meaning |
|---|---|
| `HOLD` | Do nothing |
| `SWAP_HBAR_TO_USDC` | Raise USDC runway (inference is paid in USDC) |
| `SWAP_USDC_TO_HBAR` | Rebuild HBAR for fees |
| `BONZO_DEPOSIT` | Put idle balance to work at L0 |
| `BONZO_WITHDRAW` | De-risk at L2 |
| `BONZO_REPAY` | Cut the borrow when health factor falls |

The CFO cannot pick a destination other than the Bunker accounts and the allow-listed pools. That is the kernel rule: agents tighten, they never choose new exits.

### Decision schema (the LLM fills this; zod validates it)

```json
{
  "v": 1,
  "ts": "2026-12-06T10:15:00Z",
  "drill": false,
  "threat_level": 0,
  "option": "BONZO_WITHDRAW",
  "asset_in": "0.0.0",
  "asset_out": "0.0.5449",
  "amount_in": "5000000000",
  "min_out": "230000000",
  "confidence": 0.74,
  "reasons": ["threat level rose to 2", "runway 2.4 days", "Bonzo supply rate below swap cost"],
  "rejected": [{"option": "HOLD", "expected_value_usd": "-0.02"}],
  "expected_value_usd": "0.05",
  "inputs": [{"name": "hbar_usd", "value": "0.047", "source": "chainlink", "updatedAt": "..."}]
}
```

Amounts are strings in the asset's smallest unit. No floats for money.

### Deterministic veto rules and caps

The LLM proposes. Code decides. A veto is posted to HCS with its reason like any other decision.

| Rule | Effect |
|---|---|
| Asset allow-list: HBAR `0.0.0`, USDC `0.0.429274` (revenue), USDC `0.0.5449` (DeFi), WHBAR `0.0.15058` | Veto if the schema names anything else |
| Contract allow-list: router `0.0.1414040`, QuoterV2 `0.0.1390002`, LendingPool `0.0.4999355` | Veto otherwise |
| Slippage cap (default 1%, `[ASSUMED]`) | Veto if `min_out` is below the pool's own QuoterV2 quote × (1 − cap). Chainlink deviation is shown and logged, not a veto (the testnet pool is about 3.5× off Chainlink) |
| Per-decision cap and daily cap (USD, `[ASSUMED]` defaults in config) | Veto above the cap |
| Chainlink stale (`updatedAt` too old; context input only) | Veto swaps. Withdraw and repay still allowed |
| Health factor below the floor | Force `BONZO_REPAY` or `BONZO_WITHDRAW`, no LLM needed |
| Threat L2 or higher | Veto `BONZO_DEPOSIT` and `SWAP_USDC_TO_HBAR` |
| Drill input present | Allowed, but every record carries `drill: true` |
| Runway under floor | Veto anything that spends USDC on non-essential cost |

### Schedule threshold

A decision whose USD value is at or below `CFO_AUTO_LIMIT_USD` executes straight away from the `cfo` account. Above it, the executor builds the transaction and wraps it in a `ScheduleCreate` that needs the vault KeyList. It waits for the phone ceremony. The default limit is `[ASSUMED]` and is set in `packages/core/src/config.ts`.

### Three real decisions

To be filled in from the live run. Each links the HCS `decisions` message, the HashScan transaction and the inputs.

| # | Time (IST) | Option | Why (one line) | HCS message | HashScan tx | Proof |
|---|---|---|---|---|---|---|
| 1 | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⏳ PROOF:DECISION-1 |
| 2 | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⏳ PROOF:DECISION-2 |
| 3 | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⏳ PROOF:DECISION-3 |

## 7. A judge's 60-second check

| Step | Open | What to see |
|---|---|---|
| 1 | HashScan account page for `desk`: ⏳ PROOF:HASHSCAN-DESK | Incoming USDC from x402 settles, outgoing to Rhizo |
| 2 | HashScan topics `threat`, `reports`, `decisions`, `books`, `ceremony`: ⏳ PROOF:HASHSCAN-TOPICS | Signed JSON messages with sequence numbers |
| 3 | HashScan schedules page for `EXIT-1`: ⏳ PROOF:HASHSCAN-SCHEDULES | A pending evacuation schedule waiting for the phone's signature |
| 4 | `/books` on the live site: ⏳ PROOF:BOOKS-URL | Outside versus ours revenue, cost lines, runway |

Buy a Check with any funded testnet account. The account must be associated with USDC `0.0.429274` and hold at least $0.01 of it (Circle faucet, "Hedera Testnet"). The command signs the x402 challenge with `@x402/hedera` and prints the report and the settle transaction id.

```bash
# Run from the repo root. Reads the key from the environment; the key is not printed.
HEDERA_ACCOUNT_ID=0.0.<your-account> HEDERA_PRIVATE_KEY_ECDSA=<your-key> \
  pnpm tsx scripts/demo/buy-check.ts --target 0.0.429274 --url https://<live-site>/api/x402/check
```

`scripts/demo/buy-check.ts` is a thin wrapper over `wrapFetchWithPayment` (see INTEGRATION.md, "x402 buyer"). If you prefer no code, `hcli x402 sign` can sign the `PAYMENT-REQUIRED` challenge from a shell (research §2).

## 8. What existed before, and what is new

Bunker is a new repo started on 6 Dec 2026. The owner's earlier Hedera hackathon work is not copied. The only carry-over is knowledge (x402 on Hedera with USDC `0.0.429274`).

## 9. Honest limits

- Hedera keys are classical today. Our PQ signatures are evidence and approvals.
- The key-compromise drill is a labelled simulation. The attacker bot is handed an old key.
- The agents cannot pick destinations, and the vault needs the phone co-signature. Enforcement on Hedera is classical ECDSA until PQ keys ship; the sealed hollow accounts are the one quantum-safe-at-rest part.
- The threat level is a judgement, not a proof.
- Testnet only unless MPA-X1 is run.
