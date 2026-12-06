// The real CFO graph (replaces the observer placeholder via registerAgent(cfoSpec)).
//   observe: snapshot (level from HCS, balances, pool, Bonzo)  → reason: menu + EV, LLM decides (paid, capped)
//   → policy_gate (shared runtime gate)  → act: core/policy re-check with a fresh quote and simulation, execute, record on HCS.
// Event-woken runs only call the LLM when it matters: a manual/drill trigger, a changed level, or the liquidation guard.
import { eq } from "drizzle-orm";
import { kv } from "@bunker/db";
import { asAgent } from "@bunker/hedera";
import { DEFAULT_CAPS, mergeCaps, RULE_VERSION, type Caps } from "@bunker/core/policy";
import type { AgentSpec, NodeCtx } from "../runtime/types.ts";
import { takeSnapshot, type Snapshot } from "./snapshot.ts";
import { buildOptions, liquidationTrigger, naiveRule, rejectedOf, type Option } from "./options.ts";
import { PROMPT_SHA256, decide, promptInput } from "./decide.ts";
import { executeAction } from "./execute.ts";
import { runDcaTranche } from "./dca.ts";
import { runLpGuard } from "./lpguard.ts";
import { newId, recordDecision, type DecisionRecord } from "./record.ts";

const live = new Map<string, { snap: Snapshot; options: Option[]; level: number; caps: Caps; drillLevel: boolean; forced: string | null; naive: string; levelSource: string }>();

/** kv `cfo.caps` is written by the drill lane (L2 "tighten CFO caps"). mergeCaps only ever tightens the defaults. */
export async function loadCfoCaps(ctx: Pick<NodeCtx, "db">): Promise<Caps> {
  const [row] = await ctx.db.select().from(kv).where(eq(kv.key, "cfo.caps"));
  return mergeCaps(DEFAULT_CAPS, row?.value);
}

export const cfoSpec: AgentSpec = {
  agent: "cfo",
  async observe(ctx, s) {
    const ev = (s.event ?? {}) as { drill?: boolean; levelOverride?: number; scenario?: string };
    const drill = Boolean(ev.drill);
    const snap = await takeSnapshot(ctx.db, { drillLevel: drill });
    const override = typeof ev.levelOverride === "number" ? ev.levelOverride : null;
    const level = override ?? snap.level?.level ?? 3; // no level readable from HCS → fail safe (exits only)
    const levelSource = override !== null ? "drill:override (no drill message on HCS)" : snap.level ? `HCS ${snap.level.topic} seq ${snap.level.seq}` : "unreadable; failing safe to L3";
    if (override !== null) { const i = snap.inputs.find((x) => x.name === "threat_level"); if (i) { i.value = override; i.source = levelSource; } }
    const caps = await loadCfoCaps(ctx);
    const options = buildOptions(snap, level, caps);
    const guardHit = liquidationTrigger(snap.bonzo.usdcDebt, snap.bonzo.hf, level);
    const [last] = await ctx.db.select().from(kv).where(eq(kv.key, "cfo.last_level"));
    const changed = (last?.value as { level?: number } | undefined)?.level !== level;
    const manual = /^(manual|drill)/.test(s.trigger);
    const dca = /^(timer|manual):dca/.test(s.trigger);
    const lp = /^(timer|manual):lp/.test(s.trigger);
    const mode = lp ? "lp" : dca ? "dca" : manual || guardHit || (s.trigger.startsWith("hcs:threat") && changed) ? "decide" : "observe";
    live.set(ctx.runId, { snap, options, level, caps, drillLevel: drill, forced: guardHit && !manual ? "liquidation_guard" : null, naive: naiveRule(level, snap), levelSource });
    return { observation: { mode, level, levelSource, hf: snap.bonzo.hf, hbar: Number(snap.balances.hbar) / 1e8, usdc5449: Number(snap.balances.usdcDefi) / 1e6, guardHit, scenario: ev.scenario ?? null }, log: [`observe: level L${level} (${levelSource}); mode ${mode}${guardHit ? "; liquidation guard tripped" : ""}`] };
  },

  async reason(ctx, s) {
    const l = live.get(ctx.runId);
    if (l && s.observation.mode === "lp") return { proposal: { action: "LP_GUARD", reason: "range guard check on the open V2 position (deterministic, no paid call)", params: {} }, log: ["reason: LP range guard (no LLM)"] };
    if (l && s.observation.mode === "dca") return { proposal: { action: "DCA", reason: "scheduled DCA tranche (deterministic sizing, no paid call)", params: {} }, log: ["reason: DCA tranche (no LLM)"] };
    if (!l || s.observation.mode !== "decide") return { proposal: null, log: ["reason: observing only (no event worth a paid decision)"] };
    const input = promptInput(l.snap, l.level, l.options, s.trigger, l.caps);
    const r = await decide(ctx.db, input);
    const d = r.decision;
    return {
      proposal: { action: d.action, reason: d.reasons.join(" | "), asset: d.asset, params: { pct: d.amount_pct, expected_effect: d.expected_effect, confidence: d.confidence, llm: r.ok, llmReason: r.ok ? null : r.reason, model: r.ok ? r.model : null, paymentTx: r.ok ? r.paymentTx ?? null : null } },
      spend: r.spend.toString(), log: [`reason: ${d.action} ${d.amount_pct}% (${r.ok ? "llm" : `hold: ${r.reason}`})`],
    };
  },

  async act(ctx, s) {
    const l = live.get(ctx.runId)!;
    const p = s.proposal!;
    const pr = (p.params ?? {}) as { pct?: number; expected_effect?: string; confidence?: number; llm?: boolean; model?: string | null; paymentTx?: string | null };
    const cfo = await asAgent("cfo", ctx.db);
    try {
      if (p.action === "LP_GUARD") {
        const r = await runLpGuard(ctx.db, cfo, { trigger: s.trigger });
        return { result: r.skipped ? { lp: "no exit", reason: r.skipped } : { lp: "exited", decisionId: r.decisionId, trigger: r.verdict?.trigger, txs: r.txs, hcs: r.hcs, error: r.error ?? null }, log: [r.skipped ? `act: LP guard no exit (${r.skipped})` : `act: LP guard EXIT ${r.verdict?.trigger}; HCS seq ${r.hcs?.seq}`] };
      }
      if (p.action === "DCA") {
        const r = await runDcaTranche(ctx.db, cfo, { trigger: s.trigger, runId: ctx.runId });
        return { result: r.skipped ? { dca: "skipped", reason: r.skipped } : { decisionId: r.decisionId, dca: r.plan.mode, txs: r.txs, hcs: r.hcs, error: r.error ?? null }, log: [r.skipped ? `act: DCA skipped (${r.skipped})` : `act: DCA ${r.plan.mode}${r.txs?.length ? ` (${r.txs.length} tx)` : ""}; HCS seq ${r.hcs?.seq}`] };
      }
      const out = await executeAction(ctx.db, cfo, { action: p.action, asset: p.asset, amountPct: pr.pct ?? 0, level: l.level, caps: l.caps, drillLevel: l.drillLevel });
      const pol = out.policy;
      const chosen = pol.allowed ? pol.action : "HOLD";
      const opt = l.options.find((o) => o.action === (p.action as string));
      const kind: DecisionRecord["kind"] = chosen === "PROPOSE_VAULT_RELEASE" ? "cfo.proposal" : l.forced ? "cfo.liquidation_guard" : "cfo.defi";
      const rec: DecisionRecord = {
        id: newId(), at: new Date().toISOString(), agent: "cfo", kind, trigger: `${s.trigger}${s.observation.scenario ? ` · ${s.observation.scenario}` : ""}`,
        inputs: l.snap.inputs, options: l.options.map((o) => ({ action: o.action, expected_value: o.expected_value, why: o.why })),
        rejected: rejectedOf(l.options, chosen as never).concat(pol.allowed || p.action === "HOLD" ? [] : [{ action: p.action, reason: `LLM proposed it; policy refused: ${pol.checks.find((c) => !c.ok)?.detail ?? "refused"}` }]),
        choice: { action: chosen, ...(pol.amount > 0n ? { amount: pol.amount.toString(), asset: pol.asset ?? undefined } : {}) },
        reasons: p.reason.split(" | "), expected_effect: pr.expected_effect ?? "", confidence: pr.confidence ?? 0,
        policy: { rule_version: RULE_VERSION, checks: pol.checks }, naive_rule: { choice: l.naive, differs: pr.llm === true && l.naive !== chosen },
        prompt_sha256: PROMPT_SHA256, model: pr.model ?? null, llm_payment_tx: pr.paymentTx ?? null,
        expected: { value_usd: opt?.expected_value ?? 0, out_micro: out.quote?.expectedOut, amount_in: out.quote?.amountIn },
        txs: out.txs, error: out.error, drill: l.drillLevel || /drill/.test(l.levelSource),
      };
      const hcs = await recordDecision(ctx.db, cfo, rec, { runId: ctx.runId, proposalTo: chosen === "PROPOSE_VAULT_RELEASE" ? "guard" : undefined });
      await ctx.db.insert(kv).values({ key: "cfo.last_level", value: { level: l.level, at: rec.at } }).onConflictDoUpdate({ target: kv.key, set: { value: { level: l.level, at: rec.at } } });
      return { result: { decisionId: rec.id, choice: rec.choice, txs: rec.txs, hcs, error: out.error ?? null, differsFromNaive: rec.naive_rule.differs }, log: [`act: ${chosen}${rec.txs.length ? ` (${rec.txs.length} tx)` : ""}; HCS seq ${hcs.seq}`] };
    } finally { cfo.client.close(); live.delete(ctx.runId); }
  },
};
