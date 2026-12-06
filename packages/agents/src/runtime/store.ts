// The runtime's persistence seam: Neon in production, an in-memory map in tests (no network, no DB writes).
import { desc, eq } from "drizzle-orm";
import { agentRuns, decisionScores, kv, db as makeDb } from "@bunker/db";
import type { AgentName } from "@bunker/hedera";
import type { AgentState } from "./types.ts";

export type RunRow = { id: string; agent: AgentName; trigger: string; triggerRef?: string | null; node?: string | null; status: "running" | "interrupted" | "done" | "failed"; spendMicroUsd?: bigint; error?: string | null; startedAt?: Date; finishedAt?: Date | null };
export interface RuntimeStore {
  insertRun(r: Pick<RunRow, "id" | "agent" | "trigger" | "triggerRef">): Promise<void>;
  updateRun(id: string, patch: Partial<RunRow>): Promise<void>;
  getRun(id: string): Promise<RunRow | undefined>;
  memory(agent: AgentName, exceptRun: string): Promise<AgentState["memory"]>;
  saveLast(agent: AgentName, value: unknown): Promise<void>;
}

export const neonStore: RuntimeStore = {
  async insertRun(r) { await makeDb().insert(agentRuns).values({ ...r, node: "observe", status: "running" }); },
  async updateRun(id, patch) { await makeDb().update(agentRuns).set(patch).where(eq(agentRuns.id, id)); },
  async getRun(id) { const [r] = await makeDb().select().from(agentRuns).where(eq(agentRuns.id, id)); return r as RunRow | undefined; },
  async memory(agent, exceptRun) {
    const db = makeDb();
    const [scores, runs] = await Promise.all([
      db.select().from(decisionScores).where(eq(decisionScores.agent, agent)).orderBy(desc(decisionScores.createdAt)).limit(5),
      db.select().from(agentRuns).where(eq(agentRuns.agent, agent)).orderBy(desc(agentRuns.startedAt)).limit(6),
    ]);
    return {
      recentScores: scores.map((s) => ({ decisionId: s.decisionId, score: s.score, note: s.note })),
      lastRuns: runs.filter((r) => r.id !== exceptRun).slice(0, 5).map((r) => ({ trigger: r.trigger, status: r.status, at: r.startedAt.toISOString() })),
    };
  },
  async saveLast(agent, value) {
    await makeDb().insert(kv).values({ key: `agent.last.${agent}`, value }).onConflictDoUpdate({ target: kv.key, set: { value } });
  },
};

export function memoryStore(): RuntimeStore & { runs: Map<string, RunRow>; last: Map<string, unknown> } {
  const runs = new Map<string, RunRow>(); const last = new Map<string, unknown>();
  return {
    runs, last,
    async insertRun(r) { runs.set(r.id, { ...r, status: "running", startedAt: new Date() }); },
    async updateRun(id, p) { runs.set(id, { ...runs.get(id)!, ...p }); },
    async getRun(id) { return runs.get(id); },
    async memory() { return { recentScores: [], lastRuns: [] }; },
    async saveLast(a, v) { last.set(a, v); },
  };
}

let current: RuntimeStore = neonStore;
export const store = (): RuntimeStore => current;
export const setStore = (s: RuntimeStore | null) => { current = s ?? neonStore; };
