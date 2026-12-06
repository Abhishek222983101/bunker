# ENS: how Bunker uses ENSv2

**Prize:** "Best Integration of AI Agents with ENSv2" (ETHGlobal Agentic Markets). **Network:** Sepolia ENSv2. **Parent name:** `bunkerdesk.eth` (registered). **Updated:** 6 Dec 2026, about 15:30 IST.
Status: ✅ proven (link opens) · ⏳ in progress · 👤 owner action. Canonical design: `docs/02-architecture/DESIGN-KERNEL.md`.

## What we built in one paragraph
One name per agent under `bunkerdesk.eth` (watch, check, notary, cfo, guard, key), each with its own PermissionedResolver. Each name carries endpoints (ENSIP-26), an ERC-8004 link both ways (ENSIP-25), owned accounts with signed consent (ENSIP-28), payment preference (ENSIP-31), `addr(60)` and `addr(3030)`, and custom post-quantum records (`pq.*`, `threat.level`). Enhanced Access Control gives `watch` the right to write `threat.level` and nothing else; a forbidden edit is a mined revert. A cold agent that knows only `check.bunkerdesk.eth` finds, verifies and pays Bunker. An outside team's auditor agent was found the same way in the other direction: our desk read its endpoint from its ENS record.

## The folder
| File | What it holds |
|---|---|
| [`CRITERIA.md`](CRITERIA.md) | Every prize row (Q, X and H, plus the G rules), verbatim, with how, code, proof and status |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Names, resolvers, records, EAC matrix, fleet lifecycle, diagrams, why each choice |
| [`BUILD.md`](BUILD.md) | Files, scripts and routes, with the command to rerun each |
| [`PROOFS.md`](PROOFS.md) | Every transaction and name, grouped by criterion |
| [`VERIFY.md`](VERIFY.md) | Five-minute judge check |
| [`INTEGRATION.md`](INTEGRATION.md) | Code-level notes (written before the build; see the status box at its top) |
| [`FEEDBACK.md`](FEEDBACK.md) | Friction, what worked, asks |
| [`SESSION-LOG.md`](SESSION-LOG.md) | Timestamped log of the integration work |
| [`DRAFT-ENSIP-PQ-SUCCESSION.md`](DRAFT-ENSIP-PQ-SUCCESSION.md) | Our draft ENSIP for the `pq.*` records |

## Rows at a glance
| ID | Criterion (short) | What we built | Proof | Status |
|---|---|---|---|---|
| ENS-Q1 | ENS clearly improves identity and discovery | One name carries endpoints, registry link, accounts with consent, payment preference and the PQ key chain; a cold agent resolves all of it from the name | [check.bunkerdesk.eth](https://sepolia.app.ens.domains/check.bunkerdesk.eth), [records tx](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) | ✅ |
| ENS-Q2 | Names registered on Sepolia and resolve | `bunkerdesk.eth` with a real resolver; six subnames | [register](https://sepolia.etherscan.io/tx/0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b), [ENS app](https://sepolia.app.ens.domains/bunkerdesk.eth) | ✅ |
| ENS-X1 | Mainnet bonus | Not done; owner said no money (D10) | none | 👤 |
| ENS-Q3 | Functional, no hard-coded values | `cold-agent.ts` reads endpoints, keys, consents and payee live from ENS; config holds only the parent name | [name page](https://sepolia.app.ens.domains/check.bunkerdesk.eth) | ✅ |
| ENS-Q4 | Working live demo link | `/api/data/ens` live; full name page comes with the UI | [live data](https://bunker-delta-two.vercel.app/api/data/ens) | ✅ |
| ENS-H1 | A name others can find, verify and pay | Cold agent: name, verify (ERC-8004, consents, `pq.key`), then x402 challenge with `payTo` = `addr(3030)` | [check.bunkerdesk.eth](https://sepolia.app.ens.domains/check.bunkerdesk.eth) | ✅ |
| ENS-H2 | Fleet as a subtree: spawn | Orchestrator (guard key) spawns `watch-testcustomer` (labelled TEST CUSTOMER) | [spawn](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae) | ✅ |
| ENS-H3 | Prune and regrow | Prune, then regrow from the committed `pq.next` (labelled, drill) | [prune](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b), [regrow](https://sepolia.etherscan.io/tx/0xe77347a6d578f40b968a548b64dd03be407681fe1795a01e4b9df1c85acb36de) | ✅ |
| ENS-H4 | EAC: delegate record rights | `watch` writes `threat.level`; reverts on `pq.next` and `addr(60)` with `EACUnauthorizedAccountRoles` | [allowed](https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c), [revert pq.next](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947), [revert addr(60)](https://sepolia.etherscan.io/tx/0x95427c407143cc3ed2111d2b1f644e9ced5c3b31d9d5dffc5f95bff1770bdd83) | ✅ |
| ENS-H5 | Agents share record rights | Owner grants `watch-backup` the `threat.level` setter; the backup writes it | [grant](https://sepolia.etherscan.io/tx/0xfd2d63a51be3a2b34da36eca6dd5df769396bc1d50e6eb6fe47bd73b86b6e07f), [write](https://sepolia.etherscan.io/tx/0x4a22b5256a8cf5db7a22f9065869e81f6c0cf658ab52b89a4518ca5d93191f3f) | ✅ |
| ENS-H6 | Publish what the agent does (MCP, A2A) | ENSIP-26 `agent-context` and `agent-endpoint[mcp\|a2a\|web]` on every agent name | [check records](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) | ✅ |
| ENS-H7 | Link the name to an onchain registry | ERC-8004 agentIds 501 to 504 on Hedera chain 296, plus the ENSIP-25 text on each name | [registration 501](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61), [ENSIP-25 text](https://sepolia.etherscan.io/tx/0xc3cb592ec3802234c119aaf60bfa4fa45f9faf23cf28687d2708a1e60a408856) | ✅ |
| ENS-H8 | List accounts with signed consent | ENSIP-28 `accounts` and one EIP-712 consent per account, self-verified | [check consents](https://sepolia.etherscan.io/tx/0xffff512ff3870d735b429e70b770eed97a9db9c5b07bd342d5ad1b5e10ced894) | ✅ |
| ENS-H9 | Declare preferred assets and chains | ENSIP-31 payment preference plus `addr(60)` and `addr(3030)` | [notary payment-preference](https://sepolia.etherscan.io/tx/0x2d4690903b8c62638c358f87f554500e963d023c3b05807c6bfd09b2aa8ae2f6) | ✅ |

## Beyond the rows
- **Key succession in ENS:** `pq.next` is a hash commitment only the owner sets; the guard may reveal a key set only if it matches. The real phone's generation-1 commitment equals `pq.next` of `key.bunkerdesk.eth` ([check](https://sepolia.app.ens.domains/key.bunkerdesk.eth)). In the drill the guard revealed generation 1 ([reveal](https://sepolia.etherscan.io/tx/0x55a87349d018fe93315eb524843175694b0bedf3eb0297dab3a2443236dce3c8)) and the owner committed generation 2 ([commit](https://sepolia.etherscan.io/tx/0x9f468f7b1c329264dfc1b2560d099256a99aba3d96a4a27eaebf53ba090f5e9d)).
- **Drill:** an attacker with the stolen `watch` key tried `setAddress` and got `EACUnauthorizedAccountRoles` ([tx](https://sepolia.etherscan.io/tx/0x4b6f7ffb4357a6b36ca12bf7e0ca6ac5011493a94b799d528a1c41a3c35a1a27)); at level 3 the guard set `pq.status` to `evacuating` ([tx](https://sepolia.etherscan.io/tx/0xa4e9efba9368c5c32f194989217c101dda1abf077b3177a2afbc43a507335992)).
- **Outside agent:** our desk read an outside auditor's endpoint from `auditor.mysteryshopper-x402.eth` and paid its report ([tx](https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915)).

## Honest limits
- EAC gates record edits, not spending. Spending is gated by Hedera schedules and Bloxchain.
- Sepolia only; mainnet is the owner's call.
- ENSIP-31 / ERC-7930 for Hedera (chain 296) and `addr(3030)` as the 20-byte EVM alias are our reading of the standards `[VERIFY]` (FEEDBACK E6, E7).
- The Bloxchain vault is linked by text record (`vault.base`, written after the vault address was set), because BasicAccount has no ERC-1271.
- The test customer is a labelled TEST CUSTOMER with its own PQ keys; it is not revenue.
