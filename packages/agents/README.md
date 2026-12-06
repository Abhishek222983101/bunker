# @bunker/agents

The four agents and the runtime that runs them.

| Folder | Agent | Job |
|---|---|---|
| `watch/` | watch | Feeds, classification, score, signed level on HCS and ENS |
| `desk/` | desk | Check, Notary and Threat; books; adaptive prices |
| `cfo/` | cfo | Snapshot, propose, clip by policy, act, score |
| `guard/` | guard | Rotation, exits, lockdown, drills. No LLM |
| `runtime/` | all | One graph per agent: observe, reason, policy gate, act, record |
| `llm/`, `market/`, `alert/` | | Inference over x402, pricing, the owner call |

Entry point: `src/index.ts`. Prompts are versioned in `prompts/`.
