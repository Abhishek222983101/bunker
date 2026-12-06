# Hedera feedback from building Bunker

Written for the Hedera team and the ETHGlobal "explain how you used the tools and give feedback" rule.

- Every item says what happened, the evidence, the impact on a builder, a concrete suggestion and a severity.
- Evidence comes from our research notes dated 5–6 Dec 2026 (`research/sponsors/hedera.md`, `research/ideation/10-CANDIDATES.md`) unless marked.
- Anything we have not yet seen ourselves in the build is marked `[TO CONFIRM IN BUILD]`.
- Severity: high = blocks or misleads a builder, medium = costs hours, low = papercut.

## What worked well

| Item | Evidence |
|---|---|
| Blocky402 testnet is open: no API key, `GET /supported` answers with the fee payer, rate limit stated (100 req/min/IP) | Live probe, research §2 |
| The facilitator pays network fees, so a buyer needs only USDC | Research §2 |
| `@x402/hedera` 2.33.0 has a clear split: client, server, facilitator. `setSpendControls` gives a built-in per-payment cap | Research §2 |
| Rhizo sells inference over x402 at a flat $0.003, so "pay for its own inference" works with real counterparties | `https://api.rhizo.reza.dev/llms.txt`, research §7 |
| The Blocky402 bazaar is a real directory and has 60 testnet resources | Research §0 |
| Mirror node REST covers everything the books need: transactions, token transfers, topic messages, token keys | Research §6 |
| HashScan accepts the SDK transaction id form `0.0.X@secs.nanos` directly | Research §6 |
| The ERC-8004 registries are deployed at canonical addresses on Hedera testnet and visible on the mirror node | Research §3 |
| Hedera Skills and the `.md` suffix on docs pages are useful for agent-assisted builds | Research §4 |
| The faucet API and the Circle USDC faucet for Hedera testnet exist | Research §6 |

## x402 and Blocky402

| # | What happened | Evidence | Impact | Suggestion | Severity |
|---|---|---|---|---|---|
| X1 | The directory lists mostly unusable entries. We probed all 58 testnet entries with a plain request: 18 answered with a 402 paywall, 18 were on `localhost`/`127.0.0.1`, 14 were 404 or dead, 8 returned 400/405 | `research/ideation/10-CANDIDATES.md` §0.1 and `research/sources/live/directory-liveness-probe.txt` | A buyer agent that picks from the directory pays for or calls the wrong service. The directory is the recommended discovery path, so this hurts every team | Reject `localhost`/private-IP URLs at listing time. Run a liveness check and hide entries that fail it for N hours. Show `lastSeen` in `/discovery/resources` | high |
| X2 | The bazaar listing appears only after a settled payment (research); we could not tell whether verify alone is enough | Research §2 | A seller cannot test discovery without spending USDC | Document when listing happens. Offer a dry-run "validate my extension" endpoint | medium `[TO CONFIRM IN BUILD]` |
| X3 | The facilitator's fee payer is the transaction payer of record, so x402 revenue does not show under "transactions sent by" our account | Research §6, §11 | Anyone auditing "our account's transactions" undercounts revenue. Judges and auditors need to read transfer legs | Put the payee and amount in the settle response in a documented field, and add a HashScan hint. Or let the transaction memo carry the resource URL hash | medium |
| X4 | The HBAR path is hidden: the client refuses HBAR unless `setSpendControls` allows `0.0.0`, and takes the first acceptable offer | Research §2, §11 | A seller offering both USDC and HBAR gets surprising payments. A builder sees a refusal without a clear reason | Say in the README that HBAR needs an allow-list entry, and make the error name the missing entry | low |
| X5 | `@x402/hedera` pins `@hiero-ledger/sdk` at exactly 2.90.1 while 2.91.0 is out. A second SDK copy crashes at runtime with `t.startsWith is not a function` | Research §2, §11 | Hours lost to a runtime error far from the cause | Use a peer range, or fail at import with a clear duplicate-SDK message | medium |
| X6 | Mainnet settlement needs an `X-Api-Key`, and the docs call key issuance "coming soon" | Research §2 | The "mainnet with real revenue" bonus cannot be planned | Publish how to get a key, or open a small free tier | medium `[TO CONFIRM IN BUILD]` |
| X7 | HTS tokens with custom fees are rejected as x402 assets (`invalid_exact_hedera_custom_fee_asset`) | Research §2 | This blocks fee-based revenue-split designs | Document the reason and the list of rejected token features | low |
| X8 | Both payer and payee must be associated with USDC, otherwise settle fails | Research §2, §11 | A new buyer gets an error after the 402 round trip | Return a clear pre-check error from `/verify` before the payer signs | medium |
| X9 | `transferExecutor` is documented but unreleased (PR #4030) | Research §2 | Time wasted reading about a feature that does not exist in the npm client | Remove it from the docs until released | low |

## Agent Kit and plugins

| # | What happened | Evidence | Impact | Suggestion | Severity |
|---|---|---|---|---|---|
| A1 | The Chainlink plugin's testnet addresses are stale. The addresses for LINK, USDC, USDT and DAI return `0x` (dead). The working HBAR/USD feed `0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a` came from the Predera repo, not from the plugin | Research §1, §5; issue https://github.com/henrytongv/chainlink-price-plugin-js/issues/1 | An agent built on the plugin gets no price on testnet | Publish the live testnet feed list on docs.hedera.com and link it from the plugin README | high |
| A2 | The Bonzo plugin on npm (1.0.1) targets Agent Kit v3 (peer `^3.4.0`). GitHub main is v4 but pins `-langchain ^1.0.0`, which conflicts with 2.1.0. Testnet Bonzo is an Aave v2 fork | Research §1 | We call the LendingPool directly with the Aave v2 ABI | Publish a v4 build to npm, and say in the README which Aave version the pool is | medium |
| A3 | `plugins: []` silently gives zero tools in v4 | Research §1 | A confusing first run | Throw or warn when no plugin is loaded | medium |
| A4 | No spend-limit policy ships. We wrote `MaxSpendPolicy` (about 20 lines) | Research §1 | Every team writes its own safety code | Ship a `MaxSpendPolicy` and a daily-cap policy | medium |
| A5 | `HcsAuditTrailHook` throws in `RETURN_BYTES` mode, and swallows its own failures with `console.error` | Research §1 | A human-in-the-loop flow loses the audit hook. A logging failure is invisible | Support `RETURN_BYTES`, or log the intent. Add an option to fail closed | medium |
| A6 | Third-party plugin READMEs lag. `saucer-swap-plugin` 0.3.1 still shows v3 imports | Research §1 | Wrong imports on first try | Add a CI check that README imports compile | low |
| A7 | Package naming is confusing: `hedera-agent-kit` 3.8.2 is v3, v4 is `@hashgraph/hedera-agent-kit`. The SDK moved to `@hiero-ledger/sdk` | Research §11 | Many tutorials and search results point to the wrong package | Deprecate the old names with a pointer in the npm message | medium |
| A8 | Node 22.23.4 or newer is required (v4.1.1), but npm only warns | Research §11 | A silent mismatch | Add `engines` with `engine-strict` guidance in the quick-start | low |

## Mirror node

| # | What happened | Evidence | Impact | Suggestion | Severity |
|---|---|---|---|---|---|
| M1 | Public rate limits are not documented where we looked | Research §6 (no limit found) | We cannot size books sync and funding-trail walks with confidence | State the public limit per IP and the paging advice on the REST page | medium `[TO CONFIRM IN BUILD]` |
| M2 | No single call returns "who funded this account". A funding-trail walk needs several calls per payer | Our design, section 7 of INTEGRATION.md | Revenue auditing, which judges now expect, is expensive | Add a `creator`/`first funded by` field on `/accounts/{id}` | medium |
| M3 | Hollow-account key display is unknown to us. We want to show that a sealed account has no public key revealed | INTEGRATION.md section 2.5 | Affects the proof shown to judges | Document how a hollow account looks on the mirror node and on HashScan | low `[TO CONFIRM IN BUILD]` |
| M4 | Lag after a transaction: reads right after a receipt can 404 | Research gotchas, our retry design | Races in rotation reconcile and books sync | Say the expected lag, and add a `consensus-timestamp` wait helper | low `[TO CONFIRM IN BUILD]` |

## HCS

| # | What happened | Evidence | Impact | Suggestion | Severity |
|---|---|---|---|---|---|
| H1 | A message is 1024 bytes per chunk. Our PQ signatures are 3,309 bytes (ML-DSA-65) and 7,856 bytes (SLH-DSA-128s), so full signatures need chunking | Kernel measured table; HCS skill (default max 20 chunks) | Each chunk is a separate transaction, with its own fee. A post-quantum audit trail costs many times a classical one | Document the per-chunk fee in the HCS fee table and offer a larger message size, or a "blob topic" for large payloads | medium `[TO CONFIRM IN BUILD]` |
| H2 | The current `TopicMessageSubmit` fee ($0.0008, from the HIP-1261 table) needs checking against a real testnet transaction | Research §3 | Our margin model depends on it | Show the live fee on the fee page with the testnet value | low `[TO CONFIRM IN BUILD]` |
| H3 | Topic submit keys must be updated after an in-place key rotation. This is easy to forget | Our rotation design, INTEGRATION.md section 2.6 | A rotated agent can no longer post | Add a short "rotating keys" page that covers account keys and topic keys together | low |

## Schedules

| # | What happened | Evidence | Impact | Suggestion | Severity |
|---|---|---|---|---|---|
| S1 | The long-term schedule expiry (up to 62 days, HIP-423) is described in HIP and CLI docs. The research did not confirm the network flag on testnet | Research (`R7` note), `hcli schedule --expiration` "Max 62 days" | We cannot be sure `EXIT-1` lives long enough | State which networks have long-term schedules on | medium `[TO CONFIRM IN BUILD]` |
| S2 | There is no documented JS recipe for adding an external signature (a phone or an HSM) to a frozen `ScheduleSignTransaction`: export the body bytes, sign elsewhere, attach with `addSignature` | Our design, INTEGRATION.md section 6.3 | Air-gapped co-signing, a core Hedera strength, is hard to find and test | Add a docs recipe with the ECDSA hash convention spelled out | high `[TO CONFIRM IN BUILD]` |
| S3 | Whether scheduled `ContractExecute` works on testnet is unconfirmed by us (HIP-423 / 0.57) | INTEGRATION.md section 6.2 | It decides whether DeFi moves can wait for co-signers | List schedulable transaction types per release in the docs | medium `[TO CONFIRM IN BUILD]` |
| S4 | Schedule fees were not in the fee table we used | Research §5 | Cost model gap | Add `ScheduleCreate` and `ScheduleSign` to the fee page | low |

## DeFi testnet infrastructure

| # | What happened | Evidence | Impact | Suggestion | Severity |
|---|---|---|---|---|---|
| D1 | The SaucerSwap V3 order-book testnet API returned HTTP 503 on 5 Dec. The mainnet order book answers | Research §5 (`https://orderbook-api.saucerswap.finance/books` on mainnet) | The "order manager" idea in the prize text cannot be built on testnet | Keep a testnet order book up during hackathons, or say it is mainnet only | high |
| D2 | Predera's contract is live on testnet but every market is settled or voidable. A news-trader agent must create its own market (about $2 of token creation plus a reserve) | Research §5 | The "news trader" idea needs setup money | Seed a few open testnet markets for hackathon weeks | medium |
| D3 | Chainlink testnet feeds can go quiet for hours | Research §5, §11 | A stale price can mislead an agent. We check `updatedAt` | Publish heartbeat expectations per testnet feed | medium |
| D4 | The Bonzo testnet pool is live but the research gives no list of reserves, caps or rates | Research §5 | We do not know yet which reserves an agent can deposit or borrow | Publish the testnet reserve list and caps in the Bonzo docs | medium `[TO CONFIRM IN BUILD]` |
| D5 | Testnet pools are thin, so a market-maker agent (prize idea) cannot show a spread | Matrix "not used" row | One of the four MPA ideas is hard to build | Seed incentives or liquidity for hackathon pairs | low |

## Docs

| # | What happened | Evidence | Impact | Suggestion | Severity |
|---|---|---|---|---|---|
| G1 | Three package names and two SDK names float around (`hedera-agent-kit` vs `@hashgraph/hedera-agent-kit`; `@hashgraph/sdk` vs `@hiero-ledger/sdk`) | Research §11 | Wrong install on first try | One "which package" page, linked from every quick-start | medium |
| G2 | HCS-10 and HCS-11 API names were hard to confirm from docs | Research §3 (`[UNVERIFIED current API names]`) | The identity path (extra points) costs time | Add a short HCS-11 profile + HCS-14 UAID recipe in TypeScript | medium |
| G3 | The UCP-on-Hedera sample is Python only | Research §3 | A TypeScript team has no reference for `/.well-known/ucp` | Add a TypeScript sample | low |
| G4 | The faucet limits (100 HBAR per portal account per 24 h, one funding per destination per 24 h) are easy to miss | Research §6 | A team can run out of testnet HBAR on the last day | Show the limits on the faucet page and in the error | low |
| G5 | The prize text lists Blocky402, Agent Kit and Hedera Skills, which is helpful. It does not say whether a project can enter a main track and the Continuity track together | Prize text; research §10 | A team cannot plan its entries | State it in the prize text | low |

## Live build notes

Append below during the build. One block per finding. Keep the same fields. Date and time in IST.

```
### YYYY-MM-DD HH:MM IST  <short title>
- Area: x402 | Agent Kit | mirror | HCS | schedules | DeFi | docs
- What happened:
- Evidence (command, URL, tx id, file):
- Impact on a builder:
- Suggestion:
- Severity: high | medium | low
- Status: [TO CONFIRM IN BUILD] | confirmed | not reproduced
```

### Entries

| Time (IST) | Area | Title | Status |
|---|---|---|---|
| ⬜ | | | |
