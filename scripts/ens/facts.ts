// Gathers the public facts the ENS record builders need: agent keys, PQ commitments, the phone pairing. Shared by the setup scripts.
import { eq } from "drizzle-orm";
import { db as makeDb, kv } from "@bunker/db";
import { pqPublic, readRegistry, type AgentName } from "@bunker/hedera";
import { PQ_ALG, formatCommitment, formatPqKey, keySetCommitment, type FleetLabel, type Address } from "../../packages/ens/src/index.ts";

export const ORIGIN = process.env.APP_ORIGIN ?? "https://bunker-delta-two.vercel.app";

/** The Hedera agent behind each ENS label (`key` is the owner's phone, not an agent). */
export const AGENT_OF: Record<FleetLabel, AgentName | null> = { watch: "watch", check: "desk", notary: "desk", cfo: "cfo", guard: "guard", key: null };

export type Pairing = { evm_reviewer: Address; mldsa_pk: string; slh_pk: string; pq_next: string };

export async function readPairing(): Promise<Pairing> {
  const [row] = await makeDb().select().from(kv).where(eq(kv.key, "pairing"));
  if (!row) throw new Error("no phone pairing in kv; pair the Bunker Key first");
  return row.value as Pairing;
}

export async function pqFacts(label: FleetLabel): Promise<{ alg: string; key: string; next: string }> {
  const agent = AGENT_OF[label];
  if (!agent) {
    const p = await readPairing();
    return { alg: PQ_ALG, key: formatPqKey(keySetCommitment(p.mldsa_pk, p.slh_pk), `${ORIGIN}/api/data/ens/owner-keys`), next: formatCommitment(p.pq_next) };
  }
  const keys = await pqPublic(makeDb(), agent);
  const cur = keys.find((k) => k.status === "current");
  const nxt = keys.find((k) => k.status === "next");
  if (!cur || !nxt) throw new Error(`PQ keys for ${agent} are missing a current or next generation`);
  return { alg: PQ_ALG, key: formatPqKey(cur.commitment, `${ORIGIN}/api/r/keys/${agent}`), next: formatCommitment(nxt.commitment) };
}

export async function hederaFacts() {
  return readRegistry(makeDb());
}
