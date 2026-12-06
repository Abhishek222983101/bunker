# ENS: architecture

How Bunker uses ENSv2 end to end. Canonical design: `docs/02-architecture/DESIGN-KERNEL.md` (ENS section). Decisions: `docs/04-build/DECISIONS.md`.

## The idea
Bunker's agents need a name others can find, verify and pay. ENS carries three things: **discovery** (endpoints), **verifiable key succession** (`pq.next` / `pq.key`) and **scoped record rights** (EAC). It never carries a destination an agent can choose (D16). EAC gates record edits, not spending.

```mermaid
flowchart TB
  OWN[Owner wallet 0x2D16...9e41] --> PARENT[bunkerdesk.eth<br/>Sepolia ENSv2]
  PARENT -->|subregistry| UR[UserRegistry<br/>0x8114...243e]
  GRD[guard key<br/>orchestrator ROLE_REGISTRAR + UNREGISTER] --> UR
  UR --> W[watch.bunkerdesk.eth]
  UR --> C[check.bunkerdesk.eth]
  UR --> N[notary.bunkerdesk.eth]
  UR --> F[cfo.bunkerdesk.eth]
  UR --> G[guard.bunkerdesk.eth]
  UR --> K[key.bunkerdesk.eth<br/>human Bunker Key]
  UR --> T[watch-testcustomer<br/>labelled test customer]
  W --- RW[PermissionedResolver<br/>EAC: threat.level for watch]
  C --- RC[PermissionedResolver shared by check + notary]
  G --- RG[PermissionedResolver<br/>EAC: pq.status, pq.key for guard]
  subgraph Records on each name
    R1[ENSIP-26 agent-context, agent-endpoint]
    R2[ENSIP-25 agent-registration to ERC-8004]
    R3[ENSIP-28 accounts + EIP-712 consent]
    R4[ENSIP-31 payment-preference, addr 60 and 3030]
    R5[pq.alg, pq.key, pq.next, pq.status, threat.level]
  end
  C -. agent-registration .-> REG[ERC-8004 registry on Hedera 296<br/>0x8004A818...BD9e]
  REG -. agentURI services name ENS .-> C
  COLD[Cold agent: knows only the name] --> C
  COLD --> HEDERA[x402 Check on Hedera: payTo = addr 3030]
```

## Components
| Part | What | ID or address |
|---|---|---|
| Parent name | `bunkerdesk.eth`, registered with a real resolver in the commitment (fee 8.000021 MockUSDC) | [register tx](https://sepolia.etherscan.io/tx/0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b) |
| Owner resolver | PermissionedResolver for the parent | [tx](https://sepolia.etherscan.io/tx/0x30d42104887477fd06fd5d3d836beec5a3fdf5487919b7b994f89918e28a22d7) |
| UserRegistry | The fleet subtree | `0x8114D57F09a6F4a3eDe59a0067DCb1c5410B243e` ([deploy](https://sepolia.etherscan.io/tx/0x968066aa82e0c0b2c65333349adf26e60e447b6d0b9aa5ee17956ff06e344663), [setSubregistry](https://sepolia.etherscan.io/tx/0xfc81b5576929af4e7174cfa51e8b11923f38c3b8a0c040bac13c5ac276e0f09a)) |
| Orchestrator | The guard's Sepolia key holds `ROLE_REGISTRAR` and `ROLE_UNREGISTER` | [roles tx](https://sepolia.etherscan.io/tx/0xa1a89c358558973caca3bc756006b67167b21ea804c1eb5ad2579c8e2fc10482) |
| Resolver: watch | per-agent PermissionedResolver | `0x04882885b55907697bE319Eab4f28E470F333D65` |
| Resolver: check and notary | shared (the desk) | `0xC0b6B0f4A1c187AEC338c46A227aD26DcFFA5eFb` |
| Resolver: cfo | per-agent | `0xc707515E377AC29F93ad9248A48C453a40238202` |
| Resolver: guard | per-agent | `0xAFEd29fC33716cbCDDc5c1Bf39f52d3108a9F470` |
| Resolver: key | per-agent | `0x340ce7e901Cd3E3571E630021b73A81657dB6E4B` |
| Agent Sepolia keys (public addresses) | desk `0x389faC80ABA0e28095D3c64aF75936A6829D039B`, watch `0x5427BD5E487d8BF920BF78C4e86B1fcbf309993D`, cfo `0x8D686c08C56FE29332E1e573E6cf33C99D94c48f`, guard `0x4042757d62672A0Da0D2EfF4679f3ED8Bf6fe8E8`, watch-backup `0x9A17070230543Af8BA1bd653c6Ea0717BaD6049e` | encrypted in `agent_keys` (chain `sepolia`) |
| ERC-8004 registry | Hedera testnet (chain 296), `0.0.7919997`; agentIds: check/desk 501 (notary reuses it), watch 502, cfo 503, guard 504; each registered by its own Hedera key through hashio | `0x8004A818BFB912233c491871b3d84c89A494BD9e` |
| Universal Resolver proxy | All reads | `0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe` |
| ETHRegistrar / MockUSDC | Registration | `0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3` / `0x240b0316df57887dbbe58b586508b19e633a14aa` |
| HCS-11 profile | desk, second identity path (account memo `hcs-11:hcs://1/0.0.11758424`) | [topic 0.0.11758424](https://hashscan.io/testnet/topic/0.0.11758424) |

## Records per name
| Record | Standard | Writer (EAC) |
|---|---|---|
| `agent-context`, `agent-endpoint[mcp\|a2a\|web]` | ENSIP-26 | owner |
| `agent-registration[<ERC-7930 of registry on 296>][<agentId>]` = `1` | ENSIP-25 | owner |
| `accounts-chains`, `accounts[11155111]`, `accounts[296]` plus one EIP-712 consent per account (expiry one year) | ENSIP-28 | owner |
| `payment-preference` (USDC on Hedera, HBAR, USDC on Base Sepolia) | ENSIP-31 | owner |
| `addr(60)`, `addr(3030)` (20-byte EVM alias of the agent's Hedera ECDSA key) | address records | owner |
| `pq.alg`, `pq.next` | draft ENSIP | owner only |
| `pq.key`, `pq.status` | draft ENSIP | guard |
| `threat.level` | custom | watch (and `watch-backup` by owner grant) |

ERC-7930 for the registry on chain 296: `0x00010000020128148004a818bfb912233c491871b3d84c89a494bd9e` (visible in the ENSIP-25 key, for example [on check](https://sepolia.etherscan.io/tx/0xc3cb592ec3802234c119aaf60bfa4fa45f9faf23cf28687d2708a1e60a408856)).

## EAC matrix (read back with `hasRoles`)
| Record | owner | watch | guard | orchestrator | anyone else |
|---|---|---|---|---|---|
| `threat.level` | write | write | revert | revert | revert |
| `pq.status`, `pq.key` | write | revert | write | revert | revert |
| `pq.next`, `pq.alg`, `addr`, `payment-preference`, `accounts`, `agent-*` | write | revert | revert | revert | revert |
| Registry `createSubname` / unregister | write | revert | revert | `ROLE_REGISTRAR` / `ROLE_UNREGISTER` | revert |

"Revert" is `EACUnauthorizedAccountRoles`. Resource encoding for a text key is `keccak256(stringToHex(key))` (confirmed by `hasRoles` read-back, V-ENS-1).

## Cold-agent walk (`pnpm cold-agent check.bunkerdesk.eth`)
```mermaid
sequenceDiagram
  participant C as Cold agent
  participant UR as Universal Resolver
  participant ID as ERC-8004 (Hedera 296)
  participant D as Bunker desk (x402)
  C->>UR: resolve name: agent-context, endpoints
  C->>ID: agentURI services include the ENS name
  C->>UR: text agent-registration[7930][id]
  C->>UR: accounts + consents, verify EIP-712
  C->>UR: pq.key, pq.next, pq.status, history logs
  C->>UR: payment-preference, addr(3030)
  C->>D: GET /api/x402/check (402, payTo equals addr 3030 via mirror)
```
Steps 1 to 2 and 4 to 8 passed live first; step 3 (registry to name) needed the web deploy and passes now (BUILD-LOG 6 Dec 13:30: the cold agent passes live). The paid step is not run in tests (no-paid-calls rule).

## Fleet lifecycle (labelled test customer)
spawn (guard key, `ROLE_REGISTRAR`) → records via `initialize(grants, calls)` on a fresh resolver → prune (`ROLE_UNREGISTER`) → regrow on a fresh resolver after the revealed key set matched the committed `pq.next`. The orchestrator never holds a setter role and never writes `pq.next` (D31, D32).

## Why these choices
| Choice | Why | Link |
|---|---|---|
| One resolver per agent | Resolver roles cannot be scoped per name (check and notary share the desk's) | FEEDBACK E3, D32 |
| `grantSetterRoles` and owner-granted backup | `grantRoles` reverts `EACCannotGrantRoles` on PermissionedResolver; passing a role on needs root admin | D32 |
| Fleet driven by the Watchlist, not "no buyer for N hours" | The old trigger would never fire | D31 |
| Vault linked by text record | No ERC-1271 on BasicAccount | D20 |
| `pq.key` and `pq.next` use `pqCommitment` (sha256 over ML-DSA-65 pk then SLH-DSA-128s pk) | The phone already used it; the draft's node-bound preimage can't be recomputed without the phone. Cost: a commitment is replayable across names (draft rule 5) | lane note |
| `addr(3030)` is the 20-byte EVM alias | No ENSIP defines a Hedera byte format; the cold agent maps it to `0.0.N` through the mirror and checks it equals the 402 `payTo` | FEEDBACK E6 |
| History reads use a gateway that allows `eth_getLogs` | Free Alchemy caps logs at 10 blocks; publicnode prunes | FEEDBACK E5 |
