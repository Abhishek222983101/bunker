// Run lifecycle: one agent_runs row per run (id = thread_id), spend, status, resume (PE.1, PE.5).
import { Command } from "@langchain/langgraph";
import { ulid } from "ulid";
import type { AgentName } from "@bunker/hedera";
import { getCheckpointer } from "./checkpointer.ts";
import { makeAgentGraph } from "./graph.ts";
import { store } from "./store.ts";
import type { AgentSpec } from "./types.ts";

const specs = new Map<AgentName, AgentSpec>();
const graphs = new Map<AgentName, ReturnType<typeof makeAgentGraph>>();

export function registerAgent(spec: AgentSpec) { specs.set(spec.agent, spec); graphs.delete(spec.agent); }
export const registeredAgents = () => [...specs.keys()];

async function graphFor(agent: AgentName) {
  let g = graphs.get(agent);
  if (!g) {
    const spec = specs.get(agent);
    if (!spec) throw new Error(`no graph registered for ${agent}`);
    graphs.set(agent, (g = makeAgentGraph(spec, await getCheckpointer())));
  }
  return g;
}

export type RunOutcome = { runId: string; status: "done" | "interrupted" | "failed"; state: Record<string, unknown>; interrupt?: unknown; error?: string };

async function settle(runId: string, out: Record<string, unknown> | undefined, err?: unknown): Promise<RunOutcome> {
  if (err) {
    const error = (err as Error).message.slice(0, 500);
    await store().updateRun(runId, { status: "failed", error, finishedAt: new Date() });
    return { runId, status: "failed", state: {}, error };
  }
  const intr = (out as { __interrupt__?: { value: unknown }[] } | undefined)?.__interrupt__;
  const spend = BigInt((out?.spend as string | undefined) ?? "0");
  if (intr?.length) {
    await store().updateRun(runId, { status: "interrupted", node: "policy_gate" });
    return { runId, status: "interrupted", state: out ?? {}, interrupt: intr[0]!.value };
  }
  await store().updateRun(runId, { status: "done", node: "record", spendMicroUsd: spend, finishedAt: new Date() });
  return { runId, status: "done", state: out ?? {} };
}

/** Wakes an agent: records the run, runs its graph to the end (or to an interrupt). Never throws. */
export async function runAgent(agent: AgentName, trigger: string, event: Record<string, unknown> = {}, opts: { ref?: string } = {}): Promise<RunOutcome> {
  const runId = ulid();
  await store().insertRun({ id: runId, agent, trigger, triggerRef: opts.ref ?? null });
  try {
    const g = await graphFor(agent);
    const out = await g.invoke({ agent, runId, trigger, event }, { configurable: { thread_id: runId } });
    return await settle(runId, out as Record<string, unknown>);
  } catch (e) {
    console.error(`[runtime] ${agent} run ${runId} failed:`, (e as Error).message.slice(0, 200) || String((e as Error).stack ?? e).slice(0, 400));
    return settle(runId, undefined, e);
  }
}

/**
 * Resumes a paused graph (PE.5). `payload` is whatever the spec's approval.verify() expects; for the vault release it is
 * { by: "owner-phone", signature, ... } already verified by the ceremony route, and verify() checks it again.
 */
export async function resumeThread(threadId: string, payload: unknown, ): Promise<RunOutcome> {
  const run = await store().getRun(threadId);
  if (!run) throw new Error(`unknown thread ${threadId}`);
  if (run.status !== "interrupted") throw new Error(`thread ${threadId} is ${run.status}, not interrupted`);
  try {
    const g = await graphFor(run.agent as AgentName);
    const out = await g.invoke(new Command({ resume: payload }), { configurable: { thread_id: threadId } });
    return await settle(threadId, out as Record<string, unknown>);
  } catch (e) {
    return settle(threadId, undefined, e);
  }
}

/** Queues a resume for the worker to execute within seconds (use this from a serverless route; the graph then runs on the worker). */
export async function queueResume(threadId: string, payload: unknown): Promise<void> {
  const { db: makeDb, kv } = await import("@bunker/db");
  const value = { threadId, payload, at: Date.now() };
  await makeDb().insert(kv).values({ key: `resume.${threadId}`, value }).onConflictDoUpdate({ target: kv.key, set: { value } });
}

/** Worker side: runs every queued resume, then removes it. Returns the outcomes. */
export async function drainResumes(): Promise<RunOutcome[]> {
  const { db: makeDb, kv } = await import("@bunker/db");
  const { like, eq } = await import("drizzle-orm");
  const db = makeDb();
  const rows = await db.select().from(kv).where(like(kv.key, "resume.%"));
  const out: RunOutcome[] = [];
  for (const r of rows) {
    const { threadId, payload } = r.value as { threadId: string; payload: unknown };
    await db.delete(kv).where(eq(kv.key, r.key));
    try { out.push(await resumeThread(threadId, payload)); } catch (e) { console.error(`[runtime] resume ${threadId}:`, (e as Error).message.slice(0, 160)); }
  }
  return out;
}
