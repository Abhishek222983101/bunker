// P8.4: the guard's identity regrow, on its own: reveal the next PQ generation (pq.key = the earlier pq.next, written by the guard's own key),
// prepare the generation after it, then the OWNER commits that one as pq.next with drill-regrow-owner.ts (the guard has no right to write pq.next).
import "../lib/env.ts";
import { regrowStep } from "./drill-lib.ts";
import { recordArtefact } from "../lib/proofs.ts";

const out = await regrowStep();
console.log(out.detail);
for (const p of out.proofs ?? []) console.log(`  ${p.label}: ${p.url}`);
await recordArtefact({ name: `drill.regrow.reveal.${Date.now()}`, kind: "ens-tx", chain: "ens-sepolia", url: out.proofs![0]!.url, note: `P8.4 ${out.detail} [drill]` });
process.exit(0);
