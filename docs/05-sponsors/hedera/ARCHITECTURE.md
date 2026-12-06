# Hedera: architecture

How Bunker uses Hedera end to end. Canonical names and IDs: `docs/02-architecture/DESIGN-KERNEL.md` (Hedera and paid-routes sections); addresses: `docs/06-proofs/ADDRESSES.md`; decisions: `docs/04-build/DECISIONS.md`. Updated 6 Dec 2026, about 15:30 IST.

```mermaid
flowchart LR
  subgraph Buyers
    OUT[Outside agent e.g. Mystery Shopper auditor]
    COLD[Cold agent from an ENS name]
  end
  subgraph Bunker app on Vercel
    X402[x402 routes: check 0.01, threat 0.001, notary 0.002, watch 0.05]
    MCP[/api/mcp, llms.txt, UCP, A2A card/]
    BOOKS[/api/data/books/]
  end
  FAC[Blocky402 facilitator<br/>fee payer 0.0.7162784]
  subgraph Worker on Railway
    WATCH[watch graph]
    DESK[desk graph]
    GUARD[guard graph, no LLM]
    CFO[cfo graph]
  end
  subgraph Hedera testnet
    A_DESK[desk 0.0.11757048]
    A_WATCH[watch 0.0.11757052]
    A_CFO[cfo 0.0.11757056]
    A_GUARD[guard 0.0.11757057]
    VAULT[vault 0.0.11758134<br/>KeyList 2 of guard + phone]
    SEAL[sealed-1 0.0.11758135, sealed-2 0.0.11758139<br/>hollow accounts, key null]
    HCS[HCS topics: threat, reports, decisions, books, ceremony]
    SCHED[Schedules: EXIT-1]
    ERC[ERC-8004 registry 0.0.7919997]
  end
  PHONE[Bunker Key phone, offline]
  RHIZO[Rhizo inference via x402]
  MIR[Mirror node]
  OUT --> X402
  COLD --> X402
  X402 <--> FAC
  FAC -->|USDC settles to| A_DESK
  A_DESK -->|x402 pays| RHIZO
  A_DESK -->|x402 pays outside report| OUT
  WATCH --> HCS
  DESK --> HCS
  GUARD --> HCS
  PHONE -->|signs ScheduleCreate: ECDSA + ML-DSA + SLH-DSA| SCHED
  GUARD -->|ScheduleSign fires| SCHED
  SCHED -->|executes| VAULT
  VAULT -->|1 HBAR exit| SEAL
  MIR --> BOOKS
  A_DESK --- ERC
```

## Accounts, topics, contracts
| Thing | ID | Role |
|---|---|---|
| `desk` | `0.0.11757048` | ECDSA. Earns x402 USDC (`payTo`), pays Rhizo and outside agents, posts reports. Rotated in place twice in the drill. Pays every exit `ScheduleCreate` (D35). Memo `bunker:desk`, HCS-11 profile topic `0.0.11758424` |
| `watch` | `0.0.11757052` | Reads feeds, classifies, scores, posts the threat level |
| `cfo` | `0.0.11757056` | Treasury and DeFi decisions: LLM proposes, code decides; swaps through SaucerSwap V2; PQ-signed decision envelopes on `decisions` |
| `guard` | `0.0.11757057` | LLM-free. Admin of the five topics, second key of the vault, fires committed exits. Never rotated (it sits in the vault KeyList) |
| `vault` | `0.0.11758134` | KeyList, threshold 2 of {guard, Bunker Key phone ECDSA}; 100 HBAR and 2 USDC at creation |
| `sealed-1`, `sealed-2` | `0.0.11758135`, `0.0.11758139` | Hollow accounts at phone-derived EVM aliases, key null, never signed; the evacuation targets |
| Topics | `threat` `0.0.11757064`, `reports` `0.0.11757068`, `decisions` `0.0.11757070`, `books` `0.0.11757073`, `ceremony` `0.0.11757074` | Submit key = the posting agent; admin key = guard |
| Facilitator | Blocky402 testnet `https://api.testnet.blocky402.com`, fee payer `0.0.7162784` | Verify and settle USDC payments; buyers need no HBAR |
| Revenue USDC | `0.0.429274` | x402 asset |
| DeFi USDC | `0.0.5449` (`0x…1549`) | SaucerSwap and Bonzo (D28) |
| ERC-8004 registry | `0.0.7919997` / `0x8004A818BFB912233c491871b3d84c89A494BD9e` | agentIds 501 to 504 |
| DeFi contracts | SwapRouter `0.0.1414040`, QuoterV2 `0.0.1390002`, WHBAR `0.0.15058`, Bonzo LendingPool `0.0.4999355`, Chainlink HBAR/USD `0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a` | CFO. SaucerSwap swap proven; Bonzo deposit blocked upstream (below) |
| SDK | `@hiero-ledger/sdk` 2.90.1 pinned; Agent Kit `@hashgraph/hedera-agent-kit` 4.2.0 | |

## Data flows
1. **Sell.** A buyer calls an x402 route. `paidRoute()` (`apps/web/lib/server/x402.ts`, `withX402` from `@x402/next`) answers 402, validates, does the work, and settles through Blocky402 only if the work succeeds, then records in `after()` (D39). Revenue lands on `desk`. The facilitator is the transaction payer of record, so the sale shows in `token_transfers`, not under "transactions sent by" desk.
2. **Buy.** The buyer is two-step: read the 402, judge it with our policy (asset, network, per-payment, 24 h and per-payee caps, human allow-list in kv `policy.payees`), then sign (D40). It pays Rhizo ($0.003 per call) and other teams' agents (Scoutbook feed 0.003 USDC; the Mystery Shopper auditor report 0.002 USDC).
3. **Books.** `/api/data/books` is built from the mirror node, not from our logs. Each payer's funding trail is walked; anyone in `OURS` is labelled ours; only lines after `booksOpenAt` count (D41).
4. **Anchor.** HCS carries hashes and URLs, not full signatures (D24): an SLH-DSA-128s signature alone is 7,856 bytes against 1,024 per message.
5. **Exit ceremony.** The laptop builds an unsigned frozen `ScheduleCreate` (transfer vault to sealed-1 EVM alias, memo `EXIT-1`; validDuration 180 s; 60-day schedule expiry, `waitForExpiry` false). The phone decodes it, shows it in plain words, checks the destination against its own exit list, and signs the body bytes with ECDSA, ML-DSA-65 and SLH-DSA-128s. The server verifies all three, desk pays the `ScheduleCreate` (D35), guard anchors on `ceremony`. The schedule stays pending until guard's `ScheduleSign`.
6. **Key rotation (L1).** `AccountUpdate` signed by old and new key, same account ID; the topics the agent posts to get their submit key moved by the guard (topic admin). `guard` is never rotated.

```mermaid
sequenceDiagram
  participant L as Laptop /ceremony
  participant P as Phone (offline)
  participant S as Server
  participant H as Hedera
  L->>P: one QR: frozen ScheduleCreate (539 B)
  P->>P: decode, check exit list, hold 0.8 s
  P->>L: animated QR 11,279 B (ECDSA + ML-DSA + SLH-DSA)
  L->>S: submit, verify 3 families
  S->>H: ScheduleCreate paid by desk (pending)
  S->>H: HCS ceremony anchor by guard
  Note over H: threat level 3 or owner clicks fire
  S->>H: ScheduleSign by guard, schedule executes
```

## Why these choices
| Choice | Why | Link |
|---|---|---|
| Pre-committed exits; agents never pick a destination | A stolen key or injected agent must not choose a new destination | D16 |
| Phone signs `ScheduleCreate` bodies, never a bare `ScheduleSign` | A `ScheduleSign` body has only an ID, so an offline phone cannot see what it does | D17 |
| Sealed hollow accounts as exit targets | Never-used alias exposes only a hash of the public key | D18 |
| `ScheduleCreate` is paid by `desk`, never by a vault KeyList member | The payer's signature counts toward the schedule: guard-paid plus phone-signed executed at creation (schedule `0.0.11757101`); desk-paid stayed pending until guard signed (`0.0.11757098`) | D35 |
| One shared ECDSA signer (`signHederaEcdsa`, keccak256, low-S) | A v1 copy of `@noble/curves` returned a Signature object the SDK attached silently and the network ignored | D36 |
| No `export const runtime` in route handlers | Next 16.5 with `cacheComponents` rejects it | D37 |
| `serverExternalPackages: ["@hiero-ledger/sdk"]` in the web build | `Transaction.fromBytes` on a ScheduleCreate failed in `next build` plus `next start` (mis-bundled proto namespace) | BUILD-LOG 13:30 |
| Two USDCs | Bonzo and SaucerSwap use `0.0.5449`; no WHBAR to `429274` pool exists | D28 |
| Slippage against the pool's own QuoterV2 quote, Chainlink is context only | The testnet pool is about 3.5 times off Chainlink | D29 |
| Check charges per money power held by one classical key | A key that can mint and freeze and administer is worse than one that can only mint | D38 |
| Rotate `desk`, never `guard` | Guard sits in the vault KeyList and administers the topics | drill lane |
| Agents run always-on on Railway as LangGraph graphs with Agent Kit v4 policies; guard stays LLM-free | Owner: the agent part must be the strongest | D27 |

## Agent runtime
Worker: https://bunker-worker-production.up.railway.app/healthz (one mirror cursor polled every 3 s with backoff, timers, heartbeat every 30 s). Graph: `observe`, `reason`, `policy_gate`, `act`, `record` on a Postgres checkpointer; one checkpoint thread per run. Agent Kit v4 `AbstractPolicy` blocks a forbidden transfer before any `Transaction.execute` (proved: `destination_not_committed`). Interrupt and resume: the guard graph pauses on a vault release request and resumes on a verified phone signature.

## Threat levels and the drill
Levels 0 to 3 at score 0.25, 0.50, 0.75 with a 0.08 fall band (D43). The drill (labelled `drill: true`) ran the whole L3 list in 34 s: rotate desk, tighten caps, fire the exit, lock both Bloxchain vaults, set ENS `evacuating`, place one alert call. Attacker bot, 5 of 5 rejected: retired desk key gives `INVALID_SIGNATURE`; a `ScheduleCreate` from the vault to the attacker stays pending ([schedule 0.0.11760009](https://hashscan.io/testnet/schedule/0.0.11760009)).

## Economic model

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

Planning model. Measured so far: break-even is about 34 paid Checks per day today (`/api/data/agents` field `economics.break_even`), not the planning figure of 103 further below; Notary was repriced once from $0.0020 to $0.0025 because measured cost gave 60% margin against the 62% target. `[ASSUMED]`: one Rhizo call and one HCS `reports` anchor per Check. The two PQ signatures are computed locally and cost no money.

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

## How the CFO decides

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


### Three real decisions (HCS topic `decisions` 0.0.11757070)
Source: `docs/04-build/lanes/cfo.md`. The pool prices HBAR about 28 times off Chainlink in the latest observation (the kernel said 3.5 times); Chainlink stays context only and slippage is checked against the pool's own quote.

| # | What | Why (one line) | HCS | Chain |
|---|---|---|---|---|
| 1 | Real level L2 (watch's HCS threat seq 10): `SWAP_HBAR_TO_USDC` 25% | De-risk HBAR to USDC at L2; rejected alternatives and expected value recorded; scored +1 (received 6.264327 USDC against the 6.264327 quoted) | [seq 3](https://hashscan.io/testnet/topic/0.0.11757070/message/3) | [swap](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913) |
| 2 | Real level, smaller balances (4.55, then 3.32, then 2.40 HBAR clips) | Policy clips the amount to the usable balance | [seq 4](https://hashscan.io/testnet/topic/0.0.11757070/message/4), [seq 5](https://hashscan.io/testnet/topic/0.0.11757070/message/5) | swap txs in the records |
| 3 | Drill L3 (`drill: true`): `PROPOSE_VAULT_RELEASE`, a CFO-to-guard proposal | Only the human ceremony can act on it | [seq 6](https://hashscan.io/testnet/topic/0.0.11757070/message/6) | none |
| 4 | Drill L1: the naive rule says HOLD, the LLM chose `PROPOSE_VAULT_RELEASE` | Its reasons follow the expected-value menu; judge for yourself whether that is smart or only EV-greedy | [seq 12](https://hashscan.io/testnet/topic/0.0.11757070/message/12) | none |

### Bonzo: blocked upstream (labelled)
`LendingPool.deposit` on `0.0.4999355` reverts `CALLER_NOT_AUTHORIZED` for the CFO with USDC 5449 and with WHBAR, and for every other caller (the mirror's contract results show all deposits failing the same way since about 5 Dec). Evidence: [USDC](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344), [WHBAR](https://hashscan.io/testnet/transaction/0.0.11757056%401796548459.030454395). The policy runs an `eth_call` of the exact call first (`bonzo_simulation`) and vetoes on a revert, so every decision shows DEPOSIT_BONZO rejected with that reason. The borrow-then-repay guard (`liquidationTrigger`, health factor under 1.6) is logic plus tests; no live borrow exists. Cause is `[VERIFY]`.
