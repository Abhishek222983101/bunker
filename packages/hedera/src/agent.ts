// The one way to act as an agent on Hedera: reconciled active key → client.
import type { Client, PrivateKey } from "@hiero-ledger/sdk";
import { db as makeDb, type Db } from "@bunker/db";
import { getClient } from "./client.ts";
import { getActiveKey } from "./keys/active.ts";
import { KeyStore } from "./keys/store.ts";
import { mirror } from "./mirror/client.ts";
import type { AgentName } from "./constants.ts";

export type AgentHandle = { agent: AgentName; accountId: string; key: PrivateKey; client: Client };

export async function asAgent(agent: AgentName, database: Db = makeDb()): Promise<AgentHandle> {
  const { key, accountId } = await getActiveKey(agent, { store: new KeyStore(database), mirror: mirror() });
  return { agent, accountId, key, client: getClient(accountId, key) };
}
