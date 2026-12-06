# Post-quantum envelopes

Every report, threat level and notary stamp is wrapped in an envelope signed by two unrelated post-quantum families.

| Family | Standard | Based on | Signature size |
|---|---|---|---|
| ML-DSA-65 | FIPS 204 | Lattices | 3,309 B |
| SLH-DSA-SHA2-128s | FIPS 205 | Hashes | 7,856 B |
| ECDSA secp256k1 (the chain's own) | | Elliptic curves | 64 B |

Two families, so that a break of one assumption does not break the evidence.

## Shape

```json title="Envelope (abridged)"
{
  "v": 1,
  "kind": "report",
  "sigs": { "ml_dsa_65": "<base64>", "slh_dsa_sha2_128s": "<base64>" },
  "key_id": "6006465dce167440586f3f151f6f0d1f",
  "signer": "desk",
  "anchors": { "hcs": { "topic": "0.0.11757068", "seq": 5 } },
  "payload_sha384": "6ea87bc3..."
}
```

ML-DSA is available immediately. The SLH-DSA countersignature follows within about 2 seconds.

## Verify it yourself

:::steps
1. **Fetch** `GET /api/r/reports/{id}` for the payload and envelope.
2. **Fetch the signer's public keys:** `GET /api/r/keys/desk` returns the current generation and the committed successor.
3. **Verify** both signatures over the payload hash, or let `/api/r/reports/{id}` report `verification.mldsa` and `verification.slh`.
4. **Check the anchor.** The HCS message on the `reports` topic holds the same hash.
:::

An independent Rust verifier (`crates/pqverify`) checks the same envelopes outside Bunker's own stack.

:proof[A real signed report](/api/r/reports/01M94XY9TR5AK7R45051D61J0T) :proof[desk public keys](/api/r/keys/desk) :proof[HCS reports #5](https://hashscan.io/testnet/topic/0.0.11757068)

> [!LIMIT] These signatures are evidence that survives an ECDSA break. They are not enforced on-chain: Hedera does not yet have post-quantum account keys, so on-chain enforcement stays classical ECDSA.
