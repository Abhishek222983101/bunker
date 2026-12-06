# The Bunker Key

An installable web app at `/key` that approves ceremonies offline. It is the human in the loop.

## What it holds

- One ECDSA secp256k1 key: the Hedera co-signer and the Bloxchain reviewer.
- One ML-DSA-65 key and one SLH-DSA-SHA2-128s key.
- The sealed-account keys, and the list of exits it created.

## One approval

```ascii
 laptop                         phone (airplane mode)
   │  1 request QR  ──────────►  decodes the transaction itself
   │                             checks: destination is an exit I created
   │                             shows amount + destination in plain words
   │                             2 hold to approve (0.8 s)
   │  ◄────────── animated QR    ECDSA 64 B + ML-DSA 3,309 B + SLH-DSA 7,856 B
   │  3 verifies three families
   ▼  guard fires the schedule
```

:::steps
1. **The laptop shows one QR:** a frozen Hedera `ScheduleCreate` body or a Bloxchain review request, with a decoded summary and a request hash.
2. **The phone decodes the transaction itself,** checks the destination is an exit it created, and shows it in plain words. If not, it denies automatically.
3. **You hold to approve.** The phone signs three ways and answers with an animated QR of about 11.3 KB.
4. **The laptop verifies all three signatures** against the keys paired with the phone, then submits.
:::

## Why it has no network path

The `/key` route sets the CSP `connect-src 'none'`, which blocks fetch, XHR and WebSocket even when the phone is online. That alone is not "offline by construction": airplane mode, `default-src 'self'` and `form-action 'none'` complete it. The page makes no network calls at all.

> [!LIMIT] On Bloxchain the phone cannot verify that the digest binds the displayed request, so it shows "Unverifiable" and approving needs typed confirmation.

:proof[Phone meta-cancel (Base)](https://sepolia.basescan.org/tx/0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801) :proof[Ceremony record on HCS](https://hashscan.io/testnet/topic/0.0.11757074/message/6) :proof[The executed schedule](https://hashscan.io/testnet/schedule/0.0.11759370)
