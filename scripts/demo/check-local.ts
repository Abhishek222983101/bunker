// pnpm tsx scripts/demo/check-local.ts <target>  — runs the Check without payment (local dev).
import "../lib/env.ts";
import { runCheck } from "@bunker/agents";
const r = await runCheck(process.argv[2] ?? "0.0.429274");
console.log(`${r.target}  [${r.kind}]  grade ${r.grade} (${r.score})  — ${r.headline}`);
for (const f of r.findings) console.log(`  ${f.points >= 0 ? "+" : ""}${f.points}\t${f.title}`);
console.log("actions:"); for (const a of r.actions) console.log("  • " + a);
