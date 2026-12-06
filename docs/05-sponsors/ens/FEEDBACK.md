# ENS feedback

For the ENS team and for the ETHGlobal sponsor feedback requirement. Written from the research and the planned build, 6 Dec 2026.

Rules for this file:
- Anything not yet proven in our build is marked `[TO CONFIRM IN BUILD]`.
- "Evidence" points to our research file `research/sponsors/ens.md` (R-ENS) unless stated.
- Severity: high (blocks or silently breaks a build), medium (costs hours or money), low (annoying).
- Build facts go in the "Live build notes" section at the end.

## What worked well

| Item | Detail |
|---|---|
| ENSv2 is live on Sepolia and mainnet | A hackathon can use the real deployment, not a mock |
| Universal Resolver proxy at the same address on both networks | Libraries ship it, so switching chain is enough for reads |
| MockUSDC with a free `mint` | Registration needs no faucet beyond Sepolia ETH |
| EAC design | Per-key roles are the right idea for agents. The role bitmap and admin roles are easy to reason about |
| UserRegistry and `createSubname` with `roleBitmap` | A clear way to build a fleet as a subtree |
| `initialize(grants, calls)` on the resolver | Deploy plus records in one step |
| `llms.txt` and `llms-full.txt` | Let an agent read the docs in one go |
| ensjs 5.4 v2 wallet actions | `createSubname`, `grantRoles`, `deleteSubname` and others cover most of the fleet work |
| ens-cli agent features (`--mcp`, `--llms`) | Writes emit calldata, so a human or key store signs. A safe default for agents |
| Agent ENSIPs 25, 26, 28, 31 | Together they give a full find, verify, pay story |
| Prize text | Clear list of features. Easy to map to a build |

## Friction

### F1. ens-cli is not on npm

| Field | Detail |
|---|---|
| What happened | The agent-native CLI named in the prize links installs only from a preview build URL (`pkg.pr.new`) |
| Evidence | R-ENS §2 and §6; ens-cli README. Last commit 6 Nov 2026 |
| Impact | Install can break or change. A build script cannot pin a version. Supply-chain review is harder |
| Suggestion | Publish to npm with a version tag. Until then, pin a commit in the README |
| Severity | medium |
| Status | `[TO CONFIRM IN BUILD]` whether the preview install works on our machine |

### F2. The zero-resolver trap

| Field | Detail |
|---|---|
| What happened | If you commit without `--resolver` and the owner has no OwnedResolver, ens-cli commits a zero resolver. The name registers and does not resolve |
| Evidence | R-ENS §2 "Trap" and Gotchas |
| Impact | You pay the fee and wait 60 s, and then the name shows nothing. The resolver is part of the commitment, so it cannot be fixed in the reveal step |
| Suggestion | Refuse a zero resolver by default, or print a loud warning. Require an explicit `--no-resolver` |
| Severity | high |
| Status | `[TO CONFIRM IN BUILD]` we avoid it by passing the resolver to both calls |

### F3. Resolver roles cannot be scoped per name

| Field | Detail |
|---|---|
| What happened | A `ROLE_SET_TEXT` grant for one key applies to every name on that resolver instance |
| Evidence | R-ENS §3 "Gotcha" and Gotchas |
| Impact | To give one agent rights over only its own record, each agent needs its own resolver. That is one proxy deploy and one `initialize` per agent: extra gas, more addresses to track, and more setup code. Our fleet needs 5 or 6 resolvers for 6 names |
| Suggestion | Allow a grant scoped to (node, key), or a per-name resource inside one resolver. Or document the per-agent resolver pattern with a cost note |
| Severity | medium |
| Status | `[TO CONFIRM IN BUILD]` gas per resolver (see INTEGRATION.md §10) |

### F4. Resource encoding for a text key is not clear

| Field | Detail |
|---|---|
| What happened | Docs say the resource is "root or text key". The research shows `BigInt(keccak256(toHex(key)))`, but we found no spec line that states the derivation |
| Evidence | R-ENS §3 |
| Impact | A wrong encoding grants a role on a resource nobody reads. The agent write then reverts with no hint |
| Suggestion | State the derivation in the permissioned-resolver page and give one worked example with a key string and the resulting number |
| Severity | medium |
| Status | `[TO CONFIRM IN BUILD]` test grant, allowed write, and out-of-scope write |

### F5. viem has no `getEnsData`; ensjs `setRecords` has no data records

| Field | Detail |
|---|---|
| What happened | ENSIP-28 and ENSIP-31 use data records (ENSIP-24). viem has `getEnsText` and `getEnsAddress` but no data read. ensjs 5.4 `setRecords` writes texts, coins, contenthash and abi, not data |
| Evidence | R-ENS §4, §6 and Gotchas |
| Impact | We hand-roll the DNS-encoded call to the Universal Resolver for reads and `setData` for writes. More code to test, easy to get wrong |
| Suggestion | Add `getEnsData` and a data entry in `setRecords`. Add ENSIP-28 and ENSIP-31 helpers (read, verify, encode) to ensjs |
| Severity | medium |
| Status | `[TO CONFIRM IN BUILD]` |

### F6. No data setter in ens-cli

| Field | Detail |
|---|---|
| What happened | The command list has `set address`, `text`, `contenthash`, `batch`, `name`. We saw no data-record setter |
| Evidence | R-ENS §6 |
| Impact | The agent-native CLI cannot write ENSIP-28 or ENSIP-31, the two agent standards in the prize text that need data records |
| Suggestion | Add `ens set data <name> <key> <hex>` and ENSIP-aware helpers |
| Severity | medium |
| Status | `[TO CONFIRM IN BUILD]` re-check the CLI help at install time |

### F7. ENSIP-31 and ERC-7930 for non-EVM chains such as Hedera

| Field | Detail |
|---|---|
| What happened | Our payee chain is Hedera testnet (chain id 296, a native Hedera account model). ENSIP-31 token entries are ERC-7930 addresses. For Hedera we had to guess: use the EVM chain type with reference 296, and turn the HTS token `0.0.429274` into a long-zero EVM address |
| Evidence | R-ENS §5 (ENSIP-31 and ERC-7930 text); SPONSOR-MATRIX ENS-H9 marks the encoding unverified |
| Impact | Two clients can encode the same preference differently. A malformed entry makes clients ignore the whole record, so a mistake is silent |
| Suggestion | Add a non-EVM example (a Hedera token and HBAR). State whether HTS tokens use the EVM facade address. Add test vectors |
| Severity | medium |
| Status | `[TO CONFIRM IN BUILD]` mirror-node check of the token's EVM address |

### F8. `addr(3030)` for Hedera has no defined byte format

| Field | Detail |
|---|---|
| What happened | ENSIP-9 gives coin type 3030 for Hedera (SLIP-44), but no ENSIP says how to store a Hedera account in the `bytes` value: 20-byte alias, long-zero address, or the text `0.0.N` |
| Evidence | Not found in R-ENS. Kernel lists `addr(3030)` as a record |
| Impact | A payer cannot know how to read it. We chose the 20-byte EVM alias and say so in `agent-context` |
| Suggestion | Define the encoding in ENSIP-9 or a small ENSIP for Hedera |
| Severity | low |
| Status | `[TO CONFIRM IN BUILD]` |

### F9. ENSIP-28 with contract accounts

| Field | Detail |
|---|---|
| What happened | Consent for a contract account needs ERC-1271, and the account must already be deployed. Our Bloxchain vault is a contract on Base Sepolia. We do not yet know if it answers ERC-1271 |
| Evidence | R-ENS §5; SPONSOR-MATRIX ENS-H8 (`[UNVERIFIED]`) |
| Impact | A smart-account fleet cannot always list its main accounts. The 2-year `expiresAt` limit also forces re-signing |
| Suggestion | Document counterfactual (not yet deployed) accounts, ERC-6492 support, and non-EVM accounts (Hedera) |
| Severity | medium |
| Status | `[TO CONFIRM IN BUILD]` check the vault's `isValidSignature` |

### F10. Docs gaps and old tutorials

| Field | Detail |
|---|---|
| What happened | Several things were missing or easy to get wrong: setters take a DNS-encoded name, not a namehash; reads only through `resolve`; token IDs change when roles change; registration rejects ETH value; old tutorials still show NameWrapper, `setSubnodeRecord`, fuses and the old Public Resolver |
| Evidence | R-ENS Gotchas |
| Impact | Each one costs a failed transaction or a wasted hour. Search results favour the old v1 pages |
| Suggestion | A "from v1 to v2" page at the top of the docs. A table of every setter with its argument encoding. A banner on old v1 pages |
| Severity | medium |
| Status | `[TO CONFIRM IN BUILD]` list the ones we actually hit |

### F11. Unclear status of Namechain

| Field | Detail |
|---|---|
| What happened | Earlier ENSv2 material talked about an L2 (Namechain). The live deployment is on L1 only. We could not find a line that says the L2 plan was dropped |
| Evidence | R-ENS §1 `[UNVERIFIED]` |
| Impact | Planning risk for builders who read older posts |
| Suggestion | One sentence in the overview |
| Severity | low |
| Status | n/a |

### F12. Resolver and registry events for building history

| Field | Detail |
|---|---|
| What happened | Our succession check needs the ordered history of `pq.next` and `pq.key` writes. We found `TextUpdated(uint256 indexed recordId, string indexed keyHash, string key, string value)` logs (not `TextChanged`) [OBSERVED 6 Dec]. We expected `TextChanged` logs but we have not confirmed the v2 event shape, given setters take a DNS name |
| Evidence | R-ENS §3 and §5 (setter signature); event not checked |
| Impact | If events omit the value or the key, a verifier needs an indexer |
| Suggestion | Document the event signatures on the permissioned-resolver page |
| Severity | low |
| Status | `[TO CONFIRM IN BUILD]` |

### F13. Limits that matter for fleets

| Field | Detail |
|---|---|
| What happened | Max 15 holders per role per resource. EAC gates record edits, not spending (workshop point) |
| Evidence | R-ENS §0 and §3 |
| Impact | Fine for us. A larger fleet sharing one key would hit the cap. Builders may assume EAC protects funds |
| Suggestion | State both limits in the EAC overview |
| Severity | low |
| Status | n/a |

### F14. No official hosted ENS MCP

| Field | Detail |
|---|---|
| What happened | Besides ens-cli `--mcp`, the "building with AI" page lists community MCPs only |
| Evidence | R-ENS §6 |
| Impact | Agents need a local install to use ENS tools |
| Suggestion | A hosted read-only MCP for resolution and record checks |
| Severity | low |
| Status | n/a |

### F15. Custom record keys for agent-specific data

| Field | Detail |
|---|---|
| What happened | Bunker needs `pq.*` and `threat.level`. No standard exists, so we wrote a draft (`DRAFT-ENSIP-PQ-SUCCESSION.md`). The key style differs: ENSIP-25 and ENSIP-26 use brackets, we use dots |
| Evidence | Draft file |
| Impact | Custom keys can collide or drift |
| Suggestion | A short guide on naming custom keys. Consider a registry of agent-related keys |
| Severity | low |
| Status | n/a |

## Live build notes

Template. Append an entry for each build session. Use the real date and time (IST). Do not delete older entries. Never write private keys, seeds, or contact details here.

| Field | Value |
|---|---|
| Date and time | `<YYYY-MM-DD HH:MM IST>` |
| Step (INTEGRATION.md §) | `<number>` |
| What we did | `<one line>` |
| Result | ⬜ / ✅ / ❌ |
| Tx hash or link | `<hash or URL>` |
| Surprise or error | `<exact error text>` |
| Which feedback item it affects | `<F1 to F15 or new>` |
| Status change | `[TO CONFIRM IN BUILD]` becomes `<confirmed or refuted>` |

Entries:

### `<date> <time>`
- Step:
- Did:
- Result:
- Evidence:
- Feedback item:
- Status change:

Measured values to fill in:

| Item | Guess in INTEGRATION.md | Measured |
|---|---|---|
| `register` gas | 300k to 450k | ⏳ |
| Resolver proxy deploy gas | 400k to 800k | ⏳ |
| `createSubname` gas | 200k to 300k | ⏳ |
| `grantSetterRoles` gas | 60k to 90k | ⏳ |
| Record batch gas per agent | 400k to 700k | ⏳ |
| Text-key resource encoding | `keccak256` of key string | ⏳ |
| `multicall` on the resolver | assumed present | ⏳ |
| ERC-7930 for Hedera 296 accepted by a library | assumed | ⏳ |
| Hedera token EVM address (long-zero) | assumed | ⏳ |
| Bloxchain vault answers ERC-1271 | unknown | ⏳ |
