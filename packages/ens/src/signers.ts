// Agent signing keys as viem accounts. Sepolia keys are generated straight into the encrypted `agent_keys` store (chain "sepolia");
// the Hedera ECDSA key of an agent is the same secp256k1 key as its EVM alias, so it signs ENSIP-28 consents (chain 296) and ERC-8004 calls.
import { PrivateKey } from "@hiero-ledger/sdk";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { db as makeDb, type Db } from "@bunker/db";
import { KeyStore, asAgent, type AgentName } from "@bunker/hedera";

const toAccount = (key: PrivateKey): PrivateKeyAccount => privateKeyToAccount(`0x${key.toStringRaw()}`);

/** The agent's active Sepolia key, created on first use. Never logged. */
export async function sepoliaSigner(agent: string, db: Db = makeDb(), opts: { create?: boolean } = {}): Promise<PrivateKeyAccount> {
  const store = new KeyStore(db);
  const active = (await store.list(agent, "sepolia")).find((r) => r.status === "active");
  if (active) return toAccount(store.unseal(active));
  if (!opts.create) throw new Error(`no Sepolia key for ${agent}; run scripts/setup/ens-keys.ts`);
  const row = await store.put(agent, PrivateKey.generateECDSA(), { chain: "sepolia", status: "active" });
  return toAccount(store.unseal(row));
}

/** The agent's Hedera ECDSA key as an EVM account (its alias on chain 296). */
export async function hederaSigner(agent: AgentName, db: Db = makeDb()): Promise<PrivateKeyAccount> {
  const h = await asAgent(agent, db);
  h.client.close();
  return toAccount(h.key);
}
