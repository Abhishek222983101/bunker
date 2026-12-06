// Public Hedera IDs created by setup scripts live in Neon kv ("hedera.registry"), so the web app and worker
// read them without redeploys. .env holds copies for scripts. No secrets here.
import { eq } from "drizzle-orm";
import { kv, type Db } from "@bunker/db";
import type { AgentName, TopicName } from "./constants.ts";

export type Registry = {
  accounts: Partial<Record<AgentName | "vault" | "sealed-1" | "sealed-2", { id: string; evm?: string; createdTx?: string }>>;
  topics: Partial<Record<TopicName, { id: string; createdTx?: string }>>;
  booksOpenAt?: string; // consensus timestamp: everything earlier is "seed"
  seedTxs?: string[];
};

const KEY = "hedera.registry";

export async function readRegistry(db: Db): Promise<Registry> {
  const [row] = await db.select().from(kv).where(eq(kv.key, KEY));
  return (row?.value as Registry) ?? { accounts: {}, topics: {} };
}

export async function writeRegistry(db: Db, patch: (r: Registry) => Registry): Promise<Registry> {
  const next = patch(await readRegistry(db));
  await db.insert(kv).values({ key: KEY, value: next }).onConflictDoUpdate({ target: kv.key, set: { value: next } });
  return next;
}
