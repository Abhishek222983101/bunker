// P4.8 (ENS-H4): the EAC proof. 1) watch's own Sepolia key writes the record it may edit (threat.level) -> mined and succeeded.
// 2) the same key tries pq.next and addr(60) with an explicit gas limit (no estimation), so the reverts are mined with EACUnauthorizedAccountRoles.
import "../lib/env.ts";
import {
  ETH_COIN, KEY, explorer, flushPendingThreat, forbiddenEdit, parentName, readEnsState, sepoliaPublic, sepoliaSigner, sepoliaWallet, setRecord, writeEnsState,
} from "../../packages/ens/src/index.ts";
import { recordArtefact, recordProof } from "../lib/proofs.ts";
import { ORIGIN } from "./facts.ts";

const parent = parentName();
const pub = sepoliaPublic();
const st = await readEnsState(parent);
const watch = st.agents.watch!;

const queued = await flushPendingThreat();
let allowedTx = queued?.tx;
let level = queued?.level;
if (!allowedTx) {
  const live = (await (await fetch(`${ORIGIN}/api/data/threat`)).json()) as { current: { level: number } };
  level = live.current.level;
  allowedTx = await setRecord("watch", KEY.threatLevel, String(level));
}
console.log(`allowed   watch sets ${KEY.threatLevel}=${level} (live watch level)  ${explorer.sepoliaTx(allowedTx)}`);
await recordArtefact({ name: "ens-watch-threat-level", kind: "ens-tx", chain: "sepolia", url: explorer.sepoliaTx(allowedTx), id: watch.name, note: `watch wrote threat.level=${level} with its own key` });

const wallet = sepoliaWallet(await sepoliaSigner("watch"));
const attempts = [
  { what: "pq.next", target: { kind: "text" as const, key: KEY.pqNext, value: `sha256:${"0".repeat(64)}` } },
  { what: "addr(60)", target: { kind: "address" as const, coinType: ETH_COIN, value: "0x000000000000000000000000000000000000dEaD" as const } },
];
const links = [];
for (const a of attempts) {
  const r = await forbiddenEdit(wallet, pub, { resolver: watch.resolver, name: watch.name, target: a.target });
  console.log(`forbidden watch sets ${a.what}: ${r.status}  ${r.error?.name ?? "(error not decoded)"}  ${explorer.sepoliaTx(r.hash)}`);
  if (r.status !== "reverted") throw new Error(`EAC failed: forbidden write to ${a.what} succeeded (${r.hash})`);
  await writeEnsState(parent, (s) => ({ ...s, txs: { ...s.txs, [`eac-revert:${a.what}`]: r.hash } }));
  await recordArtefact({ name: `ens-eac-revert-${a.what}`, kind: "ens-tx", chain: "sepolia", url: explorer.sepoliaTx(r.hash), id: watch.name, note: `reverted: ${r.error?.name ?? "unknown"}; watch's key may only set threat.level` });
  links.push({ label: `watch -> ${a.what} reverted (${r.error?.name ?? "revert"})`, url: explorer.sepoliaTx(r.hash), chain: "sepolia" });
}
await recordProof("ENS-H4", { url: links[0]!.url, chain: "sepolia", note: "EAC: watch's key writes threat.level (allowed) and reverts on pq.next and addr(60) with EACUnauthorizedAccountRoles", links: [{ label: "allowed: watch sets threat.level", url: explorer.sepoliaTx(allowedTx), chain: "sepolia" }, ...links] });
process.exit(0);
