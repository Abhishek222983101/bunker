// P4.9: ENS-H5 backup watcher, ENS-H2 spawn, ENS-H3 prune and regrow, all as real Sepolia txs. The customer is a LABELLED TEST CUSTOMER
// (no outside agent has bought the Watchlist yet); everything about it says so, including its own on-chain agent-context.
import "../lib/env.ts";
import { db as makeDb, fleetNames } from "@bunker/db";
import { ensurePqKeys, pqPublic } from "@bunker/hedera";
import {
  KEY, PQ_ALG, explorer, formatCommitment, grantSetter, mayWrite, parentName, pruneAgent, readEnsState, readText, regrowSubname, sepoliaPublic, sepoliaSigner, sepoliaWallet,
  setRecord, spawnSubname, writeEnsState, writeRecords, findResolver, type Hex,
} from "../../packages/ens/src/index.ts";
import { recordArtefact, recordProof } from "../lib/proofs.ts";
import { ownerAccount } from "./lib.ts";
import { ORIGIN } from "./facts.ts";

const parent = parentName();
const pub = sepoliaPublic();
const owner = sepoliaWallet(ownerAccount());
const guard = sepoliaWallet(await sepoliaSigner("guard"));
const st0 = await readEnsState(parent);
const watch = st0.agents.watch!;
const note = (k: string, tx: Hex) => writeEnsState(parent, (s) => ({ ...s, txs: { ...s.txs, [k]: tx } }));
const done = async (k: string) => (await readEnsState(parent)).txs[k] as Hex | undefined;
const url = explorer.sepoliaTx;

// ENS-H5: the owner grants the backup watcher the same threat.level setter directly; the backup writes once.
if (!(await done("h5:grant"))) {
  const backup = st0.keys["watch-backup"]!;
  const grantTx = await grantSetter(owner, pub, { resolver: watch.resolver, account: backup, scope: { kind: "text", key: KEY.threatLevel } });
  await note("h5:grant", grantTx);
  const level = await readText(pub, watch.name, KEY.threatLevel);
  const writeTx = await setRecord("watch-backup", KEY.threatLevel, level || "0", { label: "watch" });
  await note("h5:backup-write", writeTx);
  console.log(`H5 grant ${url(grantTx)}\nH5 backup write threat.level=${level}  ${url(writeTx)}  may set pq.next: ${await mayWrite(pub, { resolver: watch.resolver, account: backup, scope: { kind: "text", key: KEY.pqNext } })}`);
  await recordArtefact({ name: "ens-h5-grant", kind: "ens-tx", chain: "sepolia", url: url(grantTx), id: backup, note: "owner grants watch-backup the threat.level setter (grantSetterRoles)" });
  await recordArtefact({ name: "ens-h5-backup-write", kind: "ens-tx", chain: "sepolia", url: url(writeTx), id: watch.name, note: `watch-backup wrote threat.level=${level} on watch's resolver` });
  await recordProof("ENS-H5", { url: url(writeTx), chain: "sepolia", note: "owner grants watch-backup the threat.level setter; the backup watcher writes threat.level with its own key", links: [{ label: "owner grants the setter", url: url(grantTx), chain: "sepolia" }, { label: "watch-backup writes threat.level", url: url(writeTx), chain: "sepolia" }] });
}

// ENS-H2: spawn watch-testcustomer.<parent> from the orchestrator (guard key).
const CUSTOMER = "testcustomer";
const label = `watch-${CUSTOMER}`;
const name = `${label}.${parent}`;
const agent = `watch-${CUSTOMER}`;
await ensurePqKeys(makeDb(), agent);
const keys = await pqPublic(makeDb(), agent);
const g0 = keys.find((k) => k.generation === 0)!;
const g1 = keys.find((k) => k.generation === 1)!;
const context = JSON.stringify({ agent: "watch", customer: CUSTOMER, test_customer: true, drill: true, note: "Labelled TEST customer: spawned to demonstrate fleet lifecycle; no outside agent bought the Watchlist." });
const baseRecords = { texts: { [KEY.context]: context, [KEY.endpoint("web")]: ORIGIN, [KEY.endpoint("mcp")]: `${ORIGIN}/api/mcp`, [KEY.pqAlg]: PQ_ALG, [KEY.pqKey]: formatCommitment(g0.commitment), [KEY.pqStatus]: "ok" } };
const regrowRestore = { texts: { [KEY.context]: context, [KEY.endpoint("web")]: ORIGIN, [KEY.endpoint("mcp")]: `${ORIGIN}/api/mcp`, [KEY.pqAlg]: PQ_ALG } };
const registry = st0.userRegistry!;
let resolver = st0.agents[label]?.resolver;
if (!(await done("h2:spawn"))) {
  const sp = await spawnSubname(guard, pub, { registry, owner: owner.account!.address, label, name, purpose: `${label}/v1`, records: baseRecords });
  resolver = sp.resolver;
  await note("h2:spawn", sp.createTx);
  await writeEnsState(parent, (s) => ({ ...s, agents: { ...s.agents, [label]: { label, name, resolver: sp.resolver, resolverTx: sp.resolverTx, createTx: sp.createTx } } }));
  console.log(`H2 spawn ${name}  resolver ${sp.resolver}  ${url(sp.createTx)}`);
  await recordArtefact({ name: "ens-h2-spawn", kind: "ens-name", chain: "sepolia", url: url(sp.createTx), id: name, note: "LABELLED TEST CUSTOMER: spawned by the orchestrator (guard key, ROLE_REGISTRAR)" });
  // pq.next is owner-only: the owner commits it right after the spawn.
  const nextTx = await writeRecords(owner, pub, { resolver: sp.resolver, name, records: { texts: { [KEY.pqNext]: formatCommitment(g1.commitment) } } });
  await note("h3:pq-next", nextTx);
  console.log(`H3 owner commits pq.next  ${url(nextTx)}`);
}

// ENS-H3: drill compromise -> prune -> regrow from the committed pq.next.
if (!(await done("h3:regrow"))) {
  const st = await readEnsState(parent);
  const cur = st.agents[label]!;
  const compTx = await writeRecords(owner, pub, { resolver: cur.resolver, name, records: { texts: { [KEY.pqStatus]: "compromised" } } });
  await note("h3:compromised", compTx);
  console.log(`H3 drill: pq.status=compromised  ${url(compTx)}`);
  const r = await regrowSubname(guard, pub, { registry, owner: owner.account!.address, label, name, purpose: `${label}/v2`, records: regrowRestore, restore: regrowRestore, revealedCommitment: g1.commitment });
  await writeEnsState(parent, (s) => ({ ...s, agents: { ...s.agents, [label]: { label, name, resolver: r.spawned.resolver, resolverTx: r.spawned.resolverTx, createTx: r.spawned.createTx } }, txs: { ...s.txs, "h3:prune": r.pruneTx, "h3:regrow": r.spawned.createTx } }));
  console.log(`H3 prune ${url(r.pruneTx)}\nH3 regrow new resolver ${r.spawned.resolver}  ${url(r.spawned.createTx)}`);
  await recordArtefact({ name: "ens-h3-prune", kind: "ens-tx", chain: "sepolia", url: url(r.pruneTx), id: name, note: "orchestrator unregisters the test customer's label (ROLE_UNREGISTER)" });
  await recordArtefact({ name: "ens-h3-regrow", kind: "ens-name", chain: "sepolia", url: url(r.spawned.createTx), id: name, note: `regrown on a fresh resolver after the revealed key set matched the committed pq.next ${r.previousNext.slice(0, 16)}` });
  const live = { key: await readText(pub, name, KEY.pqKey), status: await readText(pub, name, KEY.pqStatus), resolver: await findResolver(pub, name) };
  console.log(`H3 after regrow: pq.key=${live.key.slice(0, 22)}... (== g1 ${live.key === formatCommitment(g1.commitment)})  pq.status=${live.status}`);
  const spawnTx = (await readEnsState(parent)).txs["h2:spawn"] as string;
  await recordProof("ENS-H2", { url: url(spawnTx), chain: "sepolia", note: "orchestrator (guard key) spawns watch-testcustomer.<parent> with its own resolver; LABELLED TEST CUSTOMER", links: [{ label: `spawn ${name}`, url: url(spawnTx), chain: "sepolia" }] });
  await recordProof("ENS-H3", { url: url(r.pruneTx), chain: "sepolia", note: "prune (unregister) then regrow from the committed pq.next; LABELLED TEST CUSTOMER, drill", links: [{ label: "prune", url: url(r.pruneTx), chain: "sepolia" }, { label: "regrow on a fresh resolver", url: url(r.spawned.createTx), chain: "sepolia" }] });
}

// Mirror the fleet into Neon `fleet_names` (read by /fleet).
const final = await readEnsState(parent);
for (const a of Object.values(final.agents)) {
  const test = a.label === label;
  const row = { name: a.name, label: a.label, resolver: a.resolver, status: test ? "active-test-customer" : "active", records: test ? { test_customer: true, drill: true } : null, txs: { create: a.createTx, resolver: a.resolverTx ?? null } };
  await makeDb().insert(fleetNames).values(row).onConflictDoUpdate({ target: fleetNames.name, set: { resolver: row.resolver, status: row.status, records: row.records, txs: row.txs } });
}
console.log("fleet_names synced");
process.exit(0);
