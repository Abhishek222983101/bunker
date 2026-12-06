# scripts

Run with `pnpm tsx <file>`. Owner-run scripts read keys by file path and never print them.

| Folder | What is inside |
|---|---|
| `setup/` | One-time setup: accounts, topics, vault, ENS names and records, Bloxchain fleet, PQ keys |
| `demo/` | Things you run on camera: `drill-run.ts`, `drill-attacker.ts`, `cold-agent.ts`, `outside-buyer.ts`, ceremony runs |
| `bloxchain/`, `ens/` | Proof scripts that produce on-chain evidence |
| `ops/` | `doctor.ts` (on-chain footprint), `proofs-sync.ts`, `env-push.ts` |
| `lib/` | Shared helpers |

Common commands: `pnpm doctor` · `pnpm proofs:sync` · `pnpm cold-agent check.bunkerdesk.eth` · `pnpm blox:proofs`.
