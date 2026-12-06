// The live drill state (kv `drill.state`): what the laptop CLI is doing, read by `GET /api/data/drill` and polled by /drill.
// Everything here is drill data: `drill: true` on the state, on every attacker row and on every record the steps write.
import { eq } from "drizzle-orm";
import { db as makeDb, kv, type Db } from "@bunker/db";

export const DRILL_KEY = "drill.state";
export const STEP_IDS = ["level", "rotate", "tighten", "exit", "lockdown", "ens", "alert", "owner-cancel", "regrow"] as const;
export type StepId = (typeof STEP_IDS)[number];
export type StepStatus = "idle" | "running" | "done" | "failed" | "needs_owner";
export type ProofLink = { label: string; url: string };
export type Step = { id: StepId; label: string; status: StepStatus; at?: string; detail?: string; proofs: ProofLink[] };
export type AttackerRow = { id: string; attempt: string; chain: string; expected: string; result: "rejected" | "ACCEPTED" | "error" | "pending"; error_code?: string; url?: string; evidence?: unknown; drill: true };
export type DrillState = {
  as_of: string; active: boolean; drill: true; run_id: string | null; started_at?: string; finished_at?: string; elapsed_ms?: number;
  level: { real: number | null; shown: number | null };
  steps: Step[]; attacker: AttackerRow[]; call: { status: string; at?: string; sid_hash?: string };
};

export const LABELS: Record<StepId, string> = {
  level: "Threat level raised to 3 (drill)", rotate: "Hot key rotated in place (L1)", tighten: "CFO caps tightened (L2)",
  exit: "Committed exit fired by the guard", lockdown: "Bloxchain fleet locked down", ens: "ENS pq.status set to evacuating",
  alert: "Owner's phone called", "owner-cancel": "Owner's phone cancels the attacker's withdrawal", regrow: "Guard identity regrown (pq.key revealed, next committed)",
};

export const freshState = (): DrillState => ({
  as_of: new Date().toISOString(), active: false, drill: true, run_id: null, level: { real: null, shown: null },
  steps: STEP_IDS.map((id) => ({ id, label: LABELS[id], status: "idle", proofs: [] })), attacker: [], call: { status: "idle" },
});

export async function readDrill(database: Db = makeDb()): Promise<DrillState> {
  const [row] = await database.select().from(kv).where(eq(kv.key, DRILL_KEY));
  const v = row?.value as DrillState | undefined;
  if (!v) return freshState();
  const have = new Map(v.steps.map((s) => [s.id, s]));
  return { ...v, drill: true, steps: STEP_IDS.map((id) => have.get(id) ?? { id, label: LABELS[id], status: "idle" as const, proofs: [] }) };
}

export async function writeDrill(state: DrillState, database: Db = makeDb()): Promise<void> {
  state.as_of = new Date().toISOString();
  await database.insert(kv).values({ key: DRILL_KEY, value: state }).onConflictDoUpdate({ target: kv.key, set: { value: state } });
}

export type StepOut = { status?: "done" | "needs_owner" | "idle"; detail?: string; proofs?: ProofLink[] };

/** Serialises writes so concurrent steps never clobber each other's state. */
export class Recorder {
  private chain: Promise<unknown> = Promise.resolve();
  constructor(public state: DrillState, private readonly database?: Db, private readonly persist = true) {}
  private flush() { this.chain = this.chain.then(() => (this.persist ? writeDrill(this.state, this.database ?? makeDb()) : undefined)).catch(() => undefined); return this.chain; }
  step(id: StepId) { return this.state.steps.find((s) => s.id === id)!; }
  async update(id: StepId, patch: Partial<Step>) { Object.assign(this.step(id), patch, { at: new Date().toISOString() }); await this.flush(); }
  async patch(fn: (s: DrillState) => void) { fn(this.state); await this.flush(); }
  async idle() { await this.chain; }
}

/** Runs one step idempotently: a step already `done` in this run is skipped (unless `force`); an error marks it failed and never throws. */
export async function runStep(rec: Recorder, id: StepId, fn: () => Promise<StepOut>, o: { force?: boolean } = {}): Promise<StepStatus> {
  const cur = rec.step(id);
  if (cur.status === "done" && !o.force) return "done";
  await rec.update(id, { status: "running", detail: undefined, proofs: [] });
  try {
    const out = await fn();
    await rec.update(id, { status: out.status ?? "done", detail: out.detail, proofs: out.proofs ?? [] });
  } catch (e) {
    await rec.update(id, { status: "failed", detail: (e instanceof Error ? e.message : String(e)).slice(0, 300) });
  }
  return rec.step(id).status;
}
