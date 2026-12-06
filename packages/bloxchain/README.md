# @bunker/bloxchain

Bloxchain vaults on Base Sepolia (`@bloxchain/sdk` 2.0.2).

- `official.ts`: official addresses, resolved from the package, never typed.
- `fleet.ts`: mint the Bunker Vault and the Client Vault.
- `roles.ts`, `keys.ts`: owner, broadcaster, recovery, requester, reviewer.
- `requests.ts`, `meta.ts`: routine and review requests, meta-approve and meta-cancel.
- `lockdown.ts`: the pre-signed, tighten-only lockdown.

Entry point: `src/index.ts`. Scripts: `scripts/bloxchain/`.
