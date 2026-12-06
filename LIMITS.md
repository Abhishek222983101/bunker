# Limits

What Bunker does not do, and what is not proven. Each line says where to check it. Last reviewed 6 Dec 2026.

| # | Limit | Check |
|---|---|---|
| 1 | **Testnets only.** Hedera testnet, ENS Sepolia, Base Sepolia. No mainnet spend and no real revenue. The mainnet bonuses (`MPA-X1`, `ENS-X1`) are not entered | [PROOFS](docs/06-proofs/PROOFS.md) |
| 2 | **Bonzo deposits revert for every caller** on the testnet pool (`CALLER_NOT_AUTHORIZED`; [our USDC attempt](https://hashscan.io/testnet/transaction/0.0.11757056%401796548369.401569344)). The policy simulates first and vetoes, so `DEPOSIT_BONZO` shows as rejected with that reason. Reads work. The liquidation guard is logic plus tests, with no live borrow. The proven DeFi action is the SaucerSwap swap | [`/decisions`](https://bunker-delta-two.vercel.app/decisions) |
| 3 | The SaucerSwap testnet pool price is about 28x Chainlink's, so Chainlink is shown as context and is never used as a veto | [lanes/cfo.md](docs/04-build/lanes/cfo.md) |
| 4 | **Operating profit is slightly negative** (about -$0.06 on recurring costs against $0.11 outside revenue); after treasury costs it is about -$1.00. Each job has a positive margin, but overhead is larger than revenue so far | [`/api/data/books`](https://bunker-delta-two.vercel.app/api/data/books) |
| 5 | **Hedera, Base and ENS keys are classical.** ML-DSA-65 and SLH-DSA-128s signatures are evidence and approvals; nothing enforces them on-chain. Hedera native PQ keys are planned for 2027. Sealed (hollow) accounts are the one part quantum-safe at rest | [SYSTEM-ARCHITECTURE](docs/02-architecture/SYSTEM-ARCHITECTURE.md) |
| 6 | **No ERC-1271 on the Bloxchain vaults.** BasicAccount does not implement it, so the vault is linked to its ENS name by a text record, not by signature validation | [sponsors/bloxchain](sponsors/bloxchain/ARCHITECTURE.md) |
| 7 | The Bloxchain whitelist gates target and selector, not amount or recipient. The Base vault therefore holds only a small float; the reserve sits in the Hedera 2-of-2 vault | [sponsors/bloxchain](sponsors/bloxchain/CRITERIA.md) |
| 8 | `BLX-H4`: review-before-settle was proven with a simulated phone and a dev reviewer key. The real phone passed the Hedera exit ceremony (`EXIT-1`) and signs the Bloxchain review on camera. Nothing more is claimed | [BLX PROOFS](sponsors/bloxchain/PROOFS.md) |
| 9 | The key-compromise drill is a labelled simulation: the attacker is handed a retired key. Every drill row carries `drill: true`. The threat level is a judgement, not a proof | [lanes/drill.md](docs/04-build/lanes/drill.md) |
| 10 | The Bunker Key runs in a browser sandbox, not a secure element | [SECURITY-PASS](docs/04-build/SECURITY-PASS.md) |
| 11 | **Judge "call me" needs the owner's laptop service.** `/api/alert/judge` only queues; the laptop dials. It needs the judge code from the submission text, one call per number, 5 in total | [SUBMISSION](docs/07-submission/SUBMISSION.md) |
| 12 | Not built: the optional `PQGate` contract. `SWEEP_TO_VAULT` is implemented but not exercised live. WASM signing was not built; only the WASM verify export exists | [CURRENT-STATE](docs/04-build/CURRENT-STATE.md) |
| 13 | The arXiv feed is flaky and Polymarket answers only from Vercel (the watch agent logs both) | [lanes/runtime.md](docs/04-build/lanes/runtime.md) |

Our own wallets and the labelled demo buyer are classed as ours and never count as outside revenue. Security review: [SECURITY-PASS.md](docs/04-build/SECURITY-PASS.md).
