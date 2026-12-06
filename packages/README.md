# packages

Shared TypeScript, imported by `apps/web`, `apps/worker` and `scripts/`. Each package has its own README.

| Package | What it holds |
|---|---|
| [`core`](core/) | Pure logic, no network: post-quantum envelopes, grading, threat score, policy |
| [`hedera`](hedera/) | Accounts, HCS, schedules, mirror client, x402 seller and buyer, DeFi, identity |
| [`ens`](ens/) | Resolve, records, EAC roles, fleet lifecycle, ERC-8004, consents |
| [`bloxchain`](bloxchain/) | The vault fleet, roles, requests, meta-transactions, lockdown |
| [`agents`](agents/) | The four agents (watch, desk, cfo, guard), the LLM client, the runtime graphs |
| [`db`](db/) | Drizzle schema and client (Neon Postgres) |

Dependency direction: `core` has no dependencies on the others; `hedera`, `ens` and `bloxchain` depend on `core`; `agents` depends on all of them; `db` stands alone.
