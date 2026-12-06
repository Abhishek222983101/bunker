// P7.5 record + P7.9 scoring. One decision = one `decisions` row + one PQ-signed envelope anchored on HCS `decisions`.
import { eq } from "drizzle-orm";
import { ulid } from "ulid";
import { agentRuns, decisionScores, decisions, type Db } from "@bunker/db";
import { buildEnvelope, countersignSlh } from "@bunker/core";
import { RULE_VERSION } from "@bunker/core/policy";
import { currentPqKeys, hashscan, mirror, publishEnvelope, readRegistry, USDC_DEFI, type AgentHandle } from "@bunker/hedera";
import type { Input } from "./snapshot.ts";
import type { Option } from "./options.ts";

export type DecisionRecord = {
  id: string; at: string; agent: "cfo"; kind: "cfo.defi" | "cfo.dca" | "cfo.lp_open" | "cfo.lp_guard" | "cfo.liquidation_guard" | "cfo.proposal"; trigger: string;
  inputs: Input[]; options: { action: string; expected_value: number; why: string }[]; rejected: { action: string; reason: string }[];
  choice: { action: string; amount?: string; asset?: string }; reasons: string[]; expected_effect: string; confidence: number;
  policy: { rule_version: string; checks: { rule: string; ok: boolean; detail: string }[] };
  naive_rule: { choice: string; differs: boolean }; prompt_sha256: string | null; model: string | null; llm_payment_tx: string | null;
  expected: { value_usd: number; out_micro?: string; amount_in?: string }; txs: { label: string; url: string }[]; error?: string; drill: boolean;
};

export const appUrl = () => process.env.APP_URL ?? "https://bunker-delta-two.vercel.app";

/** Insert the row, sign (ML-DSA + SLH-DSA), anchor on HCS decisions, store seq + envelope. Returns the HCS pointer. */
export async function recordDecision(db: Db, cfo: AgentHandle, rec: DecisionRecord, o: { runId?: string; proposalTo?: "guard" } = {}) {
  await db.insert(decisions).values({
    id: rec.id, agent: "cfo", inputs: rec.inputs,
    options: { options: rec.options, rejected: rec.rejected, naive_rule: rec.naive_rule, trigger: rec.trigger, kind: rec.kind, reasons: rec.reasons, expected_effect: rec.expected_effect, confidence: rec.confidence, expected: rec.expected, error: rec.error ?? null },
    llmRaw: { model: rec.model, payment_tx: rec.llm_payment_tx, reasons: rec.reasons }, choice: rec.choice, policy: rec.policy, ruleVersion: RULE_VERSION,
    promptSha256: rec.prompt_sha256, txs: rec.txs, drill: rec.drill,
  });
  if (o.runId) await db.update(agentRuns).set({ decisionId: rec.id }).where(eq(agentRuns.id, o.runId));
  return anchorDecision(db, cfo, rec, o);
}

/** Sign + anchor an already-inserted decision (also used to re-anchor a row whose HCS publish was interrupted). */
export async function anchorDecision(db: Db, cfo: AgentHandle, rec: DecisionRecord, o: { proposalTo?: "guard" } = {}) {
  const reg = await readRegistry(db);
  const topic = reg.topics.decisions?.id ?? process.env.TOPIC_DECISIONS!;
  const keys = await currentPqKeys(db, "cfo");
  const env = buildEnvelope("decision", rec, keys, { signer: "cfo", slh: "defer", drill: rec.drill });
  const full = countersignSlh(env, keys);
  const url = `${appUrl()}/api/data/decisions?id=${rec.id}`;
  const x: Record<string, string | number | boolean> = { id: rec.id, act: rec.choice.action, k: rec.kind };
  if (o.proposalTo) x.to = o.proposalTo;
  if (rec.choice.amount) x.amt = rec.choice.amount;
  const firstTx = /transaction\/([^?#]+)/.exec(rec.txs[0]?.url ?? "")?.[1];
  if (firstTx) x.tx = decodeURIComponent(firstTx);
  const pub = await publishEnvelope(cfo.client, topic, full, { url, x });
  const anchored = { ...full, anchors: { hcs: { topic: pub.topicId, seq: pub.seq, ts: new Date().toISOString() } } };
  await db.update(decisions).set({ envelope: { payload: rec, envelope: anchored }, hcsSeq: pub.seq }).where(eq(decisions.id, rec.id));
  return { topic: pub.topicId, seq: pub.seq, url: hashscan.message(pub.topicId, pub.seq), txId: pub.txId };
}

/** P7.6: a CFO→guard proposal is an anchored decision with x.to="guard"; guard (and the human ceremony) act on it, never the CFO. */
export const newId = () => ulid();

// ---- P7.9 scoring: expected (the model's number at decision time) versus realised (what the chain says afterwards) ----
const feeUsd = (tinybars: number, usdPerHbar: number) => (tinybars / 1e8) * usdPerHbar;

/** Scores a swap decision: realised USDC received (mirror token transfer) against the QuoterV2 quote, plus the real fee. -1..1. */
export async function scoreDecision(db: Db, id: string): Promise<{ score: number; expected: unknown; realised: unknown; note: string } | null> {
  const [d] = await db.select().from(decisions).where(eq(decisions.id, id));
  if (!d) return null;
  const rec = (d.envelope as { payload?: DecisionRecord } | null)?.payload;
  const exp = rec?.expected;
  const swapTx = (d.txs as { label: string; url: string }[] | null)?.find((t) => /swap/i.test(t.label) && !/failed/i.test(t.label));
  if (!rec || !exp || !swapTx || !exp.out_micro) return null;
  const txId = decodeURIComponent(/transaction\/([^?#]+)/.exec(swapTx.url)![1]!);
  const recs = (await mirror().transaction(txId)) as unknown as { charged_tx_fee?: number; token_transfers?: { token_id: string; account: string; amount: number }[] }[];
  if (!recs.length) return null;
  const t = { charged_tx_fee: recs[0]!.charged_tx_fee, token_transfers: recs.flatMap((r) => r.token_transfers ?? []) };
  const cfoId = (await readRegistry(db)).accounts.cfo!.id;
  const got = BigInt(t.token_transfers?.filter((x) => x.token_id === USDC_DEFI.id && x.account === cfoId && x.amount > 0).reduce((a, x) => a + x.amount, 0) ?? 0);
  const expOut = BigInt(exp.out_micro);
  const slipPct = expOut > 0n ? Number(((got - expOut) * 10_000n) / expOut) / 100 : 0;
  const fee = feeUsd(t.charged_tx_fee ?? 0, Number(expOut) / 1e6 / (Number(exp.amount_in ?? 1) / 1e8));
  const score = Math.max(-1, Math.min(1, 1 + slipPct / 1)); // 0% slippage = +1; −1% = 0; −2% = −1; positive surprise capped at 1
  const expected = { quoted_out_micro: expOut.toString(), model_ev_usd: exp.value_usd, amount_in: exp.amount_in };
  const realised = { received_micro: got.toString(), vs_quote_pct: slipPct, fee_usd_at_pool_price: Number(fee.toFixed(4)), tx: swapTx.url };
  const note = `received ${Number(got) / 1e6} USDC vs quoted ${Number(expOut) / 1e6} (${slipPct >= 0 ? "+" : ""}${slipPct}%); fee ≈ $${fee.toFixed(3)} at the pool price`;
  const ex = await db.select().from(decisionScores).where(eq(decisionScores.decisionId, id));
  if (!ex.length) await db.insert(decisionScores).values({ decisionId: id, agent: "cfo", expected, realised, score, note });
  return { score, expected, realised, note };
}


/** Rebuilds the record from the stored row and anchors it (recovery after a failed HCS publish). */
export async function reanchorDecision(db: Db, cfo: AgentHandle, id: string) {
  const [r] = await db.select().from(decisions).where(eq(decisions.id, id));
  if (!r || r.hcsSeq) throw new Error("decision missing or already anchored");
  const o = r.options as { options: DecisionRecord["options"]; rejected: DecisionRecord["rejected"]; naive_rule: DecisionRecord["naive_rule"]; trigger: string; kind: DecisionRecord["kind"]; reasons: string[]; expected_effect: string; confidence: number; expected: DecisionRecord["expected"]; error: string | null };
  const l = (r.llmRaw ?? {}) as { model?: string | null; payment_tx?: string | null };
  const rec: DecisionRecord = { id: r.id, at: r.createdAt.toISOString(), agent: "cfo", kind: o.kind, trigger: o.trigger, inputs: r.inputs as Input[], options: o.options, rejected: o.rejected, choice: r.choice as DecisionRecord["choice"], reasons: o.reasons, expected_effect: o.expected_effect, confidence: o.confidence, policy: r.policy as DecisionRecord["policy"], naive_rule: o.naive_rule, prompt_sha256: r.promptSha256, model: l.model ?? null, llm_payment_tx: l.payment_tx ?? null, expected: o.expected, txs: r.txs as DecisionRecord["txs"], error: o.error ?? undefined, drill: r.drill };
  return anchorDecision(db, cfo, rec, { proposalTo: rec.kind === "cfo.proposal" ? "guard" : undefined });
}
