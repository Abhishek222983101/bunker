// Fleet lifecycle (ENS-H2/H3, INTEGRATION §8). The orchestrator (guard's Sepolia key, holder of ROLE_REGISTRAR | ROLE_UNREGISTER) spawns a
// subname with its own resolver, prunes it, and regrows it from the owner's committed `pq.next`. Records go in through the resolver's
// `initialize` calls, so the orchestrator never needs a setter role and never writes `pq.next`.
import type { Address, Hex, PublicClient, WalletClient } from "viem";
import { deployResolver } from "./resolver.ts";
import { createSubname, pruneSubname } from "./fleet.ts";
import { recordCalls, type RecordSet } from "../records/write.ts";
import { KEY } from "../records/keys.ts";
import { readText, findResolver, clearEnsCache } from "../resolve/read.ts";
import { formatCommitment, parseCommitment } from "../pq/commitment.ts";

export type SpawnInput = { registry: Address; owner: Address; label: string; name: string; purpose: string; records: RecordSet };
export type Spawned = { resolver: Address; resolverTx: Hex; createTx: Hex };

export async function spawnSubname(orchestrator: WalletClient, pub: PublicClient, o: SpawnInput): Promise<Spawned> {
  const dep = await deployResolver(orchestrator, pub, { admin: o.owner, purpose: o.purpose, calls: recordCalls(o.name, o.records) });
  const createTx = await createSubname(orchestrator, pub, { registry: o.registry, label: o.label, owner: o.owner, resolver: dep.address });
  clearEnsCache();
  return { resolver: dep.address, resolverTx: dep.tx, createTx };
}

/** Prunes the subname; its resolver and records stay on chain, orphaned (never reuse it for a compromised identity). */
export async function pruneAgent(orchestrator: WalletClient, pub: PublicClient, o: { registry: Address; label: string; name: string }): Promise<{ tx: Hex; resolvesAfter: boolean }> {
  const tx = await pruneSubname(orchestrator, pub, { registry: o.registry, label: o.label });
  clearEnsCache();
  return { tx, resolvesAfter: (await findResolver(pub, o.name)) !== null };
}

export type RegrowInput = SpawnInput & {
  /** Commitment (hex) of the revealed successor key set. */
  revealedCommitment: string;
  /** Records restored on the new resolver; `pq.key`, `pq.status` and `pq.next` are set here, not by the caller. */
  restore: RecordSet;
};

/**
 * Regrow after a drill compromise: the revealed key set must hash to the `pq.next` the name published while calm (read live, before the prune).
 * Then prune, deploy a fresh resolver, re-create the label and restore the records with pq.key = revealed set and pq.status = succeeded.
 * `pq.next` is left empty: only the owner commits the next successor.
 */
export async function regrowSubname(orchestrator: WalletClient, pub: PublicClient, o: RegrowInput): Promise<{ pruneTx: Hex; spawned: Spawned; previousNext: string }> {
  const previousNext = parseCommitment(await readText(pub, o.name, KEY.pqNext));
  if (!previousNext) throw new Error(`${o.name} has no pq.next commitment to regrow from`);
  if (previousNext !== o.revealedCommitment.toLowerCase()) throw new Error(`revealed key set ${o.revealedCommitment.slice(0, 12)} does not hash to the committed pq.next ${previousNext.slice(0, 12)}; stop`);
  const prune = await pruneAgent(orchestrator, pub, o);
  const texts = { ...(o.restore.texts ?? {}), [KEY.pqKey]: formatCommitment(o.revealedCommitment), [KEY.pqStatus]: "succeeded" };
  const spawned = await spawnSubname(orchestrator, pub, { ...o, records: { ...o.restore, texts } });
  return { pruneTx: prune.tx, spawned, previousNext };
}
