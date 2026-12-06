// P7.1: prints a full CFO snapshot (read-only). Level comes from HCS, balances/pool/Bonzo from chain.
import "../lib/env.ts";
import { db } from "@bunker/db";
import { takeSnapshot, buildOptions } from "@bunker/agents/cfo";

const s = await takeSnapshot(db());
console.log(JSON.stringify(s.inputs, null, 1));
const lvl = s.level?.level ?? 3;
console.log(`\nmenu at L${lvl}`);
for (const o of buildOptions(s, lvl)) {
  console.log(`${o.action.padEnd(24)} EV $${String(o.expected_value).padEnd(10)} policy ${o.policy.allowed ? "ok " : "NO "} ${o.policy.checks.find((c) => !c.ok)?.detail ?? ""}`);
}
process.exit(0);
