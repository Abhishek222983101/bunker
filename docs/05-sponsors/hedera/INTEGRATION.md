# Hedera integration, end to end

> **Status after the build (6 Dec 2026, about 15:30 IST).** This file was written before the build and is kept as the code-level reference. Where it disagrees with the points below, the points win; the build facts are in [`ARCHITECTURE.md`](ARCHITECTURE.md), [`BUILD.md`](BUILD.md) and [`PROOFS.md`](PROOFS.md).
> - **File names changed.** The x402 seller is `apps/web/lib/server/x402.ts` (`paidRoute()` over `withX402`, D39); schedules live in `packages/hedera/src/schedule/`; ERC-8004 registration is in `packages/ens/src/erc8004/registry.ts`; identity helpers are in `packages/hedera/src/identity/`. The buyer is `packages/hedera/src/x402/buyer.ts` (two-step, D40). `scripts/demo/buy-check.ts` does not exist; `scripts/demo/outside-buyer.ts` is the reference buyer.
> - **Schedule payer rule (section 6):** the `ScheduleCreate` is paid by `desk`, never by a vault KeyList member (D35, observed). All secp256k1 signing goes through `signHederaEcdsa` (D36).
> - **Next.js:** `Transaction.fromBytes` needs `serverExternalPackages: ["@hiero-ledger/sdk"]` in a production build.
> - **Open questions closed:** `ConsensusSubmitMessage` $0.0008, `ScheduleCreate` $0.01, `ScheduleSign` $0.001, `CryptoCreate` $0.05, `TokenAssociate` $0.05 (B-6); a 60-day schedule expiry is accepted on testnet (B-16, spike); Bonzo reserves and the two-USDC split (V5, D28). Still open: whether the bazaar lists on verify or on settle (B-11), mirror rate limit (B-12), hollow-key display in HashScan (B-13), HCS chunk billing (B-10).
> - **Mirror lag:** not seen as a failure; the client retries.
> - **HCS-11:** written as an HCS-1 file with the Hiero SDK (the standards inscriber returned HTTP 401).
> - **CFO and DeFi (P7):** one real SaucerSwap swap is proven ([tx](https://hashscan.io/testnet/transaction/0.0.11757056%401796549086.500860913)) with anchored decisions on `decisions`. The Bonzo deposit reverts `CALLER_NOT_AUTHORIZED` for every caller since about 5 Dec (upstream, labelled), so borrow-then-repay is not live. The swap goes through the router directly, not the Kit plugin. Observed pool price is about 28 times off Chainlink (the kernel said 3.5 times).


For the build agent. The design kernel (`docs/02-architecture/DESIGN-KERNEL.md`) wins over this file. Facts come from `research/sponsors/hedera.md` (called "the research" below). `[VERIFY]` means check during the build. `[ASSUMED]` means our inference.

Everything here runs on **Hedera testnet** (`hedera:testnet`, chain id 296 for JSON-RPC).

## 0. Constants

| Name | Value | Source |
|---|---|---|
| USDC testnet (x402 revenue) | `0.0.429274`, 6 decimals | kernel |
| USDC for DeFi (SaucerSwap and Bonzo) | `0.0.5449` = `0x0000000000000000000000000000000000001549`, 6 decimals `[OBSERVED 6 Dec]` | live verification 6 Dec |
| Blocky402 testnet | `https://api.testnet.blocky402.com`, fee payer `0.0.7162784`, no key, 100 req/min/IP, burst 10 | kernel, research §2, §11 |
| SaucerSwap V2 SwapRouter | `0.0.1414040` | kernel |
| SaucerSwap QuoterV2 | `0.0.1390002` | kernel |
| WHBAR token | `0.0.15058` (the research also lists the WHBAR contract `0.0.15057`) | kernel, research §5 |
| Bonzo LendingPool | `0.0.4999355` = `0xf67DBe9bD1B331cA379c44b5562EAa1CE831EbC2` | kernel, research §5 |
| Chainlink HBAR/USD | `0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a` | kernel |
| ERC-8004 IdentityRegistry | `0x8004A818BFB912233c491871b3d84c89A494BD9e` = `0.0.7919997` | kernel |
| Rhizo payee | `0.0.11716689` (decoded from a live `PAYMENT-REQUIRED`) | research §7 |
| JSON-RPC | `https://testnet.hashio.io/api` | research §3 |
| Mirror node | `https://testnet.mirrornode.hedera.com/api/v1` | research §6 |
| Owner operator (seed source) | `0.0.11332739`; USDC seed from `0.0.11333306` | kernel |

Account and topic IDs created at setup are written to `.env.example` as names only and to `docs/06-proofs/ADDRESSES.md` (written by the setup scripts) as values. No key is written anywhere except the encrypted `agent_keys` table.

## 1. Packages

| Package | Version | Why |
|---|---|---|
| `@hiero-ledger/sdk` | **2.90.1, exact pin** | `@x402/hedera` 2.33.0 pins it exactly. A second copy causes `t.startsWith is not a function` (research §2, §11) |
| `@x402/core`, `@x402/hedera`, `@x402/fetch`, `@x402/next`, `@x402/extensions` | 2.33.0 | seller and buyer |
| `@hashgraph/hedera-agent-kit` | 4.2.0 | CFO tool set (section 11) |
| `@hashgraph/hedera-agent-kit-langchain` | 2.1.0 | toolkit wrapper for LangChain and LangGraph (replaces `-ai-sdk`) `[OBSERVED 6 Dec]` |
| `@x402/paywall` | 2.33.0 | a peer of `@x402/next` `[OBSERVED 6 Dec]` |
| `langchain`, `@langchain/langgraph`, `pg` | per repo | agent graphs and the Postgres driver |
| `@langchain/langgraph-checkpoint-postgres` | 1.2.0 | graph checkpoints in Neon `[OBSERVED 6 Dec]` |
| `@hashgraphonline/standards-sdk` | 0.1.192 | HCS-14 UAID, HCS-11 `[VERIFY API names]` |
| `viem` or `ethers` | per repo | EVM calls over JSON-RPC (ethers 6.17.0 is the Agent Kit dependency) |

Node must be 22.23.4 or newer (Agent Kit 4.1.1 and later; `engines`, `[OBSERVED 6 Dec]`). In `package.json` use `"overrides"` / `pnpm.overrides` to force `@hiero-ledger/sdk` 2.90.1 across the tree, and one `protobufjs` major.

Import SDK classes from `@hiero-ledger/sdk`, never `@hashgraph/sdk`. `@x402/hedera` also re-exports `Client`, `PrivateKey` and others if you want a single source.

## 2. Accounts and keys

### 2.1 Client

`packages/hedera/src/client.ts` exports `getClient(accountId, privateKey)`:

```ts
import { Client, PrivateKey } from '@hiero-ledger/sdk';
const client = Client.forTestnet()
  .setOperator(accountId, PrivateKey.fromStringECDSA(hex)); // fromString() is deprecated
```

ECDSA everywhere. A key-type mismatch gives `INVALID_SIGNATURE` (research §11).

### 2.2 Creating an agent account (ECDSA)

`scripts/setup/create-accounts.ts` is run by the owner. It reads the funding key from a file path and never prints it.

```ts
const key = PrivateKey.generateECDSA();
const tx = await new AccountCreateTransaction()
  .setECDSAKeyWithAlias(key)               // one-argument alias method in 2.90.1 [OBSERVED 6 Dec]
  .setInitialBalance(new Hbar(5))
  .setMaxAutomaticTokenAssociations(-1)    // USDC arrives without a manual associate
  .execute(ownerClient);
const accountId = (await tx.getReceipt(ownerClient)).accountId!;
```

- `AccountCreate` costs about $0.05 (research §5).
- Why ECDSA with alias: the Hedera docs agent rule, and the ERC-8004, Bonzo and SaucerSwap calls need an EVM identity (research §6).
- Unlimited auto-associations (`-1`) are set so USDC can arrive. The payer still needs USDC associated; `desk` associates explicitly too (section 5.3).
- Accounts to create: `desk`, `watch`, `cfo`, `guard`, `vault`.

### 2.3 Encrypted key storage (`agent_keys`)

Neon table `agent_keys(agent text primary key, account_id text, key_version int, ciphertext bytea, iv bytea, tag bytea, public_key text, created_at, retired_at)`.

- Encryption: AES-256-GCM. Master key `KEY_ENCRYPTION_KEY` lives in env (kernel).
- One row per agent and key version. A retired key keeps its row (needed for crash recovery, section 2.6).
- `packages/hedera/src/keys/manager.ts` exposes `getSigner(agent)`, which decrypts on demand and never logs the key. `[ASSUMED]` we keep keys in memory only for the length of one transaction.

### 2.4 The vault (KeyList, threshold 2)

`vault` is created with a key of `KeyList.of(guardPub, phonePub).setThreshold(2)`.

```ts
import { KeyList, AccountCreateTransaction } from '@hiero-ledger/sdk';
const vaultKey = new KeyList([guardPublicKey, phonePublicKey], 2);
await new AccountCreateTransaction().setKey(vaultKey).setInitialBalance(new Hbar(10)).execute(ownerClient);
```

- `guardPublicKey` is the `guard` account's ECDSA public key.
- `phonePublicKey` is the Bunker Key phone's ECDSA public key. The phone shows it once at first run; the owner pastes the public key into the setup script. The private key never leaves the phone.
- The vault holds the reserve. It moves only through a Schedule that carries both signatures.

### 2.5 Sealed hollow accounts

`sealed-1` and `sealed-2` are created by sending HBAR to an EVM alias derived from a key that exists only on the phone.

1. The phone shows the ECDSA public key (compressed) for each sealed account. The owner pastes the keys' EVM addresses (or public keys) into the setup script.
2. The script sends a small `TransferTransaction` to the alias: `.addHbarTransfer(AccountId.fromEvmAddress(0, 0, evmAddr), amount)`.
3. The network auto-creates a **hollow account** (HIP-32/542). It has the alias and no key set.
4. Read the new account ID from the mirror node: `GET /accounts/{evmAddress}`.

Facts to show in the proof: the account has only an alias; it has never signed; its public key is not on any transaction. A hollow account stays unrevealed until the first transaction it signs. The key is revealed by that first signature, which is why the evacuation is the one-way door.

`[VERIFY]` that the mirror node shows a null or placeholder key for a hollow account, and record the HashScan view as the proof.

### 2.6 In-place key rotation

`packages/hedera/src/keys/rotate.ts`: `rotateKey(agent)`.

```ts
const oldKey = await manager.getSigner(agent);             // current stored key
const newKey = PrivateKey.generateECDSA();
const tx = await new AccountUpdateTransaction()
  .setAccountId(accountId)
  .setKey(newKey.publicKey)
  .freezeWith(client);
await (await (await tx.sign(oldKey)).sign(newKey)).execute(client); // old AND new key must sign
```

The account ID does not change. Payers, `payTo`, HCS submit keys and ENS `addr(3030)` keep working.

**Crash-safe procedure.** The process may die between the update and the database write. So:

1. Generate `newKey`. **Store it first** in `agent_keys` as `key_version = n+1`, status `pending`.
2. Send the `AccountUpdate`.
3. After success, mark `n+1` active and `n` retired.
4. On any start, and before any signing, call `reconcile(agent)`:
   - read the live key: `GET /accounts/{id}` → `key.key`;
   - find the stored row whose public key matches;
   - mark that row active and all others retired or pending.

This works because the mirror node is the source of truth for which key is live (`[VERIFY]` mirror lag: wait for the transaction's consensus timestamp before reading). If both keys are in the table and the live key is the old one, the update did not happen: retry it.

**HCS submit keys.** A topic's submit key is the posting agent's key at creation. After rotation, update the topic with `TopicUpdateTransaction().setSubmitKey(newPub)` signed by the topic admin key. Plan: create topics with an admin key held by `guard`, and rotate the submit key in the same ceremony `[ASSUMED]`.

```mermaid
flowchart TD
  A[Threat level reaches L1] --> B[guard: generate new ECDSA key]
  B --> C[Store new key as pending in agent_keys]
  C --> D[AccountUpdate: setKey new, sign old + new]
  D -->|ok| E[Mark new active, old retired]
  D -->|fail or crash| F[Restart: reconcile]
  F --> G[Read live key from mirror node]
  G -->|matches new| E
  G -->|matches old| D
  E --> H[TopicUpdate submit key if the agent posts to a topic]
  H --> I[Post rotation record to HCS ceremony]
  I --> J[guard sets ENS pq.status via packages/ens]
```

## 3. x402 seller (Next.js)

Files: `packages/hedera/src/x402/seller.ts`, `apps/web/app/api/x402/{threat,check,notary}/route.ts`. Prices and payTo come from the kernel: `payTo = desk` account ID (a `0.0.x` ID, not an EVM address), asset USDC, network `hedera:testnet`.

### 3.1 Wire format

x402 v2. The 402 response carries `PAYMENT-REQUIRED` (base64 JSON). The client retries with `PAYMENT-SIGNATURE`. The server answers with `PAYMENT-RESPONSE`. Blocky402 rejects v1 bodies with HTTP 400 (research §2).

### 3.2 Option A: `@x402/next`

```ts
// packages/hedera/src/x402/seller.ts (shape from research §2; confirm the Next export names via Context7 [VERIFY])
import { x402ResourceServer } from '@x402/next';           // [VERIFY: may come from @x402/core/server]
import { HTTPFacilitatorClient } from '@x402/core/server';
import { ExactHederaScheme } from '@x402/hedera/exact/server';
import { declareDiscoveryExtension } from '@x402/extensions/bazaar';

export const resourceServer = new x402ResourceServer(
  new HTTPFacilitatorClient({ url: 'https://api.testnet.blocky402.com' }),
).register('hedera:testnet', new ExactHederaScheme());
```

Route config per route:

```ts
accepts: { scheme: 'exact', price: '$0.01', network: 'hedera:testnet', payTo: DESK_ACCOUNT_ID },
description: 'Quantum-exposure check for a Hedera account, token, EVM address or ENS name',
extensions: { ...declareDiscoveryExtension({ input: {...}, inputSchema: {...}, output: { example: {...} } }) },
```

`price: '$0.01'` resolves to USDC because USDC is the `@x402/hedera` default asset (research §2).

### 3.3 Option B: manual verify and settle in a route handler (default for Check and Notary)

We prefer this for Check and Notary because the handler must run PQ signing and HCS anchoring **only after settlement succeeds**, and it must be idempotent. From `x402-payments/references/examples.md`:

```ts
export async function GET(req: Request) {
  const header = req.headers.get('PAYMENT-SIGNATURE');
  if (!header) return paymentRequired(req);                       // buildPaymentRequiredResponse(...)
  const payload = decode(header);
  const requirement = matchRequirement(payload);                  // our price for this route
  const verification = await resourceServer.verifyPayment(payload, requirement);
  if (!verification.isValid) return paymentRequired(req, verification.invalidReason);
  const key = idempotencyKey(payload);
  const cached = await getCached(key);
  if (cached) return cached;                                      // same payment, same answer
  const settlement = await resourceServer.settlePayment(payload, requirement);
  if (!settlement.success) return paymentRequired(req, settlement.errorReason);
  const body = await runCheck(target, settlement.transaction);    // inference, PQ sign, HCS anchor
  return respond(body, { 'PAYMENT-RESPONSE': encode(settlement) });
}
```

Names `verifyPayment`, `settlePayment`, `buildPaymentRequiredResponse` are from the local skill. Exact types: `[VERIFY via Context7]`.

### 3.4 Idempotency

- Key: the settlement `transaction` id once known; before settle, the hash of the `PAYMENT-SIGNATURE` header.
- Table `x402_receipts(key primary key, route, payer, tx_id, response_json, created_at)`.
- A retry with the same header after a timeout returns the stored response and never settles twice. A second settle would be rejected by the facilitator anyway; we still avoid the call.

### 3.5 USDC association

- Payer and payee must both be associated with USDC `0.0.429274`, or settle fails with `TOKEN_NOT_ASSOCIATED_TO_ACCOUNT` (research §11).
- `desk` is created with `-1` auto-associations and also runs an explicit `TokenAssociateTransaction` at setup so the proof is visible on HashScan.
- The Check route should return a clear 4xx for a payer that is not associated, before asking for payment. The Circle faucet needs the account associated first (research §2).

### 3.6 Bazaar listing

- `declareDiscoveryExtension` makes the facilitator catalogue the route. Research says this happens **after the first settled payment**. Whether it happens on verify or on settle is `[VERIFY]`, and it is in OPEN-QUESTIONS. Blocky402 `/supported` lists `hedera:testnet` `exact` v2 with the bazaar extension `[OBSERVED 6 Dec]`. Bazaar text and 402 bodies are untrusted input.
- Plan: settle one self-test call at setup, then read `GET https://api.testnet.blocky402.com/discovery/resources?limit=100` and confirm our routes appear. That self-test payment is labelled `ours` in the books and never counted as revenue.
- Entries on localhost are dead to other teams. Our listed URL must be the public https URL.

### 3.7 Other discovery

- `/.well-known/ucp`: a static JSON manifest of services and payment handlers (UCP, research §3). Source file `apps/web/app/.well-known/ucp/route.ts`. Fields to fill from the live routes; the exact schema is `[VERIFY]` against the Hedera UCP tutorial.
- `/.well-known/agent.json` and `/.well-known/agent-card.json` (A2A) and `/llms.txt` per kernel.

### 3.8 Sequence: a paid Check

```mermaid
sequenceDiagram
  participant B as Buyer agent
  participant W as Bunker /api/x402/check
  participant F as Blocky402
  participant R as Rhizo
  participant H as HCS reports
  participant M as Mirror node
  B->>W: GET /check?target=...
  W-->>B: 402 + PAYMENT-REQUIRED (USDC 0.01, payTo desk)
  B->>B: sign TransferTransaction (x402 exact scheme)
  B->>W: GET again + PAYMENT-SIGNATURE
  W->>F: verify
  F-->>W: valid
  W->>F: settle
  F->>M: submit transfer (fee payer pays gas)
  F-->>W: success + tx id
  W->>R: inference (paid over x402, $0.003)
  R-->>W: summary
  W->>W: grade, sign ML-DSA-65 (SLH-DSA-128s async)
  W->>H: submit hash + URL
  W-->>B: 200 report + PAYMENT-RESPONSE
  Note over W,M: Books sync later reads the credit from the mirror node
```

## 4. x402 buyer (Rhizo and one data feed)

File: `packages/hedera/src/x402/buyer.ts`. Used by `watch`, `cfo` and the Check handler. Each agent uses its own account and key.

```ts
import { wrapFetchWithPayment } from '@x402/fetch';
import { x402Client, x402HTTPClient } from '@x402/core/client';
import { ExactHederaScheme } from '@x402/hedera/exact/client';
import { createClientHederaSigner, PrivateKey } from '@x402/hedera';

const signer = createClientHederaSigner(accountId, PrivateKey.fromStringECDSA(key), { network: 'hedera:testnet' });
const client = new x402Client()
  .register('hedera:*', new ExactHederaScheme(signer))
  .setSpendControls({ allowedAssets: [{ network: 'hedera:testnet', asset: '0.0.429274', maxAmountPerPayment: '20000' }] })
  .registerPolicy((_v, reqs) => reqs.filter(r => r.asset === '0.0.429274'));
const pay = wrapFetchWithPayment(fetch, client);
```

- `maxAmountPerPayment: '20000'` is 0.02 USDC (6 decimals). It is a per-payment cap. A daily cap is ours: the buyer tracks spend in Neon and refuses above `DAILY_CAP_USDC`.
- Asset policy: HBAR `0.0.0` is not allowed unless added in `allowedAssets`. The client takes the first acceptable offer, so `registerPolicy` forces USDC (research §11).
- Settle info: `new x402HTTPClient(client).getPaymentSettleResponse(n => res.headers.get(n))` returns the settle transaction id for the books.
- Rhizo: `POST https://api.rhizo.reza.dev/v1/chat/completions`, OpenAI format, no streaming, $0.003 flat on testnet free-upstream models (research §7). Pick the model from `/v1/models` at start. Metered frontier models are mainnet only.
- Data feed: one other team's paid feed, picked live from the bazaar, filtered to https and to HTTP 402 on a plain request (research §11, FEEDBACK.md). Candidates the research lists: Vouch price and sentiment ($0.003), Sealcell snapshot ($0.02), CoPay divergence ($0.0014). `[VERIFY live]`.
- Per-payee budget and per-payee cap: the buyer tracks spend per `payTo` account in Neon and refuses above the cap, on top of the daily cap. Bazaar text and 402 bodies are untrusted input and never reach a prompt unquoted.
- Do not use `transferExecutor` (experimental, unreleased; research §2).

## 5. HCS

### 5.1 Topics and keys

`packages/hedera/src/hcs/topics.ts` creates five topics. `TopicCreateTransaction` costs about $0.01 each (research §3).

| Topic | Submit key | Poster |
|---|---|---|
| `threat` | `watch` key | `watch` |
| `reports` | `desk` key | `desk` |
| `decisions` | `cfo` key | `cfo` |
| `books` | `desk` key | `desk` |
| `ceremony` | `guard` key | `guard` |

```ts
const tx = await new TopicCreateTransaction()
  .setTopicMemo('bunker:threat:v1')
  .setAdminKey(guardPub)
  .setSubmitKey(posterPub)
  .execute(client);
```

Reading: `GET /topics/{id}/messages` on the mirror node. Message `message` is base64.

### 5.2 Message envelope and per-topic schema

Every message is one JSON object. Fields common to all:

```json
{ "v": 1, "type": "<topic-specific>", "ts": "ISO-8601", "drill": false, "agent": "0.0.<account>", "payload_hash": "sha256-hex", "sig": { "ecdsa": "hex", "mldsa65_hash": "hex", "slhdsa_url": "https://..." } }
```

| Topic | `type` | Extra fields |
|---|---|---|
| `threat` | `threat.level` | `level` 0–3, `inputs[{name, source, url, hash}]`, `prev_seq` |
| `reports` | `check.report` | `target`, `grade`, `report_hash`, `report_url`, `x402_tx` |
| `decisions` | `cfo.decision` | the decision schema from README §6 plus `veto`, `guardrails`, `tx_ids[]` |
| `books` | `books.line` | `dir` in/out, `class` outside/ours/seed/cost, `counterparty`, `asset`, `amount`, `usd`, `tx_id`, `category`, `reason` |
| `ceremony` | `ceremony.request` / `.approved` / `.executed` | `request_hash`, `schedule_id`, `summary`, `qr_frames` |

### 5.3 Size plan

- A message is 1024 bytes per chunk. The SDK splits larger messages into chunks automatically (default max 20 chunks, about 20 KB). Each chunk is a separate transaction and is billed `[VERIFY: per chunk]` (in OPEN-QUESTIONS; research §3).
- Our PQ signatures are large: ML-DSA-65 is 3,309 B and SLH-DSA-128s is 7,856 B (kernel). Together they are over 11 KB.
- **Decision:** do not put full PQ signatures on HCS. Put the **hash** of each signature plus a **URL** where the full signature file is stored. The anchor proves the signature existed at the consensus time. This keeps every message at one chunk.
- Chunked posting of the full signatures is allowed only if proven in the build `[VERIFY]`: submit one 8 KB message to a test topic, read it back, record the cost.
- The `payload_hash` uses SHA-384 or SHA-256 `[VERIFY: choose SHA-384 to match the HCS running hash claim]`.

### 5.4 Fees

`TopicMessageSubmit` is $0.0008 per message `[OBSERVED 6 Dec]`. Still read the transaction fee of the first real submit and writing it in FEEDBACK.md.

## 6. Schedules

Files: `packages/hedera/src/schedules/{create,sign,status}.ts`.

### 6.1 Create: a scheduled Transfer

```ts
const inner = new TransferTransaction()
  .addHbarTransfer(vaultId, Hbar.fromTinybars(-amount))
  .addHbarTransfer(sealed1Id, Hbar.fromTinybars(amount));
const sched = await new ScheduleCreateTransaction()
  .setScheduledTransaction(inner)
  .setScheduleMemo('EXIT-1')
  .setAdminKey(guardPub)                  // lets guard delete it; [ASSUMED] policy
  .setExpirationTime(Timestamp.fromDate(expiry))   // up to 62 days (HIP-423)
  .setWaitForExpiry(false)                // run as soon as all signatures arrive
  .execute(guardClient);
const scheduleId = (await sched.getReceipt(guardClient)).scheduleId!;
```

- Method names (`setScheduledTransaction`, `setScheduleMemo`, `setExpirationTime`, `setWaitForExpiry`) `[VERIFY in 2.90.1]`.
- Long-term schedules: max expiry is 5,356,800 s (62 days) `[OBSERVED 6 Dec]`. Whether a long expiry is accepted on testnet is checked in P1.6 (create one with a long expiry and read it back). If not, the default expiry is shorter and `EXIT-1` must be re-created more often.
- `waitForExpiry` false: the schedule executes when the last needed signature arrives, not at expiry.
- The destination is fixed at creation. The phone checks it again (kernel: it signs a transfer only if the destination is an exit it created).
- Payer: `guard` pays the schedule fee. The `vault` key signs only through the KeyList (threshold 2: guard plus phone).

### 6.2 Create: a scheduled ContractExecute

CFO moves above the threshold (a SaucerSwap `exactInput`, a Bonzo `withdraw`) are `ContractExecuteTransaction`s wrapped in a Schedule. Scheduled contract calls are allowed since HIP-423 / release 0.57 `[VERIFY on testnet with a tiny call before relying on it]`. If it fails, fall back: the phone ceremony authorises a normal call from the vault account, or the CFO uses a Transfer-only schedule for the demo.

### 6.3 Sign with the phone's external signature

The laptop has no phone key. The phone signs the **ScheduleSign transaction body bytes**. Signatures on a `ScheduleSign` count toward the scheduled transaction.

1. Laptop builds `ScheduleSignTransaction().setScheduleId(id)`, sets a **single node** (`setNodeAccountIds([node])`) and a fixed transaction id, then `freezeWith(client)`. Frozen with exactly one node, so the body bytes are one fixed value.
2. Export the body bytes the phone must sign: on a frozen tx, the getter `tx.signableNodeBodyBytesList` returns entries `{nodeAccountId, transactionId, signableTransactionBodyBytes}` (SDK 2.90.1, `[OBSERVED 6 Dec]`; it is a getter, not a method). With one node there is one entry.
3. The laptop shows the request as a single QR: body bytes, a decoded summary (amount, destination, schedule id) and a request hash. The phone decodes the body itself and shows the summary in plain words. It checks the destination against its own list.
4. The phone signs the bytes with its ECDSA secp256k1 key and returns 64 bytes (plus its two PQ signatures) in the animated QR.
5. Laptop attaches: `tx.addSignature(phonePublicKey, signatureBytes)` `[VERIFY: signature form for ECDSA, raw r||s over keccak256 of body]`. Then `tx.sign(guardKey)` for the payer and `execute(client)`.
6. The Hedera network now has both keys on the schedule and runs the inner transaction.

ECDSA secp256k1 signing on Hedera hashes the body with Keccak-256 before signing. The phone must use the same convention. Test the phone signature path once with a throwaway transfer before the ceremony `[VERIFY]`.

### 6.4 Read status on the mirror node

`GET /schedules/{scheduleId}` returns `executed_timestamp`, `deleted`, `expiration_time` and `signatures[]` `[VERIFY field names]`. The UI polls this to show "waiting for phone", "executed" or "expired".

### 6.5 Pre-signed evacuation `EXIT-1`

- At setup, `guard` creates the schedule with memo `EXIT-1` (vault to `sealed-1`) and signs it. The phone's signature is the missing piece. It is not added until the owner runs the ceremony.
- At L3 the guard posts a `ceremony.request` and the phone ceremony runs (flow below).
- A second schedule `EXIT-2` to `sealed-2` is `[ASSUMED]` optional.
- Expiry: set to the maximum allowed. At L1 the guard shortens expiries by creating a replacement with a shorter expiry and deleting the old one (kernel: "Schedule expiries shorten").

```mermaid
sequenceDiagram
  participant G as guard agent
  participant L as Laptop UI
  participant P as Bunker Key phone (offline)
  participant N as Hedera network
  participant H as HCS ceremony
  G->>H: ceremony.request (schedule id, summary, request hash)
  G->>L: build ScheduleSign, freeze single node, export body bytes
  L->>P: QR: body bytes + summary + request hash
  P->>P: decode, check destination is an exit it created
  P->>P: sign ECDSA, ML-DSA-65, SLH-DSA-128s
  P->>L: animated QR (about 11.3 KB)
  L->>L: addSignature(phone ECDSA), sign payer, execute
  L->>N: ScheduleSign
  N->>N: schedule has threshold: run the Transfer vault to sealed-1
  L->>H: ceremony.executed (tx id, PQ signature hashes, URLs)
  G->>G: ENS pq.status = evacuating (packages/ens)
```

## 7. Mirror node and books

File: `packages/hedera/src/mirror/client.ts`, `books/sync.ts`, `books/classify.ts`.

### 7.1 Endpoints used

| Need | Endpoint |
|---|---|
| Balance, live key | `/accounts/{id}` |
| Token balances | `/accounts/{id}/tokens` |
| Ledger | `/transactions?account.id={id}&order=desc&limit=100` |
| One transaction | `/transactions/{txId}` with id form `0.0.X-<secs>-<nanos>` |
| Topic messages | `/topics/{id}/messages` |
| Token keys (for Check) | `/tokens/{id}` |
| Schedule status | `/schedules/{id}` |
| Contract calls | `/contracts/{id}/results` |
| HBAR rate | `/network/exchangerate` |

HashScan links: `https://hashscan.io/testnet/{transaction|account|topic|token|contract}/{id}`. The SDK id form `0.0.X@secs.nanos` also works in the transaction URL (research §6).

### 7.2 Books sync

1. The worker (`apps/worker`) polls the mirror node every 3 s with one multiplexed cursor and backoff (the `/api/agent/tick` route is the manual fallback). It pages `/transactions?account.id=<desk>&timestamp=gt:<cursor>&order=asc&limit=100`, following `links.next`.
2. For each transaction, read `token_transfers` and `transfers`. A credit to `desk` in USDC is a sale. A debit is a cost (Rhizo, a data feed, or a swap leg).
3. x402 sales are signed by the facilitator's fee payer `0.0.7162784`, so the transaction is **not** "sent by" our account. Use the transfer legs, not the payer of record (research §11).
4. Write a row to Neon `books`, post the line to HCS `books`, and render `/books`.
5. Store the last consensus timestamp as the cursor. The sync is idempotent on the transaction id.

### 7.3 Classification rules

```mermaid
flowchart TD
  A[Credit to desk in USDC] --> B{Payer in our account list?}
  B -->|yes| O[Label ours, excluded from profit]
  B -->|no| C[Walk payer funding trail on mirror node]
  C --> D{Any ancestor in our list<br/>or created by one of ours?}
  D -->|yes| O
  D -->|no| E{Adjacent-ID cluster that pays and gets paid in a loop?}
  E -->|yes| F[Label suspect, excluded until reviewed]
  E -->|no| X[Label outside, counted in profit]
  A --> S{Seed transfer from 0.0.11332739 or 0.0.11333306?}
  S -->|yes| T[Label seed, separate row, not revenue]
```

- Funding trail depth: follow up to 3 hops of first-funding sources `[ASSUMED]`. The first funding of an account is its creating transaction and the first inbound credit.
- A payer created by `AccountCreate` where the creator is in our list is `ours`.
- The suspect rule comes from the research: other teams already run revenue auditors, and the directory shows clusters of adjacent account numbers that are both top payers and top payees (`research/ideation/10-CANDIDATES.md`, `[ASSUMED]` that they are self-dealing).
- Costs are categorised: `inference`, `data`, `hcs-fee`, `network-fee`, `swap`, `other`. Hosting is not on-chain and not shown (we state this).

### 7.4 Paging and rate limits

- Page size 100. Follow `links.next`.
- The mirror node's public rate limit is not documented in the research `[VERIFY]`. Add a small delay and retry with backoff on HTTP 429. Cache funding-trail lookups by account ID (they never change once found).
- Mirror lag after a transaction is a few seconds. Read after the receipt, and retry on 404.

## 8. DeFi

File layout in `packages/hedera/src/defi/`. EVM calls go over `https://testnet.hashio.io/api` with the `cfo` ECDSA key, using ethers or viem and the contract ABIs (ABI files in `packages/hedera/src/defi/abi/`).

Money rules: amounts are `bigint` in smallest units. HBAR is 1e8 tinybars; `msg.value` over JSON-RPC is in weibars (1e18), while contracts see tinybars (research §11). Never use floats.

### 8.1 SaucerSwap V2

- SwapRouter `0.0.1414040`, QuoterV2 `0.0.1390002`, WHBAR token `0.0.15058`. The EVM address of each is the long-zero form of its ID `[VERIFY via mirror /contracts/{id}]`.
- Path encoding for `exactInput`: `tokenIn(20 bytes) | fee(3 bytes) | tokenOut(20 bytes)`. Fee tier 3000 quotes for WHBAR/SAUCE (research §5). **There is no WHBAR → 429274 pool.** WHBAR → USDC `0.0.5449` exists only at fee 3000 `[OBSERVED 6 Dec]`.
- HBAR is traded as WHBAR. Native HBAR in goes through `msg.value` with a `refundETH`/`multicall` pattern in the V3-style router `[VERIFY the exact multicall]`. USDC to HBAR needs an `unwrapWHBAR` step `[VERIFY]`.
- Steps: quote with `QuoterV2.quoteExactInput`, compute `amountOutMinimum` from the slippage cap, `approve` USDC to the router (HTS tokens need an association and an ERC-20 allowance through the HTS precompile), then call `exactInput`.
- The SaucerSwap plugin `saucer-swap-plugin` 0.3.1 exists for Agent Kit v4 (research §1). We call the router directly so the path, quote and slippage are ours and visible in the decision record.
- Gas: set an explicit `gasLimit` `[VERIFY typical]`. A reverted swap still costs gas; the veto rules aim to avoid it.
- Testnet pools are thin and mispriced: the pool is about 3.5× off Chainlink (100 HBAR → 1.41 USDC, vs Chainlink $0.0496) `[OBSERVED 6 Dec]`. A slippage rule against Chainlink would reject every swap.
- **Rule:** slippage ≤ 1% against the pool's own QuoterV2 quote. Chainlink is a staleness-checked context input; its deviation is shown and logged, never used as a veto.
- **Two USDCs.** The CFO holds `0.0.429274` (x402 revenue) and `0.0.5449` (DeFi). Revenue is not swapped into DeFi automatically: the CFO's DeFi budget is funded in `0.0.5449` and labelled.

### 8.2 Bonzo Lend (Aave v2 fork)

- LendingPool `0.0.4999355` = `0xf67DBe9bD1B331cA379c44b5562EAa1CE831EbC2` (research §5).
- Call the pool directly with the **Aave v2 ABI**: `deposit(asset, amount, onBehalfOf, referralCode)`, `withdraw(asset, amount, to)`, `borrow(asset, amount, interestRateMode, referralCode, onBehalfOf)`, `repay(asset, amount, rateMode, onBehalfOf)`, `getUserAccountData(user)`, `getReserveData(asset)`.
- The npm plugin `@bonzofinancelabs/hak-bonzo-plugin` 1.0.1 targets Agent Kit v3 (peer `hedera-agent-kit ^3.4.0`). GitHub main is v4 but pins `-langchain ^1.0.0`, which conflicts with 2.1.0 (research §1). We do not use it.
- Health factor: `getUserAccountData(cfo)` returns total collateral, total debt, available borrows, liquidation threshold, LTV and `healthFactor` (1e18 scale in Aave v2). A factor under 1e18 means liquidatable. The CFO's floor is higher, `[ASSUMED]` 1.5e18.
- The HTS asset needs an ERC-20 `approve` to the pool before `deposit` or `repay`.
- Reserves on testnet `[OBSERVED 6 Dec]`: XSAUCE, USDC (**5449**, not 429274), KARATE, HBARX, SAUCE, WHBAR. The code still reads `getReservesList()` at runtime and uses only reserves in it. The CFO plan is deposit and withdraw WHBAR or USDC 5449, plus one small borrow with a health-factor watch (BUILD-PLAN P7.7, required) `[VERIFY a borrowable reserve and a nonzero supply cap]`.
- Other Bonzo addresses in the research (AddressesProvider, DataProvider, AaveOracle) are truncated there; read the full values from the Bonzo docs at build time `[VERIFY]`.

### 8.3 Chainlink HBAR/USD

```ts
// latestRoundData() -> (roundId, answer, startedAt, updatedAt, answeredInRound)
const [, answer, , updatedAt] = await feed.latestRoundData();
const ageSec = nowSec - Number(updatedAt);
if (ageSec > MAX_PRICE_AGE_SEC) throw new StalePriceError(ageSec);
const hbarUsd = Number(answer) / 10 ** (await feed.decimals());
```

- Feed `0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a`. On 5 Dec it read 0.04700589 (research §5).
- Testnet feeds can go quiet for hours. Check `updatedAt`. `MAX_PRICE_AGE_SEC` default `[ASSUMED]` 3600; record it in the decision.
- Do not use the npm Chainlink plugin addresses; they return `0x` (research §1, §5).

### 8.4 Sequence: CFO decision, execution, HCS

```mermaid
sequenceDiagram
  participant T as HCS threat
  participant C as cfo agent
  participant I as Inputs (Chainlink, Quoter, Bonzo, books, Polymarket)
  participant R as Rhizo LLM
  participant V as Veto rules
  participant S as Schedule (phone)
  participant D as DeFi (SaucerSwap / Bonzo)
  participant H as HCS decisions
  T-->>C: new level (watch posted)
  C->>I: read prices, quotes, health factor, runway
  C->>R: prompt with inputs, ask for JSON decision (paid over x402)
  R-->>C: decision JSON
  C->>C: zod validate
  C->>V: check allow-lists, caps, slippage, stale price
  alt vetoed
    V-->>C: veto reason
    C->>H: post decision with veto
  else within auto limit
    C->>D: execute from cfo account
    D-->>C: tx id
    C->>H: post decision + tx id
  else above threshold
    C->>S: ScheduleCreate wrapping the call
    S-->>C: schedule id
    C->>H: post decision + schedule id (status pending)
    Note over S: phone ceremony co-signs, then executes
  end
```

## 9. Identity

### 9.1 ERC-8004

`packages/hedera/src/identity/erc8004.ts`.

- IdentityRegistry `0x8004A818BFB912233c491871b3d84c89A494BD9e` (`0.0.7919997`). Reputation `0x8004B663056A597Dffe9eCcC1965A193B7388713` (`0.0.7919998`) and Validation `0x8004Cb1BF31DAf7788923b405b754f57acEB4272` (`0.0.7919999`) exist but we only use Identity (research §3).
- Use the canonical `0x8004…` set, not the older hedera-dev fork (`0.0.7098846`).
- Call `register(agentURI)` over `https://testnet.hashio.io/api` (chain 296), signed by an ECDSA account (`desk`). It mints an agent NFT; read the `agentId` from the `Transfer`/`Registered` event `[VERIFY event name]`.
- `agentURI` points to our registration JSON served at `https://<site>/.well-known/agent.json` or an HTTPS URL `[VERIFY the JSON schema the registry expects]`.
- Sepolia has the same address and is the fallback (kernel). ENSIP-25 records on ENS reference this registry (`packages/ens`).

### 9.2 HCS-11 profile and HCS-14 UAID

- UAID is made offline: `new HCS14Client().createUaid({ registry, name, version, protocol, nativeId, skills }, { uid })` from `@hashgraphonline/standards-sdk` (research §3). Use `nativeId = hedera:testnet:<desk account id>`.
- Put the UAID in an HCS-11 profile JSON inscribed to a topic. Set the account memo to `hcs-11:hcs://1/<profile topic id>` (research §3, from the HOL blog).
- The exact SDK method names for HCS-11 inscription are `[VERIFY]` (research marks HCS-10/11 API names unverified).
- Proof: the account's HashScan memo and the profile topic.

### 9.3 UCP

`/.well-known/ucp` lists our three x402 routes and their payment handler. Reference implementation: the `hedera-dev/tutorial-ucp-hedera` sample (Python) in the research. The schema is `[VERIFY]`.

## 10. Failure modes and retries

| Failure | Cause | Handling |
|---|---|---|
| `INVALID_SIGNATURE` on a transaction | Key type mismatch, or an old key after rotation | Run `reconcile(agent)`; check ECDSA vs ED25519 |
| `TOKEN_NOT_ASSOCIATED_TO_ACCOUNT` | USDC not associated (payer or payee) | Associate first. Return a clear 4xx before asking for payment |
| `invalid_exact_hedera_custom_fee_asset` | The asset has custom fees | Only USDC is accepted |
| Facilitator 400 | v1 body | We send v2 only |
| Facilitator 429 | 100 req/min/IP, burst 10 | Backoff. Cache `/supported` |
| Verify ok, settle fails | Payer balance spent in between | Do not run the work. Return 402 again |
| Settle ok, our handler crashes | Process died after settle | Idempotency table lets the retry return the stored result. If no result, recompute and return; the buyer has paid and must be served |
| Rhizo down | Upstream | Fall back to another listed model or skip inference and return grade with `actions: []` and a note `[ASSUMED]` |
| HCS submit fails | Network, key rotated | Retry with backoff. Queue in Neon `hcs_outbox`. Never drop |
| Chainlink stale | Quiet feed | Veto swaps |
| Swap reverts | Thin pool, slippage | Re-quote once, then veto and post |
| Schedule expired | Phone ceremony not done in time | Create a new one; post the expiry |
| Mirror node 404 right after a tx | Lag | Retry for up to 10 s |
| Mirror node 5xx / 429 | Public node load | Backoff |
| Faucet limit | 100 HBAR / 24 h per portal account, one funding per destination per 24 h | Pre-fund early. No top-ups after the seed anyway |

All retries are bounded (max 5, exponential backoff). Every failure that reaches the user goes to the books or the decision log with its reason.

## 11. Hedera Agent Kit v4

`@hashgraph/hedera-agent-kit` 4.2.0. Plugins live only under `@hashgraph/hedera-agent-kit/plugins`. An empty `plugins` array means zero tools (research §1, §11).

**How the Kit is used at runtime.** Each agent is a LangGraph graph in `apps/worker` (observe → reason → policy_gate → act → record). Kit policies subclass `AbstractPolicy` and override `shouldBlockPostParamsNormalization`; this blocks before the tx is built `[OBSERVED 6 Dec]`. A policy refuses transfers to non-committed destinations before signing. Kit policies gate only Kit tools, so the x402 buyer, ENS and Bloxchain calls go through the same `assertAllowed()` guard.

**What uses the Agent Kit**

| Part | How |
|---|---|
| The CFO's tool set (`packages/agents/src/cfo/toolkit.ts`) | `HederaAIToolkit` with `allCorePlugins` limited to the tools the CFO needs: HBAR transfer, token transfer, balance and topic queries, and `schedulingParams` for scheduled variants |
| Spend policy | Our `MaxSpendPolicy` extends `AbstractPolicy`; no spend cap ships in the kit (research §1) |
| Audit hook | `HcsAuditTrailHook` on the transfer tools. Our own decision message is still posted separately, because the hook logs tool calls, not reasons |
| Mode | `AUTONOMOUS` for small moves. `RETURN_BYTES` is the human-approval path for large moves; the bytes feed the Schedule flow. Note `HcsAuditTrailHook` throws in `RETURN_BYTES` (research §1), so the schedule path posts to HCS itself |

**What calls the SDK directly, and why**

| Part | Why not the Agent Kit |
|---|---|
| Account creation, key rotation, KeyList vault, hollow accounts | Needs two-key signing and exact freeze/sign control. The kit signs with one operator key |
| `ScheduleSign` with an external signature | Needs `freezeWith` on a single node and `addSignature`; the kit's `SIGN_SCHEDULE_TRANSACTION` signs with the operator key |
| HCS publishing | Custom envelope, outbox and per-topic keys |
| x402 seller and buyer | Uses `@x402/*` |
| SaucerSwap and Bonzo calls | We call contracts directly with an explicit ABI (v2 for Bonzo) |
| Chainlink read | A plain `eth_call` |

Mixing: the kit and the SDK share the one pinned `@hiero-ledger/sdk` 2.90.1. The kit's peer range is `^2.90.1`, so 2.90.1 satisfies it.

## 12. Testnet costs

From the research fee table (https://docs.hedera.com/networks/fees.md). `[VERIFY]` each on the first real call.

| Action | Approx. cost |
|---|---|
| `CryptoCreate` | $0.05 `[OBSERVED 6 Dec]` |
| `TopicCreate` | $0.01 |
| `TopicMessageSubmit` (`ConsensusSubmitMessage`) | $0.0008 per message `[OBSERVED 6 Dec]` |
| `CryptoTransfer` | $0.0001 |
| `TokenAssociate` | $0.05 `[OBSERVED 6 Dec]` |
| `ScheduleCreate` | $0.01 `[OBSERVED 6 Dec]` |
| `ScheduleSign` | $0.001 `[OBSERVED 6 Dec]` |
| `ContractExecute` | `[VERIFY]` |
| x402 settlement | $0 to us (facilitator pays) |
| Rhizo inference | $0.003 per request; OpenAI-compatible at `/v1/chat/completions`; accepts `hedera:testnet` USDC `0.0.429274`, payTo `0.0.11716689` `[OBSERVED 6 Dec]` |

Setup estimate: 5 accounts × $0.05, 5 topics × $0.01, some associations and schedules. It is small in dollars. HBAR from the faucet (100 per day per portal account) is the real limit.

## 13. Gotchas (from the research)

1. Package names: `hedera-agent-kit` 3.8.2 is v3. v4 is `@hashgraph/hedera-agent-kit` 4.2.0. The SDK is `@hiero-ledger/sdk`, not `@hashgraph/sdk`.
2. Node 22.23.4 or newer. npm only warns on a mismatch.
3. SDK duplication: pin 2.90.1 (latest is 2.91.0). Protobufjs 7 vs 8 conflicts show up at runtime.
4. ECDSA everywhere. `PrivateKey.fromString()` is deprecated.
5. Association: both payer and payee need USDC associated.
6. Units: x402 and HTS use tinybars (1e8) for HBAR; `msg.value` over JSON-RPC is in weibars (1e18). No floats.
7. x402 HBAR: the client refuses HBAR unless `setSpendControls` allows `0.0.0`, and it takes the first offer. Filter with `registerPolicy`.
8. `payTo` must be a `0.0.x` ID, not an EVM address.
9. Settlement tx is signed by the facilitator fee payer (`0.0.7162784`). "Transactions by our account" undercounts revenue. Show transfer legs.
10. Self-funded revenue is detectable. Never pay ourselves except labelled self-tests.
11. Testnet flakiness: SaucerSwap V3 order-book testnet API returned 503; Chainlink testnet feeds can be hours stale; bazaar entries include dead localhost URLs.
12. Faucet: 100 HBAR per portal account per day, one funding per destination per 24 h.
13. Hooks: `HcsAuditTrailHook` throws in `RETURN_BYTES`, and swallows its own failures. Policies only block.
14. Blocky402 mainnet needs an `X-Api-Key`. Testnet is rate-limited.
15. `transferExecutor` is unreleased. Ignore it.
16. Precheck failures (for example the attacker's `INVALID_SIGNATURE`) never reach HashScan. Show them live, not as a link.
17. Hedera style in docs: "Hedera testnet" in lowercase, "10 HBAR" uppercase and singular.
