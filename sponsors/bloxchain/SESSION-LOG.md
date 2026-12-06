# Bloxchain: session log (6 Dec 2026, IST)

Reconstructed only from `docs/04-build/BUILD-LOG.md`, `docs/04-build/lanes/bloxchain.md`, `lanes/drill.md`, `lanes/ceremony.md`, and `docs/06-proofs/artefacts.json` (recorded times, UTC converted to IST). "~" means approximate. Network: Base Sepolia.

| Time (IST) | What | Evidence |
|---|---|---|
| ~06:00 to ~09:00 | Design and docs: fleet, roles, flows; first read of docs, contracts, SDK; found the docs address mismatch, the `txCounter` reading and no ERC-1271 (D19, D20, D25, D33) | DECISIONS |
| ~11:00 (target) | Spike deadline (P5.0): can a runtime role hold meta-approve and meta-cancel; does a pre-signed lockdown go stale | OPEN-QUESTIONS V1, V2 |
| 12:22 | Keys for broadcaster, requester, dev reviewer created and funded; official addresses resolved; both vaults minted (gas 16,156,001 and 16,156,013 against a 16,777,216 cap) | [Bunker mint](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d), [Client mint](https://sepolia.basescan.org/tx/0xb758bd7f37e14c658448584ea1cd2977c5d842d71df0839a228febd29b6a697d) |
| 12:23 | Whitelist, requester, reviewer and broadcaster batches (owner-signed) on both vaults; float 5 USDC and 2 USDC | [whitelist](https://sepolia.basescan.org/tx/0xc8934269fc3c772c99186aa46b592a8e751797ddb7e093b5d10ac53a1bd6cc00), [float](https://sepolia.basescan.org/tx/0x908a81961ab54a0ba913e1a0f82b1f799850839af2c9c24228ad994f0a1edca8) |
| 12:23 | Allowed: 0.5 USDC routine payment, inner `COMPLETED` | [tx](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) |
| 12:23 | Rejected: self-approve `NoPermission`; non-whitelisted token `TargetNotWhitelisted` (strict pre-flight names the error, `skip` mines it) | [NoPermission](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76), [TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) |
| 12:24 | Review: two 1 USDC withdrawals PENDING; one cancelled, one approved by the dev reviewer (answers spike question (a): yes) | [cancel](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19), [approve](https://sepolia.basescan.org/tx/0x154e2beaecc757031bfbb08bb0912c7eb71afd27c399e3aff5616b7e837f3b59) |
| 12:25 | Spike (b): blob signed, an unrelated routine tx, then the lockdown still executed; stale only by owner nonce (`InvalidNonce`). Docs claim `txCounter` binding; the contracts bind the nonce and deadline (D44) | [routine](https://sepolia.basescan.org/tx/0x97d1c1c383a0860696a424b589598c42ebd8a8d64134110246f2f1866210551d), [lockdown guard](https://sepolia.basescan.org/tx/0x5082424896ee75d4596a6cbc91dc776d8008345cc4b10b1ff173504f4cc7b9af), [InvalidNonce](https://sepolia.basescan.org/tx/0xaeeb55989f1d46fb176f6528838c1b86638fa4699f067652d8fe4c8faf3897db) |
| 12:25 | Lockdown mode A on the Client Vault (whitelist removed, requester revoked), then a routine request reverts `NoPermission` | [guard batch](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633), [role batch](https://sepolia.basescan.org/tx/0xf2aceafd2cc3d2b6c0836190787f1bb7d990058982945ccecf35fe513667c8ef), [rejected](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3) |
| 12:26 | Lockdown mode B: stored encrypted blob broadcast end to end | [tx](https://sepolia.basescan.org/tx/0xbb354d94f583419a6ab3c64f996b676ba074a472974e93e7bedf7860f7e95307) |
| 12:27 | Phone path rehearsal: dev key signs the RAW digest (`sign({hash})`, no EIP-191 prefix); meta-cancel | [tx](https://sepolia.basescan.org/tx/0x3c1892fe3df1c28f87fa50b2ded3e1f5ae4c6700d8b9ab7455be7c73284bc7cc) |
| 12:29 | Lane note closed: all sub-phases done, no fallback needed; corrections for FEEDBACK item 11 requested | `lanes/bloxchain.md` |
| 12:42 | Simulated phone (test seed) signs meta-cancel and meta-approve through `/ceremony` | [cancel](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801), [approve](https://sepolia.basescan.org/tx/0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5) |
| 12:43 | REVIEWER moved from the dev key to the real phone address on both vaults; dev key revoked | [Bunker](https://sepolia.basescan.org/tx/0x60b8aa37e8e453ac5357048bde20a724841f07a04230d394f9e10a3077cb75c8), [Client](https://sepolia.basescan.org/tx/0x2f161755a55be389bc7f710d23b9665ef3532c8998aacc1d33daeb5f5b6d9417) |
| ~13:30 | P5 reported done (BUILD-LOG): allowed, two mined rejections, review cancel and approve, lockdown bound to owner nonce | BUILD-LOG |
| 14:52 | Drill: attacker bot rows (c) `NoPermission` and (d) `TargetNotWhitelisted`; lockdown on the Client Vault, COMPLETED/COMPLETED | [c](https://sepolia.basescan.org/tx/0x2806e9e5898494d5f426505d6ab8e3dba48a66676a968f42fcffe76081ee2afd), [d](https://sepolia.basescan.org/tx/0x9cc67a2d11150ef706e6dabb9f4b928e82772a6d13fccc945a2e2532855284a4), [lockdown](https://sepolia.basescan.org/tx/0x137a0f110904eadd6c5ddb3592067a0df3c2833cd8f1e10d6ca0b9bb449fb3f4) |
| 14:52 to 14:53 | Client Vault re-armed | [guard](https://sepolia.basescan.org/tx/0xd334e2f5d614fce2867fba1d01b72507d9e5fc77a481c038c5a70e980c993be2), [role](https://sepolia.basescan.org/tx/0x97b03a61dd3f82f0127c5f8de5532fbd5af5fb1f658db5456d12be054bdf61c8) |
| ~15:30 | Open: a review with the real phone is the owner's on-camera step; BLX-H4 is recorded with the dev key and simulated phone | `lanes/bloxchain.md`, `lanes/ceremony.md` |

## Friction hit in the session
| When | What | Feedback item |
|---|---|---|
| 12:22 | Mint gas 16.16M against the 16.78M cap | 4 |
| 12:23 | Broadcaster had no grant on `transfer` | 13 |
| 12:23 | Rejections need `simulationMode: 'skip'` | 3 |
| 12:25 | Docs say `txCounter`; contracts bind the nonce | 11 |
| 12:25 to 12:27 | Nonce overwritten by the helper; digest recomputed client-side | 12 |
| 12:42 | Phone cannot verify what the digest approves | 16 |
