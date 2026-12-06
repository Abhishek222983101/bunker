# Open questions and facts to verify

Close a row by writing the answer and its source (link, tx or docs page), then update the doc that relied on it. New unknowns go here first and are labelled `[VERIFY]` wherever they are used.

## From ARCH §23: Open questions and VERIFY list
| # | Item | Blocks | When |
|---|---|---|---|
| V1 | Can a Bloxchain runtime role (REVIEWER) hold meta-approve and meta-cancel? **Docs say yes** (grants per step and selector, `SIGN_META_APPROVE` / `SIGN_META_CANCEL`); still prove it with our selectors | BLX-H4 phone review | P5 |
| V2 | Can a lockdown be pre-signed long in advance? **No:** it is bound to `txCounter` and the nonce. Pre-sign just before the drill, or use the owner script | Threat-adaptive lockdown | resolved |
| V3 | Does BasicAccount implement ERC-1271? **No** (`Account.sol` has no `isValidSignature`). The vault is linked by a text record | ENS-H8 for the vault only | resolved |
| V4 | Blocky402 bazaar: does a listing appear after verify or after settle? | MPA-X4 | P2 |
| V5 | Bonzo testnet reserves available for deposit and borrow (USDC? WHBAR?) | SDA liquidation guard | P7 |
| V6 | SaucerSwap V2 testnet WHBAR/USDC pool liquidity | SDA swap | P7 |
| V7 | ENSIP-31 / ERC-7930 encoding for Hedera chain 296; `addr(3030)` encoding | ENS-H9 | P4 |
| V8 | HCS submit fee on the current schedule (economic model) | MPA-Q4 numbers | P2 |
| V9 | Phone SLH-DSA-128s sign time in Chrome Android | Ceremony length | P6 |
| V10 | Is the EIP-712 digest for meta-approve bound to the full request? | Phone review safety | P5 |
| Q1 | ENS parent name (owner picks; placeholder `bunkerdesk.eth`) | P4 | 👤 |
| Q2 | Mainnet bonuses (ENS-X1, MPA-X1): owner said no money, so default **no** | — | 👤 |

---

## Also flagged in BUILD-PLAN (check when the phase reaches it)
| ID | Question | Phase | Status |
|---|---|---|---|
| B-1 | Polymarket Gamma slug for the Q-Day market | P3.1 | open |
| B-2 | SaucerSwap V2 WHBAR/USDC fee tier on testnet (try 1500, then 3000) | P7.1 | open |
| B-3 | Circle USDC address on Base Sepolia (check against Circle docs, not memory) | P5.4 | open |
| B-4 | EAC resource encoding for a text key: is `keccak256(toHex(key))` right? (read back `hasRoles`) | P4.3 | open |
| B-5 | ERC-7930 bytes for Hedera chain 296 and the `addr(3030)` encoding | P4.4 | open |
| B-6 | Live HCS submit-message fee (research says $0.0008) | P2 | open |
| B-7 | `@x402/next` route-handler wrapper fits Next 16 route handlers? (10-minute time box) | P2.3 | open |
| B-8 | Bloxchain selector names for meta-approve and meta-cancel on a runtime REVIEWER role | P5.5 | open |
| B-9 | Rhizo `llms.txt`: exact path and model names | P2.5 | open |

## Added 6 Dec ~10:45 IST (review and live verification)
| ID | Question | Phase | Status |
|---|---|---|---|
| B-10 | HCS chunk billing: is a message over 1,024 B billed per chunk? Submit one 8 KB message to a test topic and read the fee | P2 | open `[VERIFY]` |
| B-11 | Does the Blocky402 bazaar list a route on verify or on settle? (`/supported` lists the bazaar extension `[OBSERVED 6 Dec]`) | P2.3 | open `[VERIFY]` |
| B-12 | Mirror-node public rate limit (not documented). The worker polls every 3 s with one multiplexed cursor and backoff on 429 | P1.1 | open `[VERIFY]` |
| B-13 | Hollow-key display: what does the mirror node and HashScan show for a hollow account's key (null or placeholder)? Record the view as proof | P1.5 | open `[VERIFY]` |
| B-14 | Hedera `addr(3030)` encoding (EVM alias, long-zero or ASCII `0.0.N`) | P4.4 | open `[VERIFY]` (same as B-5) |
| B-15 | Phone SLH-DSA-128s sign time in Chrome Android (laptop: 1,291 ms) | P6 | open `[VERIFY]` (same as V9) |
| B-16 | A long schedule expiry (up to 5,356,800 s) accepted on testnet? | P1.6 | open `[VERIFY]` |
| B-17 | Open the primary URLs before filming: the NSA and NIST quotes, the lattice-paper date, the Polymarket market and odds | P12 | open `[VERIFY]` |

## Closed by the 6 Dec live verification (all `[OBSERVED 6 Dec]`)
| ID | Answer |
|---|---|
| B-2 | WHBAR → USDC `0.0.5449` exists only at fee 3000. No WHBAR → 429274 pool. Slippage uses the pool's QuoterV2 quote (D29) |
| B-3 | Circle USDC on Base Sepolia is `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| B-6 | `ConsensusSubmitMessage` is $0.0008. Also: ScheduleCreate $0.01, ScheduleSign $0.001, CryptoCreate $0.05, TokenAssociate $0.05 |
| B-9 | Rhizo is OpenAI-compatible at `/v1/chat/completions`, $0.003 per call, accepts `hedera:testnet` USDC `0.0.429274` (payTo `0.0.11716689`) |
| V5 | Bonzo reserves: XSAUCE, USDC (5449), KARATE, HBARX, SAUCE, WHBAR |
| V6 | See B-2 |

## Added 6 Dec 12:30 (P2/P3)
- **B-18:** arXiv API rate-limits (429) and times out from the laptop; it works intermittently. Watch carries on without it. [OBSERVED] Consider `rss.arxiv.org` on weekdays.
- **B-19:** Polymarket Gamma is unreachable from the owner's network but works from Vercel. Local runs score without the market term. [OBSERVED]
- **B-20:** NSA and NIST-cyber RSS feeds return no items today; CISA, NIST news and IACR carry the signal. [OBSERVED]
