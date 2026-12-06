# Architecture

Four agents and one offline phone, on three chains.

![System overview](/diagrams/01-system.svg)

## The loop

```ascii
Watch --level--> Guard --fires exits--> Hedera / ENS / Bloxchain
  |                ^                              ^
  | sells /threat  | approvals (QR)               | CFO moves money (DeFi)
  v                |                              |
Buyers <-- Check / Notary (x402) -- desk -- earns USDC -- pays inference (x402)
```

## The cast

| Agent | ENS name | Role | Uses an LLM |
|---|---|---|---|
| desk | `check.` and `notary.bunkerdesk.eth` | Sells Check, Notary and Threat over x402. Its account is `payTo` for all revenue | Only for the plain-words summary on a paid Check |
| watch | `watch.bunkerdesk.eth` | Reads the evidence, scores the level, signs it, posts it to HCS and ENS | Yes, to classify items |
| cfo | `cfo.bunkerdesk.eth` | DeFi decisions on SaucerSwap V2 and Bonzo, posted to HCS | Yes, fills a fixed decision form. Rules can veto |
| guard | `guard.bunkerdesk.eth` | Rotates keys, fires exits, locks down vaults, sets `pq.status` | No. Deliberately LLM-free |
| Bunker Key | `key.bunkerdesk.eth` | The offline phone that approves ceremonies | No |

> [!NOTE] The guard has no LLM on purpose. The agent that can fire exits should not be steerable by text.

## How it runs

- **App and API.** Next.js 16 on Vercel: the site, the x402 routes, the read routes and the MCP server. Neon Postgres holds keys (encrypted), runs and the books.
- **Agent runtime.** A worker on Railway runs one graph per agent: observe, reason, policy gate, act, record. It polls the Hedera mirror node every 3 seconds, so agents wake on payments, HCS messages and schedule changes.
- **Policy gate.** Agent Kit policies refuse a transfer to a destination that is not a committed exit before the transaction is signed.

:proof[Worker health](https://bunker-worker-production.up.railway.app/healthz) :proof[Live status](/status) :proof[Agents](/agents)

## The three chains

| Chain | What lives there |
|---|---|
| Hedera testnet | Accounts, x402 payments, five HCS topics, the 2-of-2 vault, sealed accounts, schedules |
| ENS Sepolia (ENSv2) | One name and one resolver per agent, EAC roles, `pq.*` records, ERC-8004 links |
| Base Sepolia | Two Bloxchain vaults with split roles and a review path |

## More diagrams

![Pre-committed exits](/diagrams/02-pre-committed-exits.svg)

![Threat level to action](/diagrams/04-threat-to-action.svg)

![The ceremony](/diagrams/03-ceremony.svg)

![Money flow](/diagrams/05-money-flow.svg)

## Repo map

```ascii
bunker/
├─ AGENTS.md        rules and reading order for coding agents
├─ apps/web/        Next.js 16: site, /docs, x402 routes, read API, MCP, the Bunker Key
├─ apps/worker/     always-on agent runtime (Railway)
├─ packages/        core · hedera · ens · bloxchain · agents · db
├─ scripts/         setup/ demo/ ops/ and proof scripts
└─ docs/            01-product … 07-submission, each folder has a README catalog
```

Each folder's `README.md` says what is inside, the entry point and the commands. An agent with no memory can orient from `AGENTS.md`, `docs/state.json` and those READMEs.

:proof[Repository](https://github.com/Abhishek222983101/bunker)
