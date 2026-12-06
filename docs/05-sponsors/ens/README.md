# ENS: how Bunker uses ENSv2

Prize: "Best Integration of AI Agents with ENSv2" (ETHGlobal Agentic Markets).
Network: Sepolia ENSv2. Mainnet is a bonus (ENS-X1).
Parent name: placeholder `bunkerdesk.eth` (available, 1 year = 8.000021 MockUSDC, `[OBSERVED 6 Dec]`), picked in phase E1. It is the only name in config. Everything else resolves live.

Status legend: ⬜ not started, ⏳ waiting for proof, ✅ proven, ❌ failed.
Nothing below is proven yet. Every proof slot is `⏳`.

Companion files:
- `INTEGRATION.md`: code-level steps for the build agent.
- `FEEDBACK.md`: friction we hit and what worked.
- `DRAFT-ENSIP-PQ-SUCCESSION.md`: our draft ENSIP for the `pq.*` records.

Canonical design: `docs/02-architecture/DESIGN-KERNEL.md`. If this page disagrees, the kernel wins.

## 1. Why ENS

Bunker sells Check, Notary and Threat to other agents over x402 on Hedera. Bunker's own agents move money when a quantum break gets likely. Without ENS, three things break.

| What breaks | Why | What ENS gives |
|---|---|---|
| No discovery | A buyer agent has only a name or nothing. There is no neutral place to find the MCP and A2A endpoints, the price, or the payment asset | ENSIP-26 `agent-context` and `agent-endpoint[...]`, read live from chain |
| No verifiable key succession | Bunker's PQ keys will rotate. A buyer cannot tell a real rotation from a takeover. Pre-rotation needs a public commitment made while things are calm, on a neutral ledger | `pq.next` (hash commitment, owner-only) and `pq.key` (current keys). A revealed key set is valid only if it hashes to the previous `pq.next` |
| No delegated, scoped record rights | `watch` must write the threat level. `guard` must write `pq.status`. Neither may touch `addr` or `pq.next`. A shared admin key means one stolen agent can redirect payments | Enhanced Access Control (EAC) roles per text key, on a per-agent resolver. A forbidden edit reverts with `EACUnauthorizedAccountRoles` |

ENS also holds the fleet. Each agent is a subname with its own owner, resolver and roles. The orchestrator spawns, prunes and regrows names.

Safety rule from the kernel: agents can pull the alarm, never pick the exit. ENS carries the committed part (`pq.next`) and the alarm (`threat.level`, `pq.status`). It never carries a destination an agent can choose.

What EAC does not do: it gates record edits. It does not gate spending. Spending is gated by Hedera schedules and Bloxchain.

## 2. What we use

Code lives in `packages/ens/src/`. File names are the plan. The build agent may rename; update this table when it does.

| Primitive | What for | Code path | Proof slot |
|---|---|---|---|
| ETHRegistrar (commit, reveal) | Register the parent name with MockUSDC | `register.ts` | ⏳ PROOF:ENS-Q2 |
| Universal Resolver (proxy) | Every read, for every name | `resolve.ts` | ⏳ PROOF:ENS-Q3 |
| UserRegistry (via VerifiableFactory) | Subtree for the fleet | `registry.ts` | ⏳ PROOF:ENS-H2 |
| `createSubname` with `roleBitmap` | Spawn an agent name | `fleet.ts` | ⏳ PROOF:ENS-H2 |
| `ROLE_UNREGISTER` | Prune a name | `fleet.ts` | ⏳ PROOF:ENS-H3 |
| PermissionedResolver, one per agent | Per-agent record rights | `resolver.ts` | ⏳ PROOF:ENS-H4 |
| EAC `grantSetterRoles` on text-key resources (`grantRoles` is disabled on PermissionedResolver) | Delegate one key to one agent | `eac.ts` | ⏳ PROOF:ENS-H4 |
| Owner-granted backup watcher | the owner grants a backup watcher the `threat.level` setter role directly | `eac.ts` | ⏳ PROOF:ENS-H5 |
| ENSIP-26 text records | MCP, A2A and web endpoints, context | `ensip26.ts` | ⏳ PROOF:ENS-H6 |
| ENSIP-25 + ERC-8004 + ERC-7930 | Two-way name-to-registry link | `erc7930.ts`, `ensip25.ts` | ⏳ PROOF:ENS-H7 |
| ENSIP-28 data records + EIP-712 consent | Accounts the agent operates | `ensip28.ts` | ⏳ PROOF:ENS-H8 |
| ENSIP-31 data record | Payment preference | `ensip31.ts` | ⏳ PROOF:ENS-H9 |
| ENSIP-24 data records (`setData`, `data()`) | Carrier for ENSIP-28 and ENSIP-31 | `data.ts` | ⏳ PROOF:ENS-H8 |
| `addr(60)`, `addr(3030)` | Pay address on EVM and Hedera | `records.ts` | ⏳ PROOF:ENS-H1 |
| Custom `pq.*` and `threat.level` text records | Key succession and alarm | `pq.ts`, `records.ts` | ⏳ PROOF:ENS-H1 |
| ens-cli (`--mcp`) | Agent-facing helper, calldata only | `scripts/setup/ens-*.sh` | ⏳ PROOF:ENS-H6 |

## 3. Requirements and how we meet them

Requirement text is copied from the official prize text (`research/sources/ethglobal-prizes-ens.md`) as used in `SPONSOR-MATRIX.md` §4.

| ID | Requirement (verbatim) | How | Code path | Proof slot |
|---|---|---|---|---|
| ENS-Q1 | "It should be obvious how ENS improves your agent's identity or discoverability, not just a cosmetic add-on." | ENS is how buyers find, verify and pay Bunker. It is also where `pq.next` lives. The cold-agent script starts from the name only | `packages/ens/src/resolve.ts`, `scripts/demo/cold-agent.ts` | ⏳ PROOF:ENS-Q1 |
| ENS-Q2 | "Your agents' names must be registered on Sepolia or Mainnet and resolve, with bonus points for Mainnet." | Parent on Sepolia ENSv2. Subnames `watch`, `check`, `notary`, `cfo`, `guard`, `key`. Resolve through the Universal Resolver | `packages/ens/src/register.ts`, `registry.ts` | ⏳ PROOF:ENS-Q2 |
| ENS-X1 | "bonus points for Mainnet" (matrix row: Bonus: Mainnet) | Register the parent on mainnet too and point it at the same records. Owner decision. Costs real USDC and gas | `packages/ens/src/register.ts` (chain param) | ⏳ PROOF:ENS-X1 |
| ENS-Q3 | "Demo must be functional (no hard-coded values)." | Config holds only the parent name. Addresses, endpoints, keys, prices and preferences are read live on every load | `packages/ens/src/resolve.ts`, `apps/web` name page | ⏳ PROOF:ENS-Q3 |
| ENS-Q4 | "Submit with a link to a working live demo, as a video alone won't qualify." | Deployed web app. A judge resolves, inspects and runs a free Check with none of our keys. Needs owner OK to deploy | `apps/web` | ⏳ PROOF:ENS-Q4 |
| ENS-H1 | "a name others can find, verify, and pay" | Find: ENSIP-26. Verify: ENSIP-25, ENSIP-28, `pq.*`. Pay: ENSIP-31 plus `addr(3030)` | `packages/ens/src/resolve.ts` | ⏳ PROOF:ENS-H1 |
| ENS-H2 | "Manage your agent fleet as a subtree of your namespace: spawn new agents under it" | UserRegistry under the parent. The orchestrator holds `ROLE_REGISTRAR` and calls `createSubname` | `packages/ens/src/registry.ts`, `fleet.ts` | ⏳ PROOF:ENS-H2 |
| ENS-H3 | "or let an evolutionary loop prune the weak ones and regrow the fleet" | A `watch-<customer>` subname is spawned when an outside agent buys the Watchlist and pruned (`ROLE_UNREGISTER`) when it expires. (The old "no outside buyer for N hours" trigger would never fire.) A drill-compromised identity is regrown from `pq.next` | `packages/ens/src/fleet.ts` | ⏳ PROOF:ENS-H3 |
| ENS-H4 | "Use Enhanced Access Control to delegate the rights to edit specific records of your name to an agent" | `watch`: `threat.level` only. `guard`: `pq.status` and `pq.key` only. Own resolver per agent. Editing `addr` reverts with `EACUnauthorizedAccountRoles` | `packages/ens/src/eac.ts`, `scripts/demo/forbidden-edit.ts` | ⏳ PROOF:ENS-H4 |
| ENS-H5 | "or let agents share them with each other" | the owner grants a backup watcher the same `threat.level` setter right with `grantSetterRoles`. The backup writes while the primary is down. "Watch passes its role on" is unworkable without root admin, so it was dropped | `packages/ens/src/eac.ts` | ⏳ PROOF:ENS-H5 |
| ENS-H6 | "Publish what an agent does and how to reach it over MCP or A2A" | `agent-context`, `agent-endpoint[mcp]` (check, threat, notary), `agent-endpoint[a2a]` (agent card), `agent-endpoint[web]` | `packages/ens/src/ensip26.ts` | ⏳ PROOF:ENS-H6 |
| ENS-H7 | "link its name to its entry in an onchain agent registry" | `agent-registration[<ERC-7930 registry>][<agentId>]` = `"1"`, pointing at ERC-8004 on Hedera testnet. Sepolia is the fallback. The app checks both directions | `packages/ens/src/erc7930.ts`, `ensip25.ts` | ⏳ PROOF:ENS-H7 |
| ENS-H8 | "list the accounts it operates with each account's signed consent" | `accounts[<chainId>]` plus an EIP-712 consent per account. The Bloxchain vault is a contract: listed only if it answers ERC-1271 [UNVERIFIED], else FEEDBACK says so | `packages/ens/src/ensip28.ts` | ⏳ PROOF:ENS-H8 |
| ENS-H9 | "declare which assets and chains it prefers to be paid in" | `payment-preference`: USDC on Hedera, then HBAR, then USDC on Base Sepolia. Our buyer client reads it before paying. Hedera encoding is [VERIFY] | `packages/ens/src/ensip31.ts` | ⏳ PROOF:ENS-H9 |

## 4. The cold-agent walkthrough

A buyer agent knows one string: `check.bunkerdesk.eth` (placeholder parent). It has no keys of ours, no URLs, no addresses.

1. **Resolve.** Call the Universal Resolver proxy `0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe` with the DNS-encoded name. It finds the registry, the resolver and the records. Nothing else is hard-coded.
2. **Read ENSIP-26.** Read `agent-context`. If empty, stop: no agent. Then read `agent-endpoint[mcp]`, `[a2a]`, `[web]`.
3. **Verify ENSIP-25, both ways.**
   - Name to registry: read `agent-registration[<ERC-7930>][<agentId>]`. Non-empty means the name claims the entry.
   - Registry to name: read the ERC-8004 entry's `agentURI` JSON and find `services` with `name: "ENS"` and the same name.
   - Both must agree.
4. **Verify ENSIP-28 consents.** For each listed account, read the consent data record, rebuild the EIP-712 message, check the signature (ecrecover, or ERC-1271 for contracts), check `expiresAt`.
5. **Check `pq.key` against the `pq.next` history.** Read `pq.key`. Walk the `TextUpdated` logs for `pq.next` and `pq.key`. The current key set must hash to the `pq.next` that was live before it was revealed. Also read `pq.status`.
6. **Read ENSIP-31.** Read `payment-preference`. Pick the first asset and chain the buyer can pay. Read `addr(3030)` for Hedera, or `addr(60)` for EVM.
7. **Pay with x402 on Hedera.** Call `GET /api/x402/check?target=...` from the endpoint found in step 2. Pay USDC `0.0.429274` through the Blocky402 facilitator. Receive the signed report.

```mermaid
sequenceDiagram
    participant C as Cold agent
    participant UR as Universal Resolver
    participant R as Agent resolver
    participant ID as ERC-8004 registry
    participant D as Bunker desk (x402)
    C->>UR: resolve(check.parent, text/data/addr)
    UR->>R: records
    R-->>C: agent-context, endpoints
    C->>ID: read agentURI for agentId
    ID-->>C: services includes ENS name
    C->>UR: text agent-registration[7930][id]
    UR-->>C: "1" (two-way link ok)
    C->>UR: data accounts[...] + consents
    C->>C: verify EIP-712 / ERC-1271
    C->>UR: text pq.key, pq.next, pq.status
    C->>R: TextUpdated logs for pq.next
    C->>C: hash(pq.key set) == previous pq.next
    C->>UR: data payment-preference, addr(3030)
    C->>D: GET /api/x402/check
    D-->>C: 402 with price
    C->>D: pay USDC on hedera:testnet
    D-->>C: signed report
```

## 5. Records per agent

Values are examples. `<...>` is filled live at build time. Nothing here is a real value yet.

| Record | Standard | Example value | Writer |
|---|---|---|---|
| `agent-context` | ENSIP-26 | `"Bunker desk: quantum-exposure Check, Notary, Threat. Paid over x402 on Hedera."` | owner |
| `agent-endpoint[mcp]` | ENSIP-26 | `https://<live-host>/api/mcp` | owner |
| `agent-endpoint[a2a]` | ENSIP-26 | `https://<live-host>/.well-known/agent-card.json` | owner |
| `agent-endpoint[web]` | ENSIP-26 | `https://<live-host>/` | owner |
| `agent-registration[<ERC-7930 of 0x8004A818...BD9e on Hedera 296>][<agentId>]` | ENSIP-25 | `1` | owner |
| `accounts[296]` (data) | ENSIP-28 | `abi.encode(address)` of the agent's EVM alias on Hedera | owner |
| `accounts[296][<0xlowercaseaddr>]` (data) | ENSIP-28 | `abi.encode(uint256 expiresAt, bytes signature)` | owner |
| `payment-preference` (data) | ENSIP-31 | USDC Hedera, HBAR Hedera, USDC Base Sepolia [VERIFY] | owner |
| `addr(60)` | ENSIP-9 | `<agent EVM address>` | owner |
| `addr(3030)` | ENSIP-9 | `<Hedera account, encoding VERIFY>` | owner |
| `pq.alg` | draft ENSIP | `ml-dsa-65+slh-dsa-sha2-128s` | owner |
| `pq.key` | draft ENSIP | `sha256:<hex64>;url=https://<live-host>/pq/<agent>.json` | guard |
| `pq.next` | draft ENSIP | `sha256:<hex64>` | owner only |
| `pq.status` | draft ENSIP | `ok` (also `rotating`, `evacuating`, `succeeded`, `compromised`) | guard |
| `threat.level` | custom | `0` (to `3`; `drill` runs add `drill: true` in the HCS message, not here [VERIFY]) | watch |

Per-agent notes:

| Name | Hedera account | Specifics |
|---|---|---|
| `check.<parent>`, `notary.<parent>` | `desk` | Endpoints for the paid routes. `payTo` for all revenue |
| `watch.<parent>` | `watch` | Writes `threat.level` |
| `cfo.<parent>` | `cfo` | Own records; endpoint is its decision feed |
| `guard.<parent>` | `guard` | Writes `pq.status`, `pq.key` |
| `key.<parent>` | none (phone) | Public `pq.key` and `pq.next` for the human Bunker Key. Owner-only edits |

## 6. EAC matrix

Resolver roles come from `research/sponsors/ens.md` §3. The roles are `ROLE_SET_TEXT` (`1<<4`) per text key, `ROLE_SET_DATA` (`1<<24`) per data key, `ROLE_SET_ADDRESS` (`1<<0`) per coin type.

| Record | owner | watch | guard | orchestrator | anyone else |
|---|---|---|---|---|---|
| `threat.level` | write | write | revert | revert | revert |
| `pq.status` | write | revert | write | revert | revert |
| `pq.key` | write | revert | write | revert | revert |
| `pq.next` | write | revert | revert | revert | revert |
| `pq.alg` | write | revert | revert | revert | revert |
| `addr(60)`, `addr(3030)` | write | revert | revert | revert | revert |
| `payment-preference` (data) | write | revert | revert | revert | revert |
| `accounts[...]` (data) | write | revert | revert | revert | revert |
| `agent-*` text | write | revert | revert | revert | revert |
| Registry: `createSubname` | write | revert | revert | `ROLE_REGISTRAR` | revert |
| Registry: unregister | write | revert | revert | `ROLE_UNREGISTER` | revert |

- "revert" means the transaction reverts with `EACUnauthorizedAccountRoles`.
- Each agent has its own resolver. So `watch` holds `threat.level` on `watch.<parent>`'s resolver only, and holds nothing on `guard.<parent>`'s resolver.
- The revert is the proof. See `INTEGRATION.md` §9 for how to land it on-chain.

## 7. Fleet lifecycle

| Step | Who | Call | What changes |
|---|---|---|---|
| Spawn (on a Watchlist purchase) | orchestrator (`ROLE_REGISTRAR`) | deploy resolver, `createSubname`, grants, records | New name resolves with all records |
| Prune | orchestrator (`ROLE_UNREGISTER`) | unregister | Name stops resolving. Old resolver keeps its records, but no name points at it |
| Regrow (weak service) | orchestrator | spawn again with a new offer or price | New name or same label with new records |
| Regrow (compromised) | orchestrator, owner-committed `pq.next` | unregister, `createSubname`, restore records from the committed set | Name returns with the new key set. `pq.key` equals the old `pq.next` preimage hash |

Rule: the orchestrator never invents a successor key. It restores exactly the set the owner committed in `pq.next`.

```mermaid
stateDiagram-v2
    [*] --> active: spawn (createSubname + records)
    active --> winding_down: Watchlist subscription expires
    winding_down --> pruned: ROLE_UNREGISTER
    winding_down --> active: buyer returns
    pruned --> active: regrow with new offer
    active --> compromised: drill or break (pq.status = compromised)
    compromised --> pruned: unregister
    pruned --> regrown: createSubname, restore from committed pq.next
    regrown --> active: pq.key = revealed set, new pq.next committed by owner
```

## 8. Judge's 60-second check

No keys needed. Replace `<parent>` with the name shown on the live demo page.

| Seconds | Do | Expect |
|---|---|---|
| 0–10 | Open the live URL, type `check.<parent>` | Name resolves. Records show up. Network tab shows reads to a Sepolia RPC |
| 10–20 | Read the endpoints panel | MCP, A2A, web URLs. Click the MCP link; it answers |
| 20–30 | Read the registry badge | "registry ✓" from a two-way ENSIP-25 check |
| 30–40 | Read the accounts panel | Each account has a signature check mark |
| 40–50 | Read the `pq` panel | `pq.key` hashes to the earlier `pq.next`. Status shows |
| 50–60 | Click "free Check" on any target | A grade returns without any key of ours |

Also open the proof table: spawn tx, allowed write tx, and the reverted forbidden-edit tx (`EACUnauthorizedAccountRoles`). Links go in the table below once proven.

| Proof | Link |
|---|---|
| Parent registration tx | ⏳ PROOF:ENS-Q2 |
| Spawn tx | ⏳ PROOF:ENS-H2 |
| Allowed write tx and forbidden-edit revert tx | ⏳ PROOF:ENS-H4 |
| Prune and regrow txs | ⏳ PROOF:ENS-H3 |
