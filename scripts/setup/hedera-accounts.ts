// P1.3 — create desk/watch/cfo/guard (ECDSA + EVM alias), store keys encrypted, associate USDC, seed once.
// Idempotent: skips agents already in the registry. Owner keys are read by path and never printed.
import "../lib/env.ts";
import {
  AccountCreateTransaction, TokenAssociateTransaction, TransferTransaction, Hbar, PrivateKey, AccountId, TokenId,
} from "@hiero-ledger/sdk";
import { db as makeDb } from "@bunker/db";
import {
  AGENTS, SEED, USDC, OWNER_SOURCES, KeyStore, getClient, parseEcdsaKey, readRegistry, writeRegistry, hashscan, mirror,
} from "@bunker/hedera";
import { readFromEnvFile, setEnv } from "../lib/env.ts";

const db = makeDb();
const store = new KeyStore(db);
const operatorKey = parseEcdsaKey(readFromEnvFile("SEED_SOURCE_ENV_FILE", "HEDERA_OPERATOR_KEY"));
const buyerKey = parseEcdsaKey(readFromEnvFile("SEED_SOURCE_ENV_FILE", "HEDERA_BUYER_KEY"));
const operator = getClient(OWNER_SOURCES.operator, operatorKey);
const buyer = getClient(OWNER_SOURCES.demoBuyer, buyerKey);

const reg = await readRegistry(db);
const seedTxs: string[] = [...(reg.seedTxs ?? [])];

for (const agent of AGENTS) {
  const existing = reg.accounts[agent];
  if (existing) { console.log(`= ${agent.padEnd(5)} ${existing.id} (exists)`); continue; }

  const key = PrivateKey.generateECDSA();
  const row = await store.put(agent, key, { status: "pending" }); // stored BEFORE the chain call (crash-safe)
  try {
    const resp = await new AccountCreateTransaction()
      .setECDSAKeyWithAlias(key)
      .setInitialBalance(Hbar.fromTinybars(SEED[agent].hbar.toString()))
      .setMaxAutomaticTokenAssociations(-1)
      .setAccountMemo(`bunker:${agent}`)
      .execute(operator);
    const receipt = await resp.getReceipt(operator);
    const accountId = receipt.accountId!.toString();
    await store.setStatus(row.id, "active", accountId);
    const evm = `0x${key.publicKey.toEvmAddress()}`;
    seedTxs.push(resp.transactionId.toString());

    // Explicit USDC association: visible on HashScan, and x402 settle needs it on both sides.
    const agentClient = getClient(accountId, key);
    const assoc = await (await new TokenAssociateTransaction().setAccountId(AccountId.fromString(accountId))
      .setTokenIds([TokenId.fromString(USDC.id)]).freezeWith(agentClient).sign(key)).execute(agentClient);
    await assoc.getReceipt(agentClient);
    agentClient.close();

    await writeRegistry(db, (r) => ({ ...r, accounts: { ...r.accounts, [agent]: { id: accountId, evm, createdTx: resp.transactionId.toString() } } }));
    setEnv({ [`${agent.toUpperCase()}_ACCOUNT_ID`]: accountId });
    console.log(`+ ${agent.padEnd(5)} ${accountId}  ${hashscan.account(accountId)}`);
  } catch (e) {
    await store.setStatus(row.id, "failed");
    throw e;
  }
}

// USDC seed from the labelled demo buyer (one transfer, all agents). Skipped if already done.
const after = await readRegistry(db);
if (!after.seedTxs?.some((t) => t.startsWith(OWNER_SOURCES.demoBuyer))) {
  const tx = new TransferTransaction().setTransactionMemo("bunker seed (labelled: owner source)");
  let total = 0n;
  for (const agent of AGENTS) {
    const amt = SEED[agent].usdc;
    if (!amt) continue;
    tx.addTokenTransfer(TokenId.fromString(USDC.id), AccountId.fromString(after.accounts[agent]!.id), Number(amt));
    total += amt;
  }
  tx.addTokenTransfer(TokenId.fromString(USDC.id), AccountId.fromString(OWNER_SOURCES.demoBuyer), -Number(total));
  const resp = await tx.execute(buyer);
  await resp.getReceipt(buyer);
  seedTxs.push(resp.transactionId.toString());
  console.log(`+ USDC seed ${Number(total) / 1e6} USDC  ${hashscan.tx(resp.transactionId.toString())}`);
}
await writeRegistry(db, (r) => ({ ...r, seedTxs }));

// Read back from the mirror (the source of truth).
await new Promise((r) => setTimeout(r, 4000));
const final = await readRegistry(db);
for (const agent of AGENTS) {
  const a = await mirror().account(final.accounts[agent]!.id);
  const usdc = a?.balance.tokens.find((t) => t.token_id === USDC.id)?.balance ?? 0;
  console.log(`  ${agent.padEnd(5)} ${final.accounts[agent]!.id}  ${(a!.balance.balance / 1e8).toFixed(2)} HBAR  ${(usdc / 1e6).toFixed(2)} USDC  key=${a?.key?._type}`);
}
operator.close(); buyer.close();
