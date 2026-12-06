// P4.1: register the parent name on Sepolia ENSv2 from the owner wallet. Idempotent (skips when the name is taken by us).
import "../lib/env.ts";
import { ENS_V2, explorer, parentName, sepoliaPublic, sepoliaWallet, isLabelAvailable, deployResolver, registerParent, readEnsState, writeEnsState } from "../../packages/ens/src/index.ts";
import { recordArtefact } from "../lib/proofs.ts";
import { ownerAccount } from "../ens/lib.ts";

const parent = parentName();
const label = parent.replace(/\.eth$/, "");
const owner = ownerAccount();
const pub = sepoliaPublic();
const wallet = sepoliaWallet(owner);
const state = await readEnsState(parent);

if (state.parentRegisterTx) {
  console.log(`= ${parent} already registered: ${explorer.sepoliaTx(state.parentRegisterTx)}`);
  process.exit(0);
}
if (!(await isLabelAvailable(pub, label))) throw new Error(`${label}.eth is not available; pick the next fallback (bunker-pq, bunkerkey) in ENS_PARENT`);

const resolver = state.ownerResolver ? { address: state.ownerResolver, tx: undefined } : await deployResolver(wallet, pub, { admin: owner.address, purpose: `${label}/parent` });
await writeEnsState(parent, (s) => ({ ...s, ownerResolver: resolver.address }));
console.log(`+ owner resolver ${resolver.address}${resolver.tx ? `  ${explorer.sepoliaTx(resolver.tx)}` : ""}`);

const reg = await registerParent(wallet, pub, { label, owner: owner.address, resolver: resolver.address });
await writeEnsState(parent, (s) => ({ ...s, parentRegisterTx: reg.registerTx, parentCommitTx: reg.commitTx }));
console.log(`+ registered ${parent} for ${Number(reg.price) / 1e6} MockUSDC  ${explorer.sepoliaTx(reg.registerTx)}`);
console.log(`  ens app: ${explorer.ensApp(parent)}  registrar ${ENS_V2.ethRegistrar}`);
if (resolver.tx) await recordArtefact({ name: "ens-owner-resolver", kind: "ens-resolver", chain: "sepolia", url: explorer.sepoliaTx(resolver.tx), id: resolver.address, note: `PermissionedResolver for ${parent}` });
await recordArtefact({ name: "ens-parent-register", kind: "ens-name", chain: "sepolia", url: explorer.sepoliaTx(reg.registerTx), id: parent, note: `${parent} registered on Sepolia ENSv2 (commit ${reg.commitTx})` });
process.exit(0);
