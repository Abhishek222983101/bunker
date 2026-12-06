// What the ENS phase created, in Neon kv "ens.names" (public addresses and tx hashes only). Other lanes read it instead of hard-coding.
import { eq } from "drizzle-orm";
import { db as makeDb, kv, type Db } from "@bunker/db";
import type { Address, Hex } from "viem";

export type AgentNameState = {
  label: string;
  name: string;
  resolver: Address;
  resolverTx?: Hex;
  createTx?: Hex;
  /** Agent whose Sepolia key writes this name's operational records (watch, guard), when one exists. */
  operator?: string;
};

export type EnsState = {
  parent: string;
  parentRegisterTx?: Hex;
  parentCommitTx?: Hex;
  ownerResolver?: Address;
  userRegistry?: Address;
  userRegistryTx?: Hex;
  setSubregistryTx?: Hex;
  agents: Record<string, AgentNameState>;
  /** Sepolia EVM address per agent key (watch, guard, watch-backup, ...). */
  keys: Record<string, Address>;
  /** ERC-8004 registration per ENS label (check and notary share the desk registration under `check`). */
  erc8004: Record<string, { chainId: number; registry: Address; agentId: string; registerTx: Hex; agentURI: string }>;
  /** Free-form proof pointers other lanes may show (tx hashes per phase). */
  txs: Record<string, Hex | string>;
};

const KEY = "ens.names";
const empty = (parent: string): EnsState => ({ parent, agents: {}, keys: {}, erc8004: {}, txs: {} });

export async function readEnsState(parent: string, db: Db = makeDb()): Promise<EnsState> {
  const [row] = await db.select().from(kv).where(eq(kv.key, KEY));
  return { ...empty(parent), ...(row?.value as Partial<EnsState> | undefined) };
}

export async function writeEnsState(parent: string, patch: (s: EnsState) => EnsState, db: Db = makeDb()): Promise<EnsState> {
  const next = patch(await readEnsState(parent, db));
  await db.insert(kv).values({ key: KEY, value: next }).onConflictDoUpdate({ target: kv.key, set: { value: next } });
  return next;
}
