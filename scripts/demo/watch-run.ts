// One real watch run (same code the tick route and worker call). --no-llm for rules only.
import "../lib/env.ts";
import { watch } from "@bunker/agents";
const r = await watch.runWatch({ llm: !process.argv.includes("--no-llm"), force: process.argv.includes("--force"), trigger: "script" });
console.log(JSON.stringify(r, null, 1));
process.exit(0);
