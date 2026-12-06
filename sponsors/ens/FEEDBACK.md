# ENS feedback from building Bunker

For the ENS team and the ETHGlobal "explain how you used the tools and give feedback" rule. Written 6 Dec 2026 from the live build on Sepolia ENSv2. Raw timeline: [`SESSION-LOG.md`](SESSION-LOG.md). Lane notes: `docs/04-build/lanes/ens.md`.

- Severity: **high** blocks or silently breaks a build, **medium** costs hours, **low** is a papercut.
- Evidence is a transaction, a file or a decision ID. "Not re-tested" means we carried it from pre-build research and the build did not exercise it.

## Issues found in the build
| # | Severity | What happened | Repro | Workaround | Suggested fix | Evidence |
|---|---|---|---|---|---|---|
| E1 | Medium | `grantRoles` reverts `EACCannotGrantRoles` on a PermissionedResolver. An agent cannot pass its role on; that needs root admin. Our "watch passes its role on" row (ENS-H5) was unworkable | Call `grantRoles` from the role holder | The owner grants the backup watcher with `grantSetterRoles(bytes setter, address account)`. ENS-H5 was re-defined this way (D32) | Say so on the resolver page; let a holder re-delegate within its own scope | D32; [owner grants](https://sepolia.etherscan.io/tx/0xfd2d63a51be3a2b34da36eca6dd5df769396bc1d50e6eb6fe47bd73b86b6e07f), [backup writes](https://sepolia.etherscan.io/tx/0x4a22b5256a8cf5db7a22f9065869e81f6c0cf658ab52b89a4518ca5d93191f3f) |
| E2 | Medium | The resource encoding for a text key is not stated. A wrong encoding grants a role on a resource nobody reads, and the agent write then reverts with no hint | Grant `ROLE_SET_TEXT` for a key, read back `hasRoles` | Resource = `keccak256(stringToHex(key))`, confirmed by read-back: true for `threat.level`, false for `pq.next` and cross-agent keys (V-ENS-1) | State the derivation on the permissioned-resolver page with one worked example | [allowed write](https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c), [revert](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) |
| E3 | Medium | Resolver roles apply to every name on that resolver instance. One agent with rights over only its own record needs its own resolver | Grant `threat.level` to `watch` on a shared resolver and try a sibling name | One PermissionedResolver per agent (5 resolvers for 6 names; check and notary share the desk's) | Allow a grant scoped to (node, key), or document the per-agent pattern with a gas note. We did not record gas per resolver | [five resolver addresses in ARCHITECTURE.md](ARCHITECTURE.md); [guard resolver at create](https://sepolia.etherscan.io/tx/0x1617b0f34c12e2b2f5ce2205ab8dc75e227c24a17aca04c6603750f828f380ac) |
| E4 | Medium | ERC-8004 for the registry lives on Hedera (chain 296). ENSIP-25 needs the registry as ERC-7930 bytes and no helper exists for chain 296; we built `0x00010000020128148004a818…` by hand. The registry-to-name half is checked by reading a hosted JSON file, so the link could not pass until the web app was deployed | Run the cold agent step 3 before the deploy | `records/erc7930.ts`; registered each agent from its own Hedera key through hashio; deployed the file, then the walk passed | ERC-7930 helper in ensjs with a non-EVM-ecosystem example. Document that ENSIP-25 verification needs a reachable `agentURI` | [registration 501](https://hashscan.io/testnet/transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61), [ENSIP-25 text](https://sepolia.etherscan.io/tx/0xc3cb592ec3802234c119aaf60bfa4fa45f9faf23cf28687d2708a1e60a408856) |
| E5 | Medium | History reads need `eth_getLogs`. Free Alchemy caps it at 10 blocks and publicnode prunes. The resolver event is `TextUpdated(uint256 indexed recordId, string indexed keyHash, string key, string value)`, not `TextChanged` | Walk `pq.next` history on Sepolia with a free RPC | Tenderly public gateway for log reads (`SEPOLIA_LOGS_RPC_URL` overrides) | Document the event signatures on the resolver page; note which public RPCs allow log ranges | `resolve/history.ts`; lane note decisions |
| E6 | Low | `addr(3030)` (Hedera) has no defined byte format: 20-byte alias, long-zero or text `0.0.N`. Also the asset address for an HTS token in ENSIP-31 | Write `addr(3030)` for a Hedera account | 20-byte EVM alias of the agent's Hedera ECDSA key; the cold agent maps it to `0.0.N` through the mirror and checks it equals the 402 `payTo`. HTS USDC as the long-zero form `0x…068cda` | Define it in ENSIP-9 or a small ENSIP; add a non-EVM example and test vectors | [notary records (payment-preference)](https://sepolia.etherscan.io/tx/0x2d4690903b8c62638c358f87f554500e963d023c3b05807c6bfd09b2aa8ae2f6) |
| E7 | Low | We could not confirm that an ENSIP-31 client accepts an `eip155:296` entry for Hedera, or that chain id 296 is the right reading in ENSIP-28 | Write the entries; no client to test with | Our reading, labelled `[VERIFY]` | Test vectors and a reference client check | lane note "Open questions" |
| E8 | Medium | ENSIP-28 consent for a contract account needs ERC-1271. Our Bloxchain vault (BasicAccount) has none, so it cannot be listed through consent | Source read of `Account.sol`; we did not call `isValidSignature` on the deployed vault | Vault linked by text records (`agent-context`, `vault.base`, D20). `vault.base` was skipped at first and written after the vault address was set in env (ens-records rerun) | Document counterfactual accounts, ERC-6492 and non-EVM accounts in ENSIP-28 | D20; `docs/04-build/lanes/ens.md` |
| E9 | Low | Reads go through the Universal Resolver one call at a time; our cold-agent walk makes many calls and there is no batch for data records | Run `pnpm cold-agent check.bunkerdesk.eth` with logging | Individual calls with a 15 s cache | A documented batch read for text and data records | lane note P4.7 |
| E10 | Low | Custom agent keys (`pq.*`, `threat.level`) have no home. ENSIP-25 and 26 use brackets; we use dots. Our draft ENSIP's node-bound key-set hash could not be used, because the phone cannot recompute it, so a commitment is replayable across names | Read the draft and the lane decision | `pqCommitment` (sha256 over both public keys); written down as draft rule 5 cost | A short guide for naming custom keys; a registry of agent-related keys | [`DRAFT-ENSIP-PQ-SUCCESSION.md`](DRAFT-ENSIP-PQ-SUCCESSION.md) |

## Risks we avoided (and how)
| # | What | How we avoided it | Evidence |
|---|---|---|---|
| R1 | Zero-resolver trap: committing without a resolver registers a name that does not resolve | The real resolver went into the commitment; the subregistry was `0x0` at register time and was accepted | [register](https://sepolia.etherscan.io/tx/0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b), [owner resolver](https://sepolia.etherscan.io/tx/0x30d42104887477fd06fd5d3d836beec5a3fdf5487919b7b994f89918e28a22d7) |
| R2 | Orchestrator with a setter role could write `pq.next` | Resolver rights come in through `initialize(grants, calls)` for spawn and regrow, so the orchestrator never holds a setter role | [spawn](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae) |

## What worked well
| Item | Evidence |
|---|---|
| ENSv2 is live on Sepolia; a real registration with a MockUSDC fee needed no extra faucet | [register](https://sepolia.etherscan.io/tx/0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b) |
| EAC is the right idea for agents: per-key roles are easy to reason about, and the forbidden edit is a clean mined revert with a named error | [allowed](https://sepolia.etherscan.io/tx/0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c), [revert](https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947) |
| `initialize(grants, calls)` on the resolver: deploy plus records and grants in one step | [regrow on a fresh resolver](https://sepolia.etherscan.io/tx/0xe77347a6d578f40b968a548b64dd03be407681fe1795a01e4b9df1c85acb36de) |
| UserRegistry with `createSubname` and role bitmaps is a clear way to run a fleet as a subtree; prune with `ROLE_UNREGISTER` | [spawn](https://sepolia.etherscan.io/tx/0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae), [prune](https://sepolia.etherscan.io/tx/0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b) |
| The agent ENSIPs 25, 26, 28 and 31 together give a full find, verify and pay story that a cold agent can follow | `pnpm cold-agent check.bunkerdesk.eth` passes live (BUILD-LOG 6 Dec 13:30) |
| One multicall per name wrote all records in one transaction | [check records](https://sepolia.etherscan.io/tx/0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066) |
| An outside team's agent could be found and used from its ENS record alone | [desk buys its report](https://hashscan.io/testnet/transaction/0.0.9185802%401796549402.051958915) |

## Not re-tested (carried from pre-build research, `research/sponsors/ens.md`)
| Item | Note |
|---|---|
| ens-cli installs only from a preview build URL, not npm | The build used TypeScript scripts; the sources record no ens-cli run |
| viem has no data-record read; ensjs `setRecords` does not write data records; ens-cli has no data setter | ENSIP-28 and 31 need data records (ENSIP-24) |
| Old v1 tutorials (NameWrapper, fuses) rank above v2 pages; setters take DNS-encoded names | A "from v1 to v2" page would help |
| Namechain (L2) status is unclear in older material | One sentence in the overview would help |
| Limits: 15 holders per role per resource; EAC gates edits, not spending | Fine for us |
| No official hosted ENS MCP | A hosted read-only MCP would help agents |

## Asks
1. Document the text-key resource derivation and `grantSetterRoles` vs `grantRoles` (E1, E2).
2. Scope a role to (node, key) so one resolver can serve a fleet (E3).
3. ERC-7930 and ENSIP-25 helpers with a non-EVM-ecosystem example, plus test vectors for Hedera (E4, E6, E7).
4. Event signatures and log-range guidance on the resolver page (E5).
5. A note on counterfactual and contract accounts in ENSIP-28 (E8).
