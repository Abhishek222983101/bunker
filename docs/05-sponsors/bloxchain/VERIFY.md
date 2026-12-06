# Bloxchain: check it yourself in five minutes

No keys needed. Everything below is on Base Sepolia (BaseScan: https://sepolia.basescan.org).

| # | Open | What you should see |
|---|---|---|
| 1 | [Official factory](https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8) | The official BasicFactory the vaults were minted from (BLX-Q1) |
| 2 | [Bunker Vault](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) and [mint tx](https://sepolia.basescan.org/tx/0xb4e26baade4e06e98d41c6c419367d7bfbfdf3cdf9ae1eaa7a094282fd091b2d) | A BasicAccount clone; mint gas 16,156,001 under the 16,777,216 cap (BLX-Q2) |
| 3 | [Allowed: 0.5 USDC](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) | Success; USDC `Transfer` event; inner record `COMPLETED` |
| 4 | [Rejected: agent approves its own withdrawal](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76) | Failed transaction; revert `NoPermission` (BLX-H1) |
| 5 | [Rejected: non-whitelisted token](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) | Failed transaction; revert `TargetNotWhitelisted` |
| 6 | [PENDING](https://sepolia.basescan.org/tx/0xbf812a3bb4bc8a57e8c84fa5c8f148938033e899c4df5fc1adb88333a34f3fb7) then [cancel](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19); [PENDING](https://sepolia.basescan.org/tx/0x4726515fbfd9370203a629b4c5aad852b79e3818b68e64bb911fd03aa227c555) then [approve](https://sepolia.basescan.org/tx/0x154e2beaecc757031bfbb08bb0912c7eb71afd27c399e3aff5616b7e837f3b59) | CANCELLED and COMPLETED (BLX-H4; dev reviewer key) |
| 7 | [Phone path, simulated phone: meta-cancel](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801), [meta-approve](https://sepolia.basescan.org/tx/0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5) | Signed through the `/ceremony` flow with a test seed |
| 8 | [Lockdown guard batch](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633), [role batch](https://sepolia.basescan.org/tx/0xf2aceafd2cc3d2b6c0836190787f1bb7d990058982945ccecf35fe513667c8ef), then [routine request reverts](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3) | Whitelist removed, requester revoked, then `NoPermission` |
| 9 | [Stale by owner nonce](https://sepolia.basescan.org/tx/0xaeeb55989f1d46fb176f6528838c1b86638fa4699f067652d8fe4c8faf3897db) | Mined revert `InvalidNonce` (FEEDBACK item 11) |

## Live data
```bash
curl -s https://bunker-delta-two.vercel.app/api/data/blox     # vaults, roles, latest events with links (read-only)
curl -s https://bunker-delta-two.vercel.app/api/data/drill     # drill state, attacker rejections
```

## Run it locally (needs `pnpm install` and the repo `.env`; it reads the database and chain, and records proof rows)
```bash
pnpm blox:proofs                 # prints every proof with BaseScan links (also records proof rows)
pnpm --filter @bunker/bloxchain test   # 9 offline tests
```
Role reads need a wallet client (views are permissioned): the scripts pass `readAs` = any role holder. A plain explorer "Read contract" tab will revert `NoPermission`.

## Feedback
Root [`FEEDBACK.md`](../../../FEEDBACK.md). Form: ⬜ to complete (https://forms.gle/DKkTisEkeEeh7nay7).
