# Pre-committed exits

The safety rule in one picture.

```ascii
  CALM                               THREAT
  human commits  ───────────────►   agent may only FIRE
  ├ sealed accounts (destinations)   ✓ fire a committed exit
  ├ lockdown rules                   ✗ name a new destination
  └ next key set (pq.next)           ✗ loosen a rule
                                     ✗ pick the next key
```

## What is committed, and by whom

:::steps
1. **A human decides, while calm,** where money may go in an emergency, which rules switch off, and which key set comes next.
2. **Each commitment is signed twice** with two post-quantum families (ML-DSA-65 and SLH-DSA-128s) and anchored on HCS and ENS.
3. **Under threat, an agent can only fire** what already exists. It is tighten-only.
:::

## How each chain enforces it

| Chain | The exit a human commits | What the agent can do | Why it cannot redirect |
|---|---|---|---|
| Hedera | `EXIT-1`: a schedule moving the vault to `sealed-1`, signed by the phone | Add the guard's signature (`ScheduleSign`) | The vault needs 2 of 2 (guard and phone). The schedule body cannot change |
| ENS | `pq.next`: a hash of the next key set | Reveal the key and set `pq.status` | A revealed key counts only if it matches `pq.next`. EAC blocks writes to `pq.next` |
| Bloxchain | The whitelist and a pre-signed lockdown | Request only, on whitelisted targets | Rules sit in the account contract. Withdrawals wait for the phone |

:proof[Hedera: the exit schedule](https://hashscan.io/testnet/schedule/0.0.11759370) :proof[ENS: pq.next write reverts](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) :proof[Base: wrong target reverts](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7)

> [!LIMIT] This does not prove a break is coming. It makes sure that when agents act, they can only do what a human agreed to in advance. On Base the loss is bounded by a small float, because Bloxchain gates target and selector, not recipient or amount.

## Sealed accounts

The evacuation destinations are hollow Hedera accounts created at an EVM alias whose key exists only on the phone. They have never signed, so their public key has never been revealed. Only its hash is public. Shor's algorithm needs a public key, so these accounts are the one part that is quantum-safe at rest.

:proof[sealed-1](https://hashscan.io/testnet/account/0.0.11758135) :proof[sealed-2](https://hashscan.io/testnet/account/0.0.11758139)
