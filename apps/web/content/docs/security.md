# Security and honest limits

What is protected, how, and what is not.

## What an agent can and cannot do

| An agent can | An agent cannot |
|---|---|
| Fire an exit that a human committed in advance | Name a new destination |
| Tighten a rule (lockdown, lower caps) | Loosen a rule |
| Reveal a key that matches `pq.next` | Choose the next key |
| Request on whitelisted targets (Base) | Approve its own withdrawal |

Every one of these has a proof that opens: see [Pre-committed exits](/docs/concepts/exits) and [Proofs](/docs/proofs).

## Defences, by layer

- **Policy gate.** Before any transfer is signed, the agent's proposed destination is checked against the committed exits and the allow-list. A refusal is logged: see [Agents](/agents).
- **Two-key vault.** On Hedera the vault needs the guard and the phone.
- **No LLM on the guard.** The agent that fires exits cannot be steered by text.
- **Untrusted input.** Feed items and 402 bodies are untrusted. They sit in delimited blocks, are parsed against a schema, and can never raise a spending limit.
- **Spend limits.** The buyer enforces per-payment, daily and per-payee caps before signing.
- **Secrets.** Agent keys are encrypted at rest (AES-256-GCM). The owner key is never deployed.

## Honest limits

> [!LIMIT] **Post-quantum signatures are evidence, not enforcement.** ML-DSA-65 and SLH-DSA-128s signatures survive an ECDSA break, but on-chain enforcement is classical ECDSA until Hedera ships post-quantum keys.

> [!LIMIT] **The threat level is a judgement.** It is scored from evidence. Only a canary would be proof, and it fires late.

> [!LIMIT] **Base is bounded by a float.** Bloxchain gates by target and selector, not by amount or recipient. The Base vault holds a small float and the reserve sits on Hedera.

> [!LIMIT] **Key rotation is hygiene.** It is not quantum protection. Only the sealed accounts, whose public keys were never revealed, are quantum-safe at rest.

- The Bunker Key on Bloxchain cannot verify that the digest binds the displayed request, so approving there needs typed confirmation.
- A pre-signed Bloxchain lockdown goes stale after the next vault transaction. It is re-signed before the drill.
- Testnets only. The revenue is small testnet USDC, split between outside buyers and our own accounts. Only outside buyers count.
- The alert call dials the owner's own number, at most 10 calls in total.

:proof[Books: outside vs ours](/books) :proof[Refusals by the gate](/agents)
