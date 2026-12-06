# Bloxchain

Two governed vaults on Base Sepolia, built from the official BasicFactory with `@bloxchain/sdk` 2.0.2.

:proof[BasicFactory](https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8) :proof[Bunker Vault](https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6) :proof[Client Vault (demo)](https://sepolia.basescan.org/address/0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f)

## Roles

| Role | Holder |
|---|---|
| OWNER | The owner's wallet, used by setup scripts only |
| BROADCASTER | A relayer key on the server |
| RECOVERY | A paper key that has never been digital |
| AGENT_REQUESTER | The guard's and the CFO's Base keys. Request only |
| REVIEWER | The Bunker Key phone. Meta-approve and meta-cancel |

No role holds both a sign and an execute half.

:proof[reviewer role](https://sepolia.basescan.org/tx/0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d)

## Three kinds of flow

```ascii
routine    whitelisted target + selector ──► runs at once
sensitive  withdrawal ──► PENDING ──► phone approves (COMPLETED) or cancels (CANCELLED)
rejected   wrong target / no role ──► reverts on-chain (proof)
```

:proof[allowed](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) :proof[TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) :proof[NoPermission](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76) :proof[phone cancels](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) :proof[phone approves](https://sepolia.basescan.org/tx/0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5)

## Lockdown at L3

The guard broadcasts a lockdown the owner signed in advance. It removes the routine targets and revokes the requester grant. A routine request after it reverts.

:proof[lockdown](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633) :proof[request after lockdown reverts](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3)

> [!LIMIT] Bloxchain gates by target and selector, not by amount or recipient. So the Base vault holds only a small float, and the reserve sits on Hedera. A pre-signed lockdown also goes stale after the next vault transaction, so it is re-signed just before a drill. Our feedback asks for a nonce-independent, tighten-only emergency action.

:proof[How it works: Bloxchain](/how/bloxchain) :proof[Live vaults](/fleet) :proof[FEEDBACK.md](https://github.com/Abhishek222983101/bunker/blob/main/FEEDBACK.md)
