# Bloxchain: architecture

How Bunker uses Bloxchain end to end. Canonical names: `docs/02-architecture/DESIGN-KERNEL.md` (Bloxchain section). Decisions: `docs/04-build/DECISIONS.md`.

## The idea
Bunker's rule: agents can pull the alarm, never pick the exit. On Base the vault enforces it in contract state. Agents may request routine payments inside a whitelist. Anything sensitive waits for a human reviewer (the offline phone). The guard can only tighten (remove permissions); it cannot loosen.

```mermaid
flowchart LR
  subgraph Actors
    OWN[OWNER wallet<br/>setup scripts only]
    REQ[AGENT_REQUESTER<br/>agent key, request only]
    BRC[BROADCASTER<br/>relayer, server key]
    REV[REVIEWER<br/>Bunker Key phone]
    REC[RECOVERY<br/>phone recovery address]
    GRD[guard agent]
  end
  subgraph Base Sepolia 84532
    FAC[Official BasicFactory<br/>0xd0B7...8Da8]
    BV[Bunker Vault<br/>BasicAccount clone]
    CV[Client Vault demo<br/>BasicAccount clone]
    USDC[USDC 0x036C...3dCF7e<br/>whitelisted target]
  end
  OWN -- owner-signed batches: whitelist, roles --> BRC
  FAC -- cloneBloxDeterministic --> BV
  FAC -- cloneBloxDeterministic --> CV
  REQ -- SIGN_META_REQUEST_AND_APPROVE --> BRC
  BRC -- requestAndApprove / executeWithTimeLock --> BV
  BV -- transfer, whitelist checked --> USDC
  REV -- SIGN_META_APPROVE / CANCEL, raw digest --> BRC
  BRC -- meta-approve / meta-cancel --> BV
  GRD -- sealed pre-signed lockdown blob --> BRC
  BRC -- lockdown batch --> CV
  BRC -- lockdown batch --> BV
  REC -. timelocked ownership takeover, never tested live .-> BV
```

## Components
| Part | What | ID or address |
|---|---|---|
| Official factory | BasicFactory, resolved in code by `resolveOfficialNetwork(official, 84532)`; catalog `createx-v1.1.0`; mint gas limit 16,777,216 | `0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8` |
| BasicAccount implementation | The clone target | `0xcD82b509a099B69e612eBC8c20bBe9f900b17402` |
| Bunker Vault | Operating float for routine provider payments; index 0; timelock 86,400 s | `0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6` |
| Client Vault (demo) | Labelled demo client; index 1; the lockdown target | `0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f` |
| Owner wallet | OWNER and the mint `msg.sender`; key read by path in setup scripts, never deployed | `0x2D1633390D55b96Ae51Dc49b419163Ff7b969e41` |
| BROADCASTER | Relayer key (encrypted in `agent_keys`, agent `blox-broadcaster`) | `0x392604c3f7CeCf79DfEb5c966e100ea7E9ecB622` |
| AGENT_REQUESTER | Requester key (agent `blox-requester`) | `0x38B52B9A5d82604Ac506e678A23683EA7e54284e` |
| REVIEWER | Dev key `0xF162a2625cf6e465f8d407B6392427b31152f5EC` was used first and revoked; now the phone's `evm_reviewer` address (both vaults) | tx [Bunker](https://sepolia.basescan.org/tx/0x60b8aa37e8e453ac5357048bde20a724841f07a04230d394f9e10a3077cb75c8), [Client](https://sepolia.basescan.org/tx/0x2f161755a55be389bc7f710d23b9665ef3532c8998aacc1d33daeb5f5b6d9417) |
| RECOVERY | The phone's `recovery_addr`, read back with `getRecovery()`; never tested live | `0x628443283C0b029b64601C93Bc035488D2DBFD95` |
| Whitelisted token | Circle USDC on Base Sepolia (checked on chain, `symbol()` = USDC) | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Non-whitelisted proof token | OP-stack WETH predeploy, never funded | `0x4200000000000000000000000000000000000006` |

## Who can do what
| Role | Holder | Selector | Actions |
|---|---|---|---|
| OWNER | owner wallet, setup scripts only | guard and role batch handlers | `SIGN_META_REQUEST_AND_APPROVE` (no grant on `transfer`) |
| BROADCASTER | relayer key | handlers and `transfer` | `EXECUTE_META_REQUEST_AND_APPROVE`, `EXECUTE_META_APPROVE`, `EXECUTE_META_CANCEL` only; never a sign half |
| RECOVERY | phone recovery address | none | only takes ownership through the timelock |
| AGENT_REQUESTER | requester key | `transfer`, `requestAndApproveExecution`, `executeWithTimeLock` | `SIGN_META_REQUEST_AND_APPROVE`, `EXECUTE_TIME_DELAY_REQUEST`; no approve, no cancel |
| REVIEWER | phone | `transfer`, approve and cancel handlers | `SIGN_META_APPROVE`, `SIGN_META_CANCEL`; cannot create a request |

## Flows
```mermaid
sequenceDiagram
  participant A as AGENT_REQUESTER
  participant R as BROADCASTER
  participant V as Vault
  participant P as REVIEWER (phone)
  A->>R: signed routine request
  R->>V: requestAndApproveExecution
  V-->>R: USDC transfer, inner COMPLETED
  A->>R: signed withdrawal request
  R->>V: executeWithTimeLock
  V-->>V: PENDING (1 day minimum)
  alt phone approves
    P->>R: SIGN_META_APPROVE (raw digest)
    R->>V: approve with meta-tx (skips the wait)
    V-->>R: COMPLETED
  else phone cancels
    P->>R: SIGN_META_CANCEL
    R->>V: cancel with meta-tx
    V-->>R: CANCELLED
  end
  A->>V: approve own withdrawal, simulationMode skip
  V-->>A: revert NoPermission (mined)
```

| Flow | How it runs | Proof |
|---|---|---|
| Routine | whitelisted target and selector; inner `COMPLETED` | [0.5 USDC](https://sepolia.basescan.org/tx/0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2) |
| Sensitive | `executeWithTimeLock` gives PENDING; meta-approve or meta-cancel by REVIEWER | [PENDING](https://sepolia.basescan.org/tx/0xbf812a3bb4bc8a57e8c84fa5c8f148938033e899c4df5fc1adb88333a34f3fb7) then [CANCELLED](https://sepolia.basescan.org/tx/0x87024ec6d01ab4141ca0214e0bdcc345c85afb1e90d393e3375fb0c92c499c19) |
| Rejected | strict pre-flight names the error, then `simulationMode: 'skip'` with explicit gas mines the revert | [NoPermission](https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76), [TargetNotWhitelisted](https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7) |
| Lockdown | remove USDC from the `transfer` whitelist and revoke the requester wallet; owner, broadcaster, recovery and reviewer are untouched | [whitelist removed](https://sepolia.basescan.org/tx/0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633), [requester revoked](https://sepolia.basescan.org/tx/0xf2aceafd2cc3d2b6c0836190787f1bb7d990058982945ccecf35fe513667c8ef), then [NoPermission](https://sepolia.basescan.org/tx/0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3) |

### Lockdown path
At L3 the guard (no LLM) reads the owner's sealed pre-signed blob (AES-GCM, key `blox.lockdown.presigned.<vault lowercase>` in kv), checks the owner's nonce and the deadline, and hands it to the relayer. A stale or missing blob becomes `needs_owner` with the command to re-sign. The guard code never holds the owner key. The drill fired it on the Client Vault, which is re-armed afterwards (rearm: [guard batch](https://sepolia.basescan.org/tx/0xd334e2f5d614fce2867fba1d01b72507d9e5fc77a481c038c5a70e980c993be2), [role batch](https://sepolia.basescan.org/tx/0x97b03a61dd3f82f0127c5f8de5532fbd5af5fb1f658db5456d12be054bdf61c8)).

### Phone path
The phone receives the unsigned meta-tx digest from `/ceremony`, shows plain words and signs the 32-byte digest RAW (65 bytes r||s||v). The server recovers the address, requires it to equal the paired `evm_reviewer`, and the relayer broadcasts. The phone says "Unverifiable" because it cannot tie the digest to the displayed withdrawal (V10).

## Why these choices
| Choice | Why | Link |
|---|---|---|
| Bunker Vault holds only a float; the reserve stays in the Hedera vault | Bloxchain gates by target and selector, not by amount or recipient; the float bounds the loss | D25 |
| Headline rejection is separation of duties (`NoPermission`) | A stolen agent key still cannot approve its own request; does not overclaim on recipient or amount | D33 |
| Lockdown signed right before each take, bound to owner nonce | Proven in the P5.0 spike | D19, D44 |
| Vault linked in ENS by text record, not by consent | BasicAccount has no ERC-1271 | D20 |
| Official BasicAccount clones only | Extending is optional; less risk | BLX-H6 |
| Separate relayer and signer roles | A role may not mix sign and execute halves (`ConflictingMetaTxPermissions`) | lane notes |

## Where the sponsor's own UI fits
The hosted Bloxchain app shows Policies, Approvals and History for the same account (named in the plan; not captured as a proof).
