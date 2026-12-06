// CRUD on agent_keys. Private keys only ever leave this module decrypted, in memory, for one signing call.
import { and, desc, eq } from "drizzle-orm";
import { PrivateKey } from "@hiero-ledger/sdk";
import { agentKeys, type Db } from "@bunker/db";
import { encryptSecret, decryptSecret } from "./crypto.ts";

export type Chain = "hedera" | "base" | "sepolia";
export type KeyStatus = "pending" | "active" | "retired" | "failed";
export type StoredKey = typeof agentKeys.$inferSelect;

const aadOf = (agent: string, chain: Chain, version: number) => `bunker/agent_keys/${agent}/${chain}/${version}`;

export class KeyStore {
  constructor(private readonly db: Db) {}

  async list(agent: string, chain: Chain = "hedera"): Promise<StoredKey[]> {
    return this.db.select().from(agentKeys).where(and(eq(agentKeys.agent, agent), eq(agentKeys.chain, chain))).orderBy(desc(agentKeys.version));
  }

  /** Stores a new ECDSA key as `pending` (crash-safe: written BEFORE any chain update). */
  async put(agent: string, key: PrivateKey, opts: { chain?: Chain; status?: KeyStatus; accountId?: string } = {}): Promise<StoredKey> {
    const chain = opts.chain ?? "hedera";
    const version = ((await this.list(agent, chain))[0]?.version ?? 0) + 1;
    const [row] = await this.db.insert(agentKeys).values({
      agent, chain, version,
      accountId: opts.accountId ?? null,
      keyType: "ECDSA_SECP256K1",
      publicKey: key.publicKey.toStringRaw(),
      encPrivateKey: encryptSecret(key.toBytesRaw(), aadOf(agent, chain, version)),
      status: opts.status ?? "pending",
    }).returning();
    return row!;
  }

  async setStatus(id: number, status: KeyStatus, accountId?: string) {
    await this.db.update(agentKeys).set({ status, ...(accountId ? { accountId } : {}) }).where(eq(agentKeys.id, id));
  }

  /** Decrypts a stored row into an SDK key. Callers must not log or persist the result. */
  unseal(row: StoredKey): PrivateKey {
    return PrivateKey.fromBytesECDSA(decryptSecret(row.encPrivateKey, aadOf(row.agent, row.chain as Chain, row.version)));
  }
}
