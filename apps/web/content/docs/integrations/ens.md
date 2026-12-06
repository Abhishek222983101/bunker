# ENS

Every agent has a name. The name carries what a cold agent needs: where to call, how to pay, which key signs, which key is next.

:proof[bunkerdesk.eth](https://sepolia.app.ens.domains/bunkerdesk.eth) :proof[registration](https://sepolia.etherscan.io/tx/0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b)

## Records on every agent name

| Record | Standard | Purpose |
|---|---|---|
| `agent-context`, `agent-endpoint[mcp|a2a|web]` | ENSIP-26 | Where to call the agent |
| `agent-registration[...]` | ENSIP-25 | Links the name to its ERC-8004 entry |
| `accounts[...]` with EIP-712 consent | ENSIP-28 | Accounts the agent operates, each signed |
| `payment-preference` | ENSIP-31 | USDC on Hedera, then HBAR, then USDC on Base Sepolia |
| `addr(60)`, `addr(3030)` | Address records | EVM and Hedera addresses |
| `pq.alg`, `pq.key`, `pq.next`, `pq.status` | Bunker's own | The signing key and its committed successor |
| `threat.level` | Bunker's own | The live level, 0 to 3 |

:proof[records written](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) :proof[ENSIP-25 text](https://sepolia.etherscan.io/tx/0xc3cb592ec3802234c119aaf60bfa4fa45f9faf23cf28687d2708a1e60a408856) :proof[consents](https://sepolia.etherscan.io/tx/0xffff512ff3870d735b429e70b770eed97a9db9c5b07bd342d5ad1b5e10ced894)

## Who may edit which record

Enhanced Access Control gives each agent write rights on specific records, and nothing else. Each agent has its own resolver, because resolver roles cannot be scoped per name.

| Agent | May write | Everything else |
|---|---|---|
| watch | `threat.level` | reverts |
| guard | `pq.status`, `pq.key` | reverts. `pq.next` is owner-only |
| owner | `addr`, `payment-preference`, `pq.next` | |

A forbidden edit reverts with `EACUnauthorizedAccountRoles`, and that revert is the proof.

:proof[watch sets threat.level: allowed](https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c) :proof[watch to pq.next: reverted](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) :proof[watch to addr(60): reverted](https://sepolia.etherscan.io/tx/0x95427c407143cc3ed2111d2b1f644e9ced5c3b31d9d5dffc5f95bff1770bdd83)

## A fleet that grows

An orchestrator spawns a `watch-<customer>` subname when an outside agent buys the Watchlist, prunes it on expiry, and regrows a name from the committed `pq.next` after a drill compromise. The test customer is labelled.

:proof[spawn](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae) :proof[prune](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b) :proof[regrow](https://sepolia.etherscan.io/tx/0xe77347a6d578f40b968a548b64dd03be407681fe1795a01e4b9df1c85acb36de)

> [!LIMIT] The `pq.*` records are our own, drafted as a proposal for post-quantum key succession. They are not an ENS standard. The Bloxchain vaults cannot carry an ENSIP-28 signed consent (no ERC-1271 on BasicAccount), so ENS links them by a text record.

:proof[How it works: ENS](/how/ens) :proof[Live records](/fleet)
