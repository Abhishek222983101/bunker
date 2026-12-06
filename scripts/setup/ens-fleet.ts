// P4.2 + P4.3: UserRegistry under the parent, six subnames each on a per-agent resolver (check and notary share the desk one),
// the orchestrator's registry roles and the EAC setter grants. Idempotent: resumes from kv "ens.names".
import "../lib/env.ts";
import {
  FLEET_LABELS, ROLE_REGISTRAR, ROLE_UNREGISTER, explorer, parentName, sepoliaPublic, sepoliaWallet,
  deployResolver, deployUserRegistry, setParentSubregistry, grantRegistryRoles, createSubname, grantSetter, readMatrix,
  readEnsState, writeEnsState, type FleetLabel, type MatrixRow, type Address,
} from "../../packages/ens/src/index.ts";
import { recordArtefact } from "../lib/proofs.ts";
import { ownerAccount } from "../ens/lib.ts";

const parent = parentName();
const parentLabel = parent.replace(/\.eth$/, "");
const owner = ownerAccount();
const pub = sepoliaPublic();
const wallet = sepoliaWallet(owner);
let st = await readEnsState(parent);
const save = async (patch: Parameters<typeof writeEnsState>[1]) => { st = await writeEnsState(parent, patch); };
const log = (m: string, tx?: string) => console.log(`${m}${tx ? `  ${explorer.sepoliaTx(tx)}` : ""}`);

// P4.2 registry
if (!st.userRegistry) {
  const r = await deployUserRegistry(wallet, pub, { admin: owner.address, purpose: parentLabel });
  await save((s) => ({ ...s, userRegistry: r.address, userRegistryTx: r.tx }));
  log(`+ UserRegistry ${r.address}`, r.tx);
  await recordArtefact({ name: "ens-user-registry", kind: "ens-registry", chain: "sepolia", url: explorer.sepoliaTx(r.tx), id: r.address, note: `UserRegistry for ${parent}` });
}
const registry = st.userRegistry!;
if (!st.setSubregistryTx) {
  const tx = await setParentSubregistry(wallet, pub, { parentLabel, registry });
  await save((s) => ({ ...s, setSubregistryTx: tx }));
  log(`+ ${parent}.setSubregistry -> UserRegistry`, tx);
  await recordArtefact({ name: "ens-set-subregistry", kind: "ens-tx", chain: "sepolia", url: explorer.sepoliaTx(tx), id: registry, note: `${parent} subregistry set to the UserRegistry` });
}
const guard = st.keys.guard as Address | undefined;
if (!guard) throw new Error("run scripts/setup/ens-keys.ts first");
if (!st.txs["registry-roles"]) {
  const tx = await grantRegistryRoles(wallet, pub, { registry, account: guard, roles: ROLE_REGISTRAR | ROLE_UNREGISTER });
  await save((s) => ({ ...s, txs: { ...s.txs, "registry-roles": tx } }));
  log(`+ guard (orchestrator) granted ROLE_REGISTRAR | ROLE_UNREGISTER`, tx);
  await recordArtefact({ name: "ens-orchestrator-roles", kind: "ens-tx", chain: "sepolia", url: explorer.sepoliaTx(tx), id: guard, note: "UserRegistry roles for the orchestrator (guard Sepolia key)" });
}

// P4.2 subnames, one resolver per agent (check + notary share the desk resolver)
const resolverOf: Record<FleetLabel, string> = { watch: "watch", check: "desk", notary: "desk", cfo: "cfo", guard: "guard", key: "key" };
const operatorOf: Partial<Record<FleetLabel, string>> = { watch: "watch", guard: "guard" };
for (const label of FLEET_LABELS) {
  if (st.agents[label]) { log(`= ${label}.${parent} (exists)`); continue; }
  const shared = FLEET_LABELS.map((l) => st.agents[l]).find((a) => a && resolverOf[a.label as FleetLabel] === resolverOf[label]);
  const dep = shared ? { address: shared.resolver, tx: shared.resolverTx } : await deployResolver(wallet, pub, { admin: owner.address, purpose: `${parentLabel}/${resolverOf[label]}` });
  const createTx = await createSubname(wallet, pub, { registry, label, owner: owner.address, resolver: dep.address });
  await save((s) => ({ ...s, agents: { ...s.agents, [label]: { label, name: `${label}.${parent}`, resolver: dep.address, ...(dep.tx ? { resolverTx: dep.tx } : {}), createTx, ...(operatorOf[label] ? { operator: operatorOf[label] } : {}) } } }));
  log(`+ ${label}.${parent}  resolver ${dep.address}`, createTx);
  await recordArtefact({ name: `ens-subname-${label}`, kind: "ens-name", chain: "sepolia", url: explorer.sepoliaTx(createTx), id: `${label}.${parent}`, note: `resolver ${dep.address}` });
}

// P4.3 EAC: watch may set only threat.level; guard only pq.status and pq.key. Read back, including the negatives.
const sepKeys = st.keys;
const grants: Array<{ agent: "watch" | "guard"; key: string }> = [
  { agent: "watch", key: "threat.level" }, { agent: "guard", key: "pq.status" }, { agent: "guard", key: "pq.key" },
];
for (const g of grants) {
  const a = st.agents[g.agent]!;
  const account = sepKeys[g.agent]! as Address;
  const txKey = `grant:${g.agent}:${g.key}`;
  if (st.txs[txKey]) continue;
  const tx = await grantSetter(wallet, pub, { resolver: a.resolver, account, scope: { kind: "text", key: g.key } });
  await save((s) => ({ ...s, txs: { ...s.txs, [txKey]: tx } }));
  log(`+ ${g.agent} may set ${g.key} on ${a.name}`, tx);
  await recordArtefact({ name: `ens-eac-${g.agent}-${g.key}`, kind: "ens-tx", chain: "sepolia", url: explorer.sepoliaTx(tx), id: `${a.name}#${g.key}`, note: `grantSetterRoles: ${g.agent} may set text ${g.key}` });
}
const rows: MatrixRow[] = [
  ...grants.map((g) => ({ resolver: st.agents[g.agent]!.resolver, account: sepKeys[g.agent]! as Address, scope: { kind: "text" as const, key: g.key } })),
  { resolver: st.agents.watch!.resolver, account: sepKeys.watch! as Address, scope: { kind: "text", key: "pq.next" } },
  { resolver: st.agents.watch!.resolver, account: sepKeys.guard! as Address, scope: { kind: "text", key: "threat.level" } },
  { resolver: st.agents.guard!.resolver, account: sepKeys.guard! as Address, scope: { kind: "text", key: "pq.next" } },
  { resolver: st.agents.guard!.resolver, account: sepKeys.watch! as Address, scope: { kind: "text", key: "pq.status" } },
];
for (const r of await readMatrix(pub, rows)) console.log(`  hasRoles ${r.allowed ? "true " : "false"}  ${r.account.slice(0, 8)}…  ${r.scope.kind}:${"key" in r.scope ? r.scope.key : r.scope.coinType}`);
process.exit(0);
