# Booth asks: questions per sponsor

Short list for the sponsor booths and channels. Sources: `docs/04-build/OPEN-QUESTIONS.md` and the asks in each `FEEDBACK.md`. Plain questions only; no promotion requests.

## Hedera
| # | Ask | Why | Source |
|---|---|---|---|
| 1 | Does a Blocky402 bazaar listing appear on verify or only after a settled payment? | We cannot test discovery without spending USDC | B-11, FEEDBACK H7 |
| 2 | Is `Transaction.fromBytes` on a ScheduleCreate meant to work inside a bundled Next.js server? Is `serverExternalPackages` the supported answer? | It failed only in a production build | FEEDBACK H1 |
| 3 | Is it intended that the `ScheduleCreate` payer's signature counts toward the schedule? Can the docs say so? | A guard-paid schedule executed at creation | FEEDBACK H2 |
| 4 | What is the public mirror node rate limit? | We poll every 3 s with backoff and cannot size it | B-12 |
| 5 | How does a hollow account's key show on HashScan (null or a placeholder)? | We cite it as proof that sealed accounts never signed | B-13, FEEDBACK H14 |
| 6 | Is a message over 1,024 bytes billed per chunk? Is there a large-payload topic? | PQ signatures are 3 to 8 KB | B-10, FEEDBACK H11 |
| 7 | How do we get a Blocky402 mainnet `X-Api-Key`? | MPA-X1 bonus; owner decision pending | INTEGRATION |
| 8 | Which testnet USDC should payments and DeFi use? Is there a published Bonzo reserve list? | Two USDCs, no pool between them | FEEDBACK H8, H9 |
| 9 | Can the HCS-11 inscriber work with only the account key? | It returned HTTP 401 for the desk key | FEEDBACK H10 |

## ENS
| # | Ask | Why | Source |
|---|---|---|---|
| 1 | Which byte format does `addr(3030)` use for a Hedera account? Is a 20-byte EVM alias right? | No ENSIP defines it | FEEDBACK E6, B-5, B-14 |
| 2 | Do ENSIP-31 clients accept an `eip155:296` entry with an HTS token as the long-zero address? Any test vectors? | Our reading only | FEEDBACK E7, V7 |
| 3 | Can a resolver role be scoped to (node, key)? Can a role holder re-delegate within its scope? | One resolver per agent today; `grantRoles` reverts on PermissionedResolver | FEEDBACK E1, E3 |
| 4 | Please state the text-key resource derivation (`keccak256(stringToHex(key))`) in the docs. | We confirmed it by read-back | FEEDBACK E2 |
| 5 | Which public RPCs allow `eth_getLogs` ranges for resolver history? Where are the event signatures documented? | Free RPCs capped logs | FEEDBACK E5 |
| 6 | How should ENSIP-28 treat contract accounts without ERC-1271, or non-EVM accounts? | Our vault cannot sign a consent | FEEDBACK E8 |
| 7 | Is there a convention for custom agent record keys (`pq.*`, `threat.level`)? Would the draft ENSIP be useful? | Dots versus brackets | FEEDBACK E10, [draft](ens/DRAFT-ENSIP-PQ-SUCCESSION.md) |
| 8 | Mainnet bonus: worth it for a testnet-only entry? | Owner decision (default no) | Q2, ENS-X1 |

## Bloxchain
| # | Ask | Why | Source |
|---|---|---|---|
| 1 | Please confirm: in contracts 2.0.0 a request-and-approve signature carries `txId = 0` and is bound to the signer nonce. Can the docs and SDK README be corrected? | They say `txId == txCounter` | FEEDBACK 11 |
| 2 | Is a "valid until nonce" or tighten-only role nonce planned for stored emergency actions? | An owner meta-tx kills a stored lockdown blob | FEEDBACK 11 |
| 3 | Any plan for recipient or amount rules per selector? | USDC `transfer` to anyone is one rule | FEEDBACK 2 |
| 4 | Can role and whitelist views be public? | Explorer reads revert `NoPermission` | FEEDBACK 6 |
| 5 | Which Account shell has ERC-1271, and can it be minted from the official factory? | ENSIP-28 consent for the vault | FEEDBACK 9 |
| 6 | Can `generateUnsignedMetaTransactionForNew` take a `nonce` argument? | We recompute the digest client-side | FEEDBACK 12 |
| 7 | Is there a documented way to show request fields next to a digest for an offline signer? | Our phone shows "Unverifiable" | FEEDBACK 16 |
| 8 | Is a pluggable signer scheme (post-quantum) on the roadmap? | Vault authority is classical today | FEEDBACK 8 |
