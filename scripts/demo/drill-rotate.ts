// P8.1: rotate a hot key in place (AccountUpdate signed by old and new key), once per run; the old key stays `retired` for the drill attacker.
// Usage: drill-rotate.ts [desk|watch|cfo] [--force]   (default agent: desk; --force skips the 6 h limit)
import "../lib/env.ts";
import { rotateStep } from "../../packages/agents/src/guard/steps.ts";
import { recordArtefact } from "../lib/proofs.ts";

const a = process.argv.slice(2);
const agent = (a.find((x) => ["desk", "watch", "cfo"].includes(x)) ?? "desk") as "desk" | "watch" | "cfo";
const out = await rotateStep({ agent, force: a.includes("--force") });
console.log(out.detail);
for (const p of out.proofs ?? []) console.log(`  ${p.label}: ${p.url}`);
await recordArtefact({ name: `drill.rotate.${agent}.${Date.now()}`, kind: "tx", chain: "hedera-testnet", url: out.proofs![0]!.url, note: `P8.1 key rotation in place: ${out.detail} [drill]` });
process.exit(0);
