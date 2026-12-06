# Hedera

What Bunker uses Hedera for, and the proof of each claim.

| Claim | Proof |
|---|---|
| Buyers pay over x402 with no wallet fee. The desk is `payTo`. | :proof[first paid Check](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.266251122) |
| The route is listed in the Blocky402 bazaar | :proof[bazaar](https://api.testnet.blocky402.com/discovery/resources) |
| The desk pays for its own inference | :proof[desk pays Rhizo](https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.032066301) |
| The watch agent bought another team's data feed | :proof[feed purchase](https://hashscan.io/testnet/transaction/0.0.7162784%401796540475.198775770) |
| Five HCS topics carry the evidence | :proof[threat](https://hashscan.io/testnet/topic/0.0.11757064) :proof[reports](https://hashscan.io/testnet/topic/0.0.11757068) :proof[decisions](https://hashscan.io/testnet/topic/0.0.11757070) :proof[books](https://hashscan.io/testnet/topic/0.0.11757073) :proof[ceremony](https://hashscan.io/testnet/topic/0.0.11757074) |
| The vault needs 2 of 2 | :proof[vault](https://hashscan.io/testnet/account/0.0.11758134) |
| The exit is a schedule fired by the guard | :proof[schedule](https://hashscan.io/testnet/schedule/0.0.11759370) |
| Sealed accounts never signed | :proof[sealed-1](https://hashscan.io/testnet/account/0.0.11758135) |
| On-chain identity | :proof[ERC-8004 agent 501](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61) :proof[HCS-11 profile](https://hashscan.io/testnet/topic/0.0.11758424) |

## x402 on Hedera

```ascii
agent ── GET /api/x402/check ──────────────► desk
agent ◄── 402 + PAYMENT-REQUIRED ──────────  (0.01 USDC, hedera:testnet)
agent ── retry + PAYMENT-SIGNATURE ────────► desk ── verify/settle ──► Blocky402
agent ◄── 200 report + settlement header ──  desk ── anchor ─────────► HCS reports
```

Network: `hedera:testnet`. Asset: testnet USDC `0.0.429274` (6 decimals). Facilitator: `https://api.testnet.blocky402.com`. SDK: `@hiero-ledger/sdk` 2.90.1.

## The vault and the exit

The vault key is a KeyList with threshold two: the guard key and the Bunker Key phone's ECDSA key. At setup the guard creates `ScheduleCreate(Transfer vault to sealed-1)` with the memo `EXIT-1`, and the phone signs it. It executes when the guard adds its own signature with `ScheduleSign`. The destination cannot change after creation. The schedule's payer sits outside the vault KeyList, because a payer's signature counts.

> [!LIMIT] Hedera has no post-quantum account keys yet. The vault is protected by classical ECDSA. The post-quantum signatures are evidence, and the sealed accounts are the one quantum-safe-at-rest part.

:proof[How it works: Hedera](/how/hedera) :proof[Feedback for Hedera](https://github.com/Abhishek222983101/bunker/blob/main/docs/05-sponsors/hedera/FEEDBACK.md)
