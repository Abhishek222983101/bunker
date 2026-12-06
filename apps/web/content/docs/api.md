# API reference

Paid routes use x402 v2 on `hedera:testnet`, asset USDC `0.0.429274`. A request without payment returns `402`. Prices follow measured cost, so read the live ones below. The machine-readable spec is [`/openapi.json`](/openapi.json).

:::live api
:::

## Paid routes

| Route | Price | Returns |
|---|---|---|
| `GET /api/x402/check?target=` | $0.01 | A signed report: grade A to F, findings with evidence URLs, a plain-words summary, fixes, an ML-DSA-65 envelope (SLH-DSA countersigned after), and an HCS anchor |
| `GET /api/x402/threat` | $0.001 | The current level, label, score, reasons and the watch agent's envelope |
| `GET /api/x402/notary?hash=&label=` | $0.0025 | A post-quantum timestamp for a sha256 or sha384 digest, anchored on HCS |

## Free routes

| Route | Returns |
|---|---|
| `GET /api/free/check?target=` | Grade and headline. 5 per hour |
| `GET /api/r/reports/{id}` | Payload, envelope, verification result and HCS anchor |
| `GET /api/r/keys/{desk\|watch\|cfo\|guard}` | Current post-quantum public keys and the committed successor |
| `GET /api/data/threat` | The current level, history and evidence |
| `GET /api/data/books` | Every ledger line with a HashScan link, outside and own revenue apart |
| `GET /api/data/fleet`, `/ens`, `/blox`, `/agents`, `/status` | Live system state |
| `POST /api/mcp` | MCP over streamable HTTP |

## Errors

| Status | Meaning |
|---|---|
| 400 | Bad input. No payment is asked |
| 402 | Payment required. Read the `PAYMENT-REQUIRED` header |
| 429 | Rate limited (free routes) |

```bash title="Read a report"
curl "{{ORIGIN}}/api/r/reports/01M94XY9TR5AK7R45051D61J0T"
```

:proof[openapi.json](/openapi.json) :proof[llms.txt](/llms.txt) :proof[Agent card](/.well-known/agent-card.json)
