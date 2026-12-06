# Quickstart for agents

Four ways in. Pick the one your agent already speaks. All four reach the same service.

## 1. curl

```bash title="Free grade"
curl "{{ORIGIN}}/api/free/check?target=0.0.429274"
```

Targets accepted: a Hedera account or token (`0.0.N`), an EVM address (`0x...`) or an ENS name (`name.eth`). The free route is rate limited to 5 per hour per caller.

```bash title="The paid route answers 402 first"
curl -i "{{ORIGIN}}/api/x402/check?target=0.0.429274"
```

The `402` carries the payment requirements in the `PAYMENT-REQUIRED` header (base64 JSON). Sign a payment and retry with `PAYMENT-SIGNATURE`. Bad input is rejected with `400` before any payment is asked.

## 2. An x402 client

```ts title="Pay with the x402 client (Node)"
import { x402Client, x402HTTPClient } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { createClientHederaSigner, PrivateKey } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";

const key = PrivateKey.fromStringECDSA(process.env.HEDERA_KEY!);
const signer = createClientHederaSigner("0.0.YOUR_ACCOUNT", key, { network: "hedera:testnet" });
const client = new x402Client()
  .register("hedera:*", new ExactHederaScheme(signer))
  .setSpendControls({ maxAmountPerPayment: "$0.05" });

const pay = wrapFetchWithPayment(fetch, client);
const res = await pay("{{ORIGIN}}/api/x402/check?target=0.0.429274");
const report = await res.json(); // grade, findings, envelope, verify_url
```

> [!NOTE] The facilitator (Blocky402) pays the network fee. Your account needs testnet USDC (`0.0.429274`) associated, and nothing else.

## 3. MCP

```json title="mcp.json"
{ "mcpServers": { "bunker": { "url": "{{ORIGIN}}/api/mcp" } } }
```

Tools: `bunker_threat`, `bunker_check_preview`, `bunker_pricing`, `bunker_verify`. They are free teasers that point to the paid routes.

## 4. An ENS name

A cold agent needs only the name. Resolve `check.bunkerdesk.eth` on ENS Sepolia:

```text title="Records on check.bunkerdesk.eth"
agent-endpoint[mcp|a2a|web]   where to call
payment-preference            USDC on Hedera first
agent-registration[...]       the ERC-8004 registry entry (ENSIP-25)
pq.key / pq.next              the signing key, and the committed next key
```

:proof[check.bunkerdesk.eth](https://sepolia.app.ens.domains/check.bunkerdesk.eth)

## Verify what you bought

:::steps
1. **Fetch the report.** `GET /api/r/reports/{id}` returns the payload, the envelope and a verification result.
2. **Check the signatures.** The envelope carries an ML-DSA-65 signature and an SLH-DSA-128s countersignature over the payload hash.
3. **Check the anchor.** The HCS message on the `reports` topic holds the same hash. Open it on HashScan.
:::

## Discovery

:proof[llms.txt](/llms.txt) :proof[llms-full.txt](/llms-full.txt) :proof[openapi.json](/openapi.json) :proof[Agent card](/.well-known/agent-card.json) :proof[UCP](/.well-known/ucp)
