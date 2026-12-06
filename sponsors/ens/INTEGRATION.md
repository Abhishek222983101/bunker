# ENS integration: end to end

> **Status after the build (6 Dec 2026, about 15:30 IST).** This file was written before the build and is kept as the code-level reference. Where it disagrees with the points below, the points win; the build facts are in [`ARCHITECTURE.md`](ARCHITECTURE.md), [`BUILD.md`](BUILD.md) and [`PROOFS.md`](PROOFS.md).
> - **File names changed.** `packages/ens/src` is organised as `registry/` (register, fleet, resolver, lifecycle), `eac/`, `records/`, `consent/`, `erc8004/`, `pq/`, `resolve/`. The plan's `resolve.ts`, `eac.ts`, `ensip26.ts` and similar single files do not exist.
> - **EAC:** the text-key resource is `keccak256(stringToHex(key))` (confirmed by `hasRoles` read-back, V-ENS-1). `grantRoles` reverts `EACCannotGrantRoles` on PermissionedResolver; use `grantSetterRoles(bytes setter, address account)` (D32). Roles are per resolver, so each agent has its own (check and notary share the desk's).
> - **`addr(3030)`** is the 20-byte EVM alias of the agent's Hedera ECDSA key (candidate (a) of section 6.6). ENSIP-31 and ERC-7930 for Hedera 296 stay `[VERIFY]` with clients.
> - **History reads** use the `TextUpdated` event and a log-friendly gateway (free Alchemy caps `eth_getLogs` at 10 blocks).
> - **Key-set hash** uses `pqCommitment` (sha256 over both public keys), not the draft's node-bound preimage.
> - **ERC-8004** agentIds 501 to 504 on Hedera chain 296; the registry-to-name half is read from `/.well-known/agent-registration.json?agent=<label>`.
> - **Vault link:** BasicAccount has no ERC-1271; the vault is linked by text record. `vault.base` was skipped at first and written after the vault address was set in env (ens-records rerun).
> - **Cold agent:** `pnpm cold-agent check.bunkerdesk.eth` passes live; the paid step is not run in tests.


For the build agent. Read `docs/02-architecture/DESIGN-KERNEL.md` first; it wins over this file.
Code goes in `packages/ens/src/`. Setup scripts go in `scripts/setup/`. Owner-run scripts read keys from a file path and never print them.

Labels: `[VERIFY]` check against the live contracts or docs during the build. `[UNVERIFIED]` not yet checked. Code below is a sketch; ABIs marked `[VERIFY]` must be read from the deployed contracts or from `@ensdomains/ensjs` 5.4 before use.

Sources: `research/sponsors/ens.md` (call it R-ENS), docs.ens.domains, `@ensdomains/ensjs@5.4.0`.

## 0. Map

| § | Topic | File |
|---|---|---|
| 1 | Addresses and versions | `config.ts` |
| 2 | Register the parent | `register.ts` |
| 3 | UserRegistry and subnames | `registry.ts`, `fleet.ts` |
| 4 | One resolver per agent | `resolver.ts` |
| 5 | EAC grants | `eac.ts` |
| 6 | Writing records | `records.ts`, `ensip25.ts`, `ensip26.ts`, `ensip28.ts`, `ensip31.ts`, `erc7930.ts`, `data.ts` |
| 7 | Reading live | `resolve.ts` |
| 8 | Prune, spawn per customer and regrow | `fleet.ts` |
| 9 | Forbidden-edit proof | `scripts/demo/forbidden-edit.ts` |
| 10 | Gas and cost | n/a |
| 11 | Failure modes | n/a |
| 12 | ens-cli versus viem and ensjs | n/a |

```mermaid
flowchart LR
    A[Mint MockUSDC] --> B[approve ETHRegistrar]
    B --> C[makeCommitment + commit]
    C --> D[wait >= 60 s]
    D --> E[register with resolver set]
    E --> F[deploy UserRegistry]
    F --> G[setSubregistry on parent]
    G --> H[per agent: deploy resolver, createSubname, grants, records]
    H --> I[live reads via Universal Resolver]
```

## 1. Addresses and versions

Only these are config constants. The parent name is the only name in config.

| Item | Value | Source |
|---|---|---|
| Chain | Sepolia, id 11155111 | kernel |
| ETHRegistrar | `0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3` | kernel, R-ENS §1 |
| ETHRegistry (.eth) | `0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4` | R-ENS §1 |
| Universal Resolver proxy | `0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe` | kernel, R-ENS §1 |
| VerifiableFactory | `0xda70306c98e97ece36f997a21368e53298572991` | R-ENS §1 |
| PermissionedResolverImpl | `0x115eb53f0c60696633855f90b138178fb40b2b2c` | R-ENS §1 |
| UserRegistryImpl | `0x0822d199699f0a9d378617817a1439663234a126` | R-ENS §1 |
| MockUSDC (fee token, free mint) | `0x240b0316df57887dbbe58b586508b19e633a14aa` | kernel, R-ENS §1 |
| ERC-8004 IdentityRegistry (Sepolia and Hedera testnet, same address) | `0x8004A818BFB912233c491871b3d84c89A494BD9e` | kernel |
| Libraries | viem 2.35.0 or newer; `@ensdomains/ensjs` 5.4.0 (`/public/v2`, `/wallet/v2`) | R-ENS §6 |

Never cache a resolver address. Look it up before each write.

## 2. Register the parent on Sepolia ENSv2

Registration pays in MockUSDC. It rejects ETH value. The registrant gets fixed roles `ROLE_SET_SUBREGISTRY(+ADMIN)`, `ROLE_SET_RESOLVER(+ADMIN)` and `ROLE_CAN_TRANSFER_ADMIN`.

Steps (all signed by the owner wallet, script `scripts/setup/ens-register.ts`):

| # | Call | Notes |
|---|---|---|
| 1 | `MockUSDC.mint(owner, amount)` | No access control. `getRegisterPrice(label, duration, token)` returns a tuple `(base, premium)`. Mint at least `base + premium` (live: `bunkerdesk` for 1 year = 8.000021 MockUSDC `[OBSERVED 6 Dec]`) |
| 2 | `MockUSDC.approve(ETHRegistrar, base + premium)` | Forget it and `register` reverts |
| 3 | Predict or deploy the resolver first (§4) | Needed to avoid the zero-resolver trap |
| 4 | `ETHRegistrar.makeCommitment(label, owner, secret, subregistry, resolver, duration, referrer)` | View call. `secret` is random 32 bytes. Save it to a file with mode 600 |
| 5 | `ETHRegistrar.commit(commitment)` | Wait for it to be mined |
| 6 | Wait at least 60 s (`MIN_COMMITMENT_AGE`) | Use 70 s |
| 7 | `ETHRegistrar.register(label, owner, secret, subregistry, resolver, duration, paymentToken, referrer)` | Same `subregistry`, `resolver`, `duration`, `referrer` as step 4, or the commitment does not match |
| 8 | Reverse record (optional) | `ens set name <name> --chain sepolia` |

### The zero-resolver trap

If the commitment carries `resolver = 0x000...0`, the name registers and does not resolve. ens-cli does this when you omit `--resolver` and the owner has no OwnedResolver. Rule: step 4 and step 7 both carry the real resolver address. After step 7, assert `getResolver(name)` is non-zero before going on.

Sketch:

```ts
// register.ts (sketch; ABI fragments [VERIFY] against the deployed ETHRegistrar)
const [base, premium] = await pc.readContract({ address: ETH_REGISTRAR, abi, functionName: 'getRegisterPrice',
  args: [label, duration, MOCK_USDC] });   // tuple (base, premium)
const price = base + premium;
await wc.writeContract({ address: MOCK_USDC, abi: erc20, functionName: 'mint', args: [owner, price] });
await wc.writeContract({ address: MOCK_USDC, abi: erc20, functionName: 'approve', args: [ETH_REGISTRAR, price] });
const commitment = await pc.readContract({ address: ETH_REGISTRAR, abi, functionName: 'makeCommitment',
  args: [label, owner, secret, ZERO_ADDR /* subregistry: set later */, resolver, duration, zeroHash /* referrer: bytes32 */] });
await wc.writeContract({ address: ETH_REGISTRAR, abi, functionName: 'commit', args: [commitment] });
await sleep(70_000);
await wc.writeContract({ address: ETH_REGISTRAR, abi, functionName: 'register',
  args: [label, owner, secret, ZERO_ADDR, resolver, duration, MOCK_USDC, zeroHash] });
```

Types `[OBSERVED 6 Dec]`: `referrer` is `bytes32` (use `zeroHash`) and `duration` is `uint64`. `[VERIFY]` whether a zero `subregistry` is accepted at register time. Alternative: pass the UserRegistry address at register time if it is deployed first. Pick one and keep it identical in both calls.

`bunkerdesk.eth` is available `[OBSERVED 6 Dec]`.

## 3. UserRegistry and subnames

| # | Action | ensjs 5.4 (`wallet/v2`) | Signer |
|---|---|---|---|
| 1 | Deploy UserRegistry under the parent | `deploySubregistry` (via VerifiableFactory) | owner |
| 2 | Set it as the parent's subregistry | `setSubregistry` | owner (holds `ROLE_SET_SUBREGISTRY`) |
| 3 | Grant the orchestrator `ROLE_REGISTRAR` and `ROLE_UNREGISTER` on the UserRegistry | `grantRoles` (works on the UserRegistry; it is disabled only on PermissionedResolver) `[VERIFY]` | owner |
| 4 | Spawn a name | `createSubname({ registryAddress, label, owner, subregistryAddress, resolverAddress, roleBitmap, expires })` | orchestrator |

Registry roles (R-ENS §3):

| Role | Bit |
|---|---|
| `ROLE_REGISTRAR` | `1n << 0n` |
| `ROLE_UNREGISTER` | `1n << 12n` |
| `ROLE_RENEW` | `1n << 16n` |
| `ROLE_SET_SUBREGISTRY` | `1n << 20n` |
| `ROLE_SET_RESOLVER` | `1n << 24n` |
| `ROLE_CAN_TRANSFER_ADMIN` | `(1n << 28n) << 128n` |

`roleBitmap` for an agent subname: the token owner is the owner wallet (not the agent). Give it `ROLE_SET_RESOLVER | ROLE_RENEW`. Agents never hold a registry role on their own name. The kernel does not say who holds the subname token; this is our choice `[VERIFY with kernel owner]`.

Why the agent does not own its token: token IDs change when roles change. Key every cache by labelhash, never by tokenId.

```mermaid
flowchart TD
    P[parent.eth in ETHRegistry] -->|setSubregistry| UR[UserRegistry]
    UR --> W[watch]
    UR --> K[check]
    UR --> N[notary]
    UR --> F[cfo]
    UR --> G[guard]
    UR --> H[key]
    W --> RW[Resolver: watch]
    K --> RD[Resolver: desk]
    N --> RD
    F --> RF[Resolver: cfo]
    G --> RG[Resolver: guard]
    H --> RK[Resolver: key]
```

`check` and `notary` share the `desk` agent. Give them one shared desk resolver or one each. One shared resolver is fine because the same agent (`desk`) is the only delegate. `[VERIFY]` this keeps `desk` away from `watch`'s keys: it does, because those live on other resolvers.

## 4. One resolver per agent

Resolver roles have no per-name scope. A grant of `ROLE_SET_TEXT` on one key applies to every name served by that resolver instance. So each agent gets its own PermissionedResolver. This costs one proxy deploy per agent (see §10).

| # | Action | Notes |
|---|---|---|
| 1 | Predict the proxy address | `ens resolver deploy <owner> --name <name> --records '[...]' --chain sepolia --json` prints a CREATE2 prediction. Or compute from VerifiableFactory and the salt |
| 2 | Deploy through VerifiableFactory | ensjs `deployVerifiableProxy`; implementation = PermissionedResolverImpl |
| 3 | Initialise | `initialize(grants, calls)`: ROOT grants for the owner, plus a multicall of the initial records with role checks skipped. This makes deploy and records atomic |
| 4 | Point the name at it | Pass the address as `resolverAddress` in `createSubname`, or `setResolver` |

Use a deterministic salt per agent label so the address can be predicted before the name is created.
`[VERIFY]` the exact `initialize` argument shape (grants struct, calls array) in the deployed implementation.

## 5. EAC grants

`grantRoles` is **disabled** on PermissionedResolver: it reverts `EACCannotGrantRoles` `[OBSERVED 6 Dec]`. Use `grantSetterRoles(bytes setter, address account)` (ensjs `grantResolverRoles({ scope: 'setter' })`).

Resolver roles (R-ENS §3):

| Role | Bit |
|---|---|
| `ROLE_SET_ADDRESS` | `1n << 0n` |
| `ROLE_SET_TEXT` | `1n << 4n` |
| `ROLE_SET_DATA` | `1n << 24n` |
| Admin of a role | `role << 128n` |

Resource for a text key: `BigInt(keccak256(toHex("threat.level")))`. `[VERIFY]` this encoding against the resolver source or a read of `EACRolesChanged` after one grant. The research shows exactly this form, but the docs say only "root or text key". Test it once: grant, write the key as the agent (works), write another key as the agent (reverts).

| Resolver | Grantee | Resource | Role |
|---|---|---|---|
| `watch` resolver | watch Hedera-linked EVM key | `threat.level` | `ROLE_SET_TEXT` |
| `guard` resolver | guard EVM key | `pq.status` | `ROLE_SET_TEXT` |
| `guard` resolver | guard EVM key | `pq.key` | `ROLE_SET_TEXT` |
| every resolver | owner | ROOT (0) | all roles, set in `initialize` |
| `watch` resolver (ENS-H5) | backup watcher key | `threat.level` | `ROLE_SET_TEXT` |

Not granted to anyone but the owner: `pq.next`, `pq.alg`, `addr`, `payment-preference`, `accounts[...]`, all `agent-*`.

ENS-H5, redesigned: the old idea ("watch passes its role on") is unworkable without root admin. Instead, **the owner grants the backup watcher directly** with `grantSetterRoles`. The owner holds the root, so no admin role is handed to `watch`.

```ts
// eac.ts (sketch)
const resource = BigInt(keccak256(toHex('threat.level')));
await ownerWallet.grantResolverRoles({ scope: 'setter', /* resolver, setter for threat.level, account: watchAddr */ });
// the owner grants the backup watcher directly (signed by the owner key):
await ownerWallet.grantResolverRoles({ scope: 'setter', /* same setter, account: backupAddr */ });
```

Hard limit: 15 holders per role per resource.
Read back with `hasRoles` / `getNameRolesForAccount` and show the result in the UI (no hard-coded matrix).

The EAC matrix for the docs is in `README.md` §6.

## 6. Writing records

Setters on the PermissionedResolver take the DNS-encoded name (`packetToBytes` from `viem/ens`), not the namehash. Reads go through `resolve(name, data)` only.
ABI names below are from R-ENS §5 and §6. `[VERIFY]` signatures before use.

| Record type | Resolver call | ensjs `setRecords`? |
|---|---|---|
| text | `setText(bytes dnsName, string key, string value)` `[VERIFY]` | yes |
| addr (coin type) | `setAddress(bytes name, uint256 coinType, bytes value)` (not `setAddr`) `[OBSERVED 6 Dec]` | yes (coins) |
| data (ENSIP-24) | `setData(bytes dnsName, string key, bytes value)`, interface id `0xeb4b73bb` | **no**: hand-roll |
| batch | `multicall(bytes[])` `[VERIFY]` | n/a |

One batch per agent, owner-signed, using `multicall`. If the resolver has no `multicall`, send one tx per record.

### 6.1 Key strings

| Record | Exact key string |
|---|---|
| ENSIP-26 context | `agent-context` |
| ENSIP-26 endpoints | `agent-endpoint[mcp]`, `agent-endpoint[a2a]`, `agent-endpoint[web]` |
| ENSIP-25 | `agent-registration[<ERC-7930>][<agentId>]` value `1` |
| ENSIP-28 list | `accounts[<chainId>]` (data) |
| ENSIP-28 consent | `accounts[<chainId>][<0xlowercaseaddr>]` (data) |
| ENSIP-31 | `payment-preference` (data) |
| PQ | `pq.alg`, `pq.key`, `pq.next`, `pq.status` |
| Alarm | `threat.level` |
| Addresses | coin type 60 (EVM) and 3030 (Hedera) |

### 6.2 ENSIP-25 and ERC-7930

Layout of an ERC-7930 interoperable address, EVM chains:

| Field | Bytes | Value |
|---|---|---|
| version | 2 | `0001` |
| chain type | 2 | `0000` (eip155) |
| chain reference length | 1 | `03` for Sepolia, `02` for 296 |
| chain reference | n | minimal big-endian chain id |
| address length | 1 | `14` (20) |
| address | 20 | registry address |

| Registry | Chain | Encoded | Status |
|---|---|---|---|
| ERC-8004 IdentityRegistry `0x8004A818BFB912233c491871b3d84c89A494BD9e` | Sepolia, 11155111 = `0xaa36a7` | `0x0001000003aa36a7148004a818bfb912233c491871b3d84c89a494bd9e` | computed by research; check with an ERC-7930 library [VERIFY] |
| same address | Hedera testnet, 296 = `0x0128` | `0x00010000020128148004a818bfb912233c491871b3d84c89a494bd9e` | computed by us from the same rule [VERIFY]: confirm the registry is deployed at that address on chain 296, and that ENSIP-25 clients accept an eip155 reference for Hedera |

Example keys (agent id `<agentId>`):

```
agent-registration[0x0001000003aa36a7148004a818bfb912233c491871b3d84c89a494bd9e][<agentId>]
agent-registration[0x00010000020128148004a818bfb912233c491871b3d84c89a494bd9e][<agentId>]
```

Wrong encoding fails silently. Write a unit test with the spec example: mainnet registry `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` must encode to `0x000100000101148004a169fb4a3325136eb29fa0ceb6d2e539a432` (from ENSIP-25).

Two-way check (code `ensip25.ts`):
1. Name to registry: text `agent-registration[...][agentId]` is non-empty.
2. Registry to name: `agentURI(agentId)` JSON has `services` with `{"name":"ENS","endpoint":"<name>"}`.
3. Re-check on name transfer.

Register the agent first: ERC-8004 `register(string agentURI)` returns `agentId`. The `agentURI` must name the ENS name, so register, then set the text key.

Kernel choice: the kernel puts Hedera testnet first and Sepolia as fallback. Write both keys if both entries exist; the UI shows the first that verifies.

### 6.3 ENSIP-26

Plain text records. `agent-context` is free-form. Use short JSON or Markdown that lists the paid routes and the ENSIP-25 key. Endpoints are https URLs of our live host. No hard-coded host in code: the host is whatever the record says.

### 6.4 ENSIP-28 accounts and consent

Records (both are data records, key strings above):

| Record | Value |
|---|---|
| `accounts[<chainId>]` | `abi.encode(address a1, address a2, ...)` |
| `accounts[<chainId>][<0xlowercaseaddr>]` | `abi.encode(uint256 expiresAt, bytes signature)` |

`expiresAt` must be non-zero and at most 2 years ahead.

EIP-712 (R-ENS §5):

| Part | Value |
|---|---|
| Domain | `{ name: "ENS Name Owned Accounts", version: "1", chainId: 11155111 }`, no `verifyingContract`. chainId is the chain where the name's records live |
| Type | `Consent(bytes32 node, uint256 accountChainId, address account, uint256 expiresAt)` |
| Signer | the account itself |

```ts
// ensip28.ts (sketch)
const consent = {
  domain: { name: 'ENS Name Owned Accounts', version: '1', chainId: 11155111 },
  types: { Consent: [
    { name: 'node', type: 'bytes32' }, { name: 'accountChainId', type: 'uint256' },
    { name: 'account', type: 'address' }, { name: 'expiresAt', type: 'uint256' } ] },
  primaryType: 'Consent',
  message: { node: namehash(name), accountChainId: 296n, account, expiresAt },
} as const;
const signature = await agentAccount.signTypedData(consent);          // sign
const ok = await publicClient.verifyTypedData({ ...consent, address: account, signature }); // verify
```

`publicClient.verifyTypedData` checks ecrecover for EOAs and ERC-1271 / ERC-6492 for contracts. For a contract account, the account must be deployed and `isValidSignature` must return `0x1626ba7e`.

Which accounts to list:

| Account | Chain id key | Verify |
|---|---|---|
| Agent EVM key | 11155111 | ecrecover |
| Hedera agent EVM alias (ECDSA key) | 296 | ecrecover [VERIFY: ENSIP-28 targets EVM chain ids; using 296 for Hedera is our reading] |
| Bloxchain vault (Base Sepolia 84532) | 84532 | only if it answers ERC-1271 [UNVERIFIED]; otherwise skip and say so in FEEDBACK |

Owned account is not a payment address. Clients must not send funds to it.

### 6.5 ENSIP-31 `payment-preference`

Value is a concatenation of ERC-7930 entries, no delimiters. Earlier entry is preferred. A malformed entry makes clients ignore the whole record.

| Order | Asset | Entry | Status |
|---|---|---|---|
| 1 | USDC `0.0.429274` on Hedera testnet (296) | `0x0001000002012814` + 20-byte EVM form of the token | token address form [VERIFY]; see below |
| 2 | HBAR native on 296 | `0x0001000002012800` | zero-length address; same rule as the spec's native entry [VERIFY] |
| 3 | USDC on Base Sepolia (84532 = `0x014a34`) | `0x0001000003014a3414` + `<USDC address on Base Sepolia>` | address not in kernel or research [VERIFY] |

Token address on Hedera: a token ID `0.0.N` maps to a "long-zero" EVM address, the number `N` left-padded to 20 bytes. For `429274` that is `0x0000000000000000000000000000000000068cda` [VERIFY with the Hedera mirror node `evm_address` field before use]. This is a computed value, not from the kernel.

Spec example for tests (62 bytes): USDC on Ethereum, then USDC on Base, then native ETH. Native Sepolia ETH from R-ENS: `0x0001000003aa36a700`.

The buyer client reads the record, picks the first entry it can pay, then reads the address for that chain: `addr(3030)` for Hedera, `addr(60)` for EVM.

### 6.6 `addr(60)` and `addr(3030)`

| Coin type | Value |
|---|---|
| 60 | the agent's 20-byte EVM address |
| 3030 (SLIP-44 Hedera) | `[VERIFY]` the byte encoding (in OPEN-QUESTIONS). Candidates: (a) the 20-byte EVM alias of the account; (b) the long-zero address; (c) ASCII `0.0.N`. ENS stores `bytes`; no ENSIP defines Hedera. Our pick for the build: (a) for ECDSA agent accounts, written as raw bytes, and say so in `agent-context`. Record the choice in FEEDBACK |

The x402 `payTo` is a Hedera account ID. If the buyer needs `0.0.N`, it derives it from the alias through the mirror node. This is a documented gap, not a solved one.

### 6.7 Data record helper

viem has no `getEnsData`. Write `data.ts`:

```ts
// data.ts (sketch)
import { packetToBytes } from 'viem/ens';
const dns = toHex(packetToBytes(name));
await wc.writeContract({ address: resolver, abi: resolverAbi, functionName: 'setData', args: [dns, key, value] }); // [VERIFY]
// read: call Universal Resolver resolve(dns, encodeFunctionData({ abi: dataAbi, functionName: 'data', args: [namehash(name), key] }))
// then decodeFunctionResult to bytes
```

## 7. Reading live

Rules:
- The only constant is the parent name. Everything else is read on each load.
- Reads go through the Universal Resolver proxy. viem 2.35 or newer knows the address for Sepolia.
- Text: `getEnsText`. Address: `getEnsAddress` with `coinType`. Data: hand-rolled (§6.7).
- Roles: ensjs `hasRoles`, `getNameRolesForAccount`, `getRecordKeys`.
- History: `getLogs` on the agent's resolver for `TextUpdated(uint256 indexed recordId, string indexed keyHash, string key, string value)` (`pq.next`, `pq.key`) `[OBSERVED 6 Dec]`. It is not `TextChanged`.
- Use finalized blocks for the succession check.

Sketch of `resolve.ts` return shape:

| Field | Source |
|---|---|
| `context`, `endpoints` | ENSIP-26 text |
| `registry` | ENSIP-25 two-way check |
| `accounts[]` with `verified` | ENSIP-28 data plus signature check |
| `pq` with `status`, `keyMatchesPreviousNext` | text plus logs |
| `payment` | ENSIP-31 data plus `addr` |
| `roles` | EAC reads |

Show the raw values in the UI next to each check. A judge opens the network tab and sees the RPC calls.

## 8. Prune and regrow

Prune:
1. Orchestrator calls unregister on the UserRegistry (`ROLE_UNREGISTER`) for the label. In ensjs: `deleteSubname` (or `deleteSubnames` for several) `[VERIFY]` it maps to `ROLE_UNREGISTER`.
2. The name stops resolving. The resolver contract and its records still exist; it is orphaned. Do not reuse it for a compromised identity (the old grants are live). Deploy a new one.

Regrow after a drill compromise:
1. The owner committed `pq.next` while calm, and holds the next key set on the phone. The next public keys are published off-chain at the `pq.key` URL only at rotation time (the `pq.next` value is a hash).
2. The owner (or the phone flow) supplies the revealed key set. The orchestrator checks `commit(node, keyset) == previous pq.next`. If not, stop.
3. Orchestrator unregisters the label, deploys a fresh resolver, calls `createSubname` again with the same label.
4. Restore records from the committed state: `agent-*`, `payment-preference`, `accounts[...]` (consents re-signed by the new accounts if they changed), `pq.alg`, `pq.key` = hash of the revealed set, `pq.status = succeeded`.
5. The owner commits a new `pq.next`. The orchestrator never writes `pq.next` and never picks a successor key.

```mermaid
sequenceDiagram
    participant G as guard
    participant O as orchestrator
    participant UR as UserRegistry
    participant R as new resolver
    participant H as owner / phone
    G->>R: pq.status = compromised
    O->>UR: unregister(label) [ROLE_UNREGISTER]
    H->>O: revealed key set
    O->>O: check hash == previous pq.next
    O->>R: deploy via VerifiableFactory
    O->>UR: createSubname(label, resolver) [ROLE_REGISTRAR]
    O->>R: restore records (initialize multicall)
    H->>R: set new pq.next (owner only)
```

Fleet lifecycle (ENS-H3, replaces the "no outside buyer for N hours" trigger, which would never fire): when an outside agent buys the Watchlist, the orchestrator spawns a subname `watch-<customer>.<parent>` with its own resolver, and prunes it when the subscription expires. The expiry is read from HCS `books`. `[ASSUMED]` that `books` carries the Watchlist purchase and its expiry; check with the Hedera package owner.

## 9. The forbidden-edit revert proof

Goal: a reverted transaction on Sepolia that shows `EACUnauthorizedAccountRoles`, sent by a real agent key to a record it may not edit (for example `watch` writing `addr(60)` on its own resolver).

Problem: wallets and viem call `eth_estimateGas` first. It reverts and the tx is never sent. Fix: set `gas` yourself so no estimation happens.

```ts
// scripts/demo/forbidden-edit.ts (sketch)
const data = encodeFunctionData({ abi: resolverAbi, functionName: 'setAddress', args: [dns, 60n, newAddrBytes] }); // [VERIFY]
const hash = await watchWallet.sendTransaction({ to: resolver, data, gas: 300_000n }); // explicit gas: no estimate, so it lands
const receipt = await pc.waitForTransactionReceipt({ hash });
// receipt.status === 'reverted'
// Replay to decode the error name:
try { await pc.call({ to: resolver, data, account: watchAddr, blockNumber: receipt.blockNumber - 1n }); }
catch (e) { /* e.data decodes to EACUnauthorizedAccountRoles(...) [VERIFY args] */ }
```

Steps:
1. Run an allowed write first: `watch` sets `threat.level`. Save the tx hash.
2. Run the forbidden write. Save the reverted tx hash.
3. Replay with `eth_call` and store the decoded error name next to the hash.
4. Show both in the UI and in the proof table.

Check the account has Sepolia ETH for gas; a reverted tx still costs gas.

## 10. Gas and cost estimates for Sepolia

All figures are guesses from comparable contracts. `[UNVERIFIED]` Measure in the build and replace.

| Action | Gas guess | Count |
|---|---|---|
| `MockUSDC.mint`, `approve` | 50k each | 2 |
| `commit` | 50k | 1 |
| `register` | 300k to 450k | 1 |
| Deploy UserRegistry proxy | 300k to 600k | 1 |
| `setSubregistry` | 60k | 1 |
| Deploy one per-agent resolver (proxy plus initialize) | 400k to 800k | 5 or 6 |
| `createSubname` | 200k to 300k | 6 |
| `grantSetterRoles` (resolver) and `grantRoles` (registry) | 60k to 90k | about 8 |
| Record batch per agent (about 10 records) | 400k to 700k | 6 |
| ERC-8004 `register` | 150k to 250k | 5 |
| Prune and regrow | 700k to 1.3M | 1 drill |

Rough total: about 8M to 14M gas. At Sepolia gas prices of 1 to 10 gwei this is about 0.01 to 0.15 Sepolia ETH. Get 0.5 Sepolia ETH to be safe. Registration fee in MockUSDC is free to mint.

Mainnet (ENS-X1): real USDC (about $8 a year for 5+ characters per R-ENS; the matrix says about $5 a year) plus mainnet gas. Owner decision.

## 11. Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Name registers but does not resolve | Zero resolver in the commitment | Pass the real resolver to `makeCommitment` and `register`; assert `getResolver` |
| `register` reverts | No `approve`, or ETH sent as value, or commitment mismatch | Approve MockUSDC; send no value; same arguments as at commit |
| `register` reverts with a commitment-age error | Less than 60 s after commit | Wait 70 s |
| `EACUnauthorizedAccountRoles` on an allowed write | Wrong resource encoding, or role is on a different resolver, or owning the token was assumed to grant resolver roles | Check `hasRoles` with the same resource; look up the resolver fresh |
| Agent can edit keys of another agent | Shared resolver | One resolver per agent |
| ENSIP-25 check fails silently | Wrong ERC-7930 bytes (chain reference length or width) | Unit test with the spec vector |
| `data()` read returns empty | Wrote data with ensjs `setRecords` (no data support) | Use `setData` |
| Cache returns a stale name | Token IDs changed on a role change | Key caches by labelhash |
| ens-cli install fails | Not on npm; preview build only | Use viem or ensjs; keep a fallback |
| Contract account consent fails | Account not deployed, or no ERC-1271 | Deploy it, or leave it out |
| Regrow check fails | Revealed key set does not hash to previous `pq.next` | Stop. Do not write. Owner investigates |
| Reorg removes a write | Read at head | Read finalized blocks for the succession check |
| Bad `payment-preference` | One malformed entry | Clients ignore the whole record. Unit test every entry |

## 12. ens-cli versus viem and ensjs

ens-cli (https://github.com/ensdomains/ens-cli) is experimental and not on npm. Install: `npm i -g "https://pkg.pr.new/ensdomains/ens-cli/@ensdomains/cli@main"`. Reads execute. Writes emit unsigned calldata JSON `{to, data, value}`; we sign and send with viem.

| Task | Tool |
|---|---|
| Check name availability and price | ens-cli (`available`, `price`) |
| Predict the resolver address, first register | ens-cli (`resolver deploy`, `register commit`, `register reveal`), or viem |
| UserRegistry and first subnames by hand | ens-cli (`subregistry deploy`, `subregistry set`, `subname create`) |
| Text records during setup | ens-cli (`set text`, `set batch`) |
| MCP access for the build agent to inspect names | ens-cli `--mcp` (MCP stdio server) |
| Spawn, prune, regrow in code | ensjs 5.4 `wallet/v2` and viem |
| EAC grants | ensjs `grantResolverRoles` or viem |
| Data records (ENSIP-24, 28, 31) | viem only (`setData`, Universal Resolver `data`). No ens-cli data setter seen |
| Forbidden-edit proof | viem with explicit gas |
| All runtime reads in the live app | viem and ensjs |

Keep a viem fallback for every ens-cli step. ens-cli was last updated 6 Nov 2026 per R-ENS.
