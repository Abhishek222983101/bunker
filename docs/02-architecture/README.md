# 02-architecture: How it works

| File | What it holds |
|---|---|
| [`DESIGN-KERNEL.md`](DESIGN-KERNEL.md) | Canonical names, IDs, addresses, prices and rules. Wins on names |
| [`SYSTEM-ARCHITECTURE.md`](SYSTEM-ARCHITECTURE.md) | The full design: modules, API, data, flows, states, security, costs |
| [`diagrams/`](diagrams/) | 17 Mermaid sources (context, containers, sequences, states, ER) |
| [`visuals/`](visuals/) | Rendered diagrams (.svg + .html) |
| [`llms.txt`](llms.txt) | The agent-readable service description the app serves at /llms.txt |

**Rule:** Read the section your task touches. Behaviour changes update SYSTEM-ARCHITECTURE in the same commit.
