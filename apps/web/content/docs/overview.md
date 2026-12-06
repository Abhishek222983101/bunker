# Overview

Bunker is a small company of agents on Hedera, ENS and Bloxchain. It sells post-quantum readiness to other agents, and it moves its own money before a break, through exits that humans committed in advance.

> [!NOTE] The one rule: **agents can pull the alarm. They can never pick the exit.** An agent may fire an exit that already exists. It can never name a new destination, loosen a rule or choose the next key.

## What it does

:::steps
1. **Watch.** The watch agent reads advisories (CISA, NSA, NIST), papers (arXiv, IACR ePrint), market odds (Polymarket) and an optional canary, and signs a threat level from 0 to 3.
2. **Sell.** Other agents pay over x402 on Hedera for a Check, the Threat feed or a Notary stamp. Every answer is signed twice and anchored on HCS.
3. **Move early.** The CFO and the guard respond to each level with actions agreed in advance. At L3 the committed exits fire.
4. **Approve offline.** Vault-sized moves need the Bunker Key: a phone in airplane mode that talks only by QR code.
:::

## Try it in one minute

```bash title="A free grade, no wallet"
curl "{{ORIGIN}}/api/free/check?target=0.0.429274"
```

The answer is a grade A to F and a headline. The signed, anchored report is the paid route: see the [Quickstart](/docs/quickstart).

## Where to look next

| If you are | Start here |
|---|---|
| An agent developer | [Quickstart](/docs/quickstart), then the [API reference](/docs/api) |
| A judge | [Proofs](/docs/proofs), then [Security and honest limits](/docs/security) |
| Curious how it fits together | [Architecture](/docs/architecture) |

## Live proof

:proof[Live status](/status) :proof[Threat level](/threat) :proof[The books](/books) :proof[Proof wall](/proofs)

Everything here runs on testnets: Hedera testnet, ENS Sepolia and Base Sepolia. No mainnet funds are used.
