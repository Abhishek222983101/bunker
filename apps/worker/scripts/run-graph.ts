// Runs one agent graph once from the laptop: pnpm tsx apps/worker/scripts/run-graph.ts <agent> <trigger>
// e.g. guard timer:guard · cfo timer:cfo · desk timer:books · desk pricing:manual · watch timer:feeds · watch market:manual
// Real paid calls happen only where the graph itself decides to make them (inference cap and budgets apply).
import "../../../scripts/lib/env.ts";
import { registerDefaultGraphs, runAgent } from "@bunker/agents/runtime";
import type { AgentName } from "@bunker/hedera";

registerDefaultGraphs();
const [agent, trigger] = process.argv.slice(2) as [AgentName, string];
const out = await runAgent(agent, trigger ?? "manual");
const s = out.state as { log?: string[]; verdict?: unknown; result?: unknown; spend?: string };
console.log(JSON.stringify({ runId: out.runId, status: out.status, error: out.error, log: s.log, verdict: s.verdict, spend: s.spend, result: s.result }, null, 2));
process.exit(out.status === "failed" ? 1 : 0);
