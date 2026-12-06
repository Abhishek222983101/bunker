// makeAgentGraph(): the one template every agent graph is built from (PE.1).
//   observe → reason → policy_gate → (act) → record, checkpointed per run (thread_id = agent_runs.id).
// Memory across runs is not the thread (threads are per run so a pending interrupt never blocks the next run):
// observe loads the recent decision scores and runs from Neon into state.memory (PE.7).
import { Annotation, END, START, StateGraph, interrupt, type BaseCheckpointSaver } from "@langchain/langgraph";
import { db as makeDb } from "@bunker/db";
import { store } from "./store.ts";
import { assertAllowed, PolicyRefused } from "./policy.ts";
import type { AgentSpec, AgentState, NodeCtx, NodeName, StateUpdate } from "./types.ts";

const last = <T>(_: T, b: T) => b;
const concat = (a: string[], b: string[]) => [...a, ...b];
export const State = Annotation.Root({
  agent: Annotation<AgentState["agent"]>({ reducer: last, default: () => "watch" }),
  runId: Annotation<string>({ reducer: last, default: () => "" }),
  trigger: Annotation<string>({ reducer: last, default: () => "" }),
  event: Annotation<AgentState["event"]>({ reducer: last, default: () => ({}) }),
  memory: Annotation<AgentState["memory"]>({ reducer: last, default: () => ({ recentScores: [], lastRuns: [] }) }),
  observation: Annotation<AgentState["observation"]>({ reducer: last, default: () => ({}) }),
  proposal: Annotation<AgentState["proposal"]>({ reducer: last, default: () => null }),
  verdict: Annotation<AgentState["verdict"]>({ reducer: last, default: () => null }),
  approval: Annotation<AgentState["approval"]>({ reducer: last, default: () => null }),
  result: Annotation<unknown>({ reducer: last, default: () => null }),
  spend: Annotation<string>({ reducer: (a, b) => (BigInt(a) + BigInt(b)).toString(), default: () => "0" }),
  log: Annotation<string[]>({ reducer: concat, default: () => [] }),
});

const ctxOf = (spec: AgentSpec, config: { configurable?: Record<string, unknown> } | undefined): NodeCtx => ({
  get db() { return makeDb(); }, agent: spec.agent, runId: String(config?.configurable?.thread_id ?? ""),
});

async function mark(ctx: NodeCtx, node: NodeName) {
  try { await store().updateRun(ctx.runId, { node }); } catch { /* the node column is cosmetic */ }
}

export function makeAgentGraph(spec: AgentSpec, checkpointer: BaseCheckpointSaver) {
  type S = typeof State.State;
  const node = (name: NodeName, fn: (ctx: NodeCtx, s: S) => Promise<StateUpdate>) =>
    async (s: S, config: { configurable?: Record<string, unknown> }) => {
      const ctx = ctxOf(spec, config);
      await mark(ctx, name);
      return (await fn(ctx, s as AgentState)) as Partial<S>;
    };

  return new StateGraph(State)
    .addNode("observe", node("observe", async (ctx, s) => {
      const memory = await store().memory(ctx.agent, ctx.runId).catch(() => ({ recentScores: [], lastRuns: [] }));
      const u = await spec.observe(ctx, { ...s, memory });
      return { ...u, memory };
    }))
    .addNode("reason", node("reason", (ctx, s) => spec.reason(ctx, s)))
    .addNode("policy_gate", node("policy_gate", async (ctx, s) => {
      const p = s.proposal;
      if (!p) return { verdict: { allowed: false, rule: "no_action", detail: "nothing proposed" }, log: ["gate: no proposal"] };
      // 1. Rules: destination, payee budget, caps (throws PolicyRefused after logging the refusal).
      if (p.payee || p.kind === "transfer" || p.kind === "payment") {
        try { await assertAllowed({ agent: ctx.agent, kind: p.kind ?? "payment", payee: p.payee, amount: p.amount ? BigInt(p.amount) : undefined, asset: p.asset, purpose: p.action }, { db: ctx.db }); }
        catch (e) { if (e instanceof PolicyRefused) return { verdict: { allowed: false, rule: e.rule, detail: e.detail }, log: [`gate refused: ${e.rule}`] }; throw e; }
      }
      // 2. Human approval (PE.5): pauses the graph; the ceremony route resumes it. Everything above this line re-runs on
      // resume, so it must stay idempotent (it only reads).
      if (spec.approval?.required(p)) {
        await store().updateRun(ctx.runId, { status: "interrupted" });
        const payload = interrupt({ kind: p.action, runId: ctx.runId, agent: ctx.agent, proposal: p });
        await store().updateRun(ctx.runId, { status: "running" });
        if (!(await spec.approval.verify(payload, p))) return { verdict: { allowed: false, rule: "approval_invalid", detail: "resume payload failed verification" }, log: ["gate: approval invalid"] };
        const by = (payload as { by?: string })?.by ?? "human";
        return { verdict: { allowed: true, rule: "approved" }, approval: { by, at: new Date().toISOString() }, log: [`gate: approved by ${by}`] };
      }
      return { verdict: { allowed: true, rule: "policy_ok" }, log: ["gate: allowed"] };
    }))
    .addNode("act", node("act", (ctx, s) => spec.act(ctx, s)))
    .addNode("record", node("record", async (ctx, s) => {
      const value = { runId: ctx.runId, at: new Date().toISOString(), trigger: s.trigger, proposal: s.proposal, verdict: s.verdict, result: s.result ?? null, spend: s.spend };
      await store().saveLast(ctx.agent, value);
      return { log: ["recorded"] };
    }))
    .addEdge(START, "observe")
    .addEdge("observe", "reason")
    .addEdge("reason", "policy_gate")
    .addConditionalEdges("policy_gate", (s: S) => (s.verdict?.allowed ? "act" : "record"), { act: "act", record: "record" })
    .addEdge("act", "record")
    .addEdge("record", END)
    .compile({ checkpointer });
}
