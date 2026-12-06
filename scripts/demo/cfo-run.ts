// Runs one real CFO graph run (paid Rhizo call, real txs). Usage: pnpm tsx scripts/demo/cfo-run.ts [--trigger hcs:threat] [--drill 2] [--scenario "text"]
import "../lib/env.ts";
import { registerCfo } from "@bunker/agents/cfo";
import { runAgent } from "@bunker/agents/runtime";
const a = process.argv.slice(2);
const arg = (k: string) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : undefined; };
registerCfo();
const drill = arg("drill");
const out = await runAgent("cfo", arg("trigger") ?? "manual:cfo", { ...(drill ? { drill: true, levelOverride: Number(drill) } : {}), scenario: arg("scenario") });
console.log(out.status, out.error ?? "");
console.log(JSON.stringify((out.state as { result?: unknown; log?: string[] }).result, null, 1));
console.log((out.state as { log?: string[] }).log?.join("\n"));
process.exit(0);
