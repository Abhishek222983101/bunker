// P7.3: the LLM fills the ARCH §9.5 schema (zod-validated, one repair retry inside structured(), otherwise HOLD).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { paymentsOut, type Db } from "@bunker/db";
import { structured } from "../runtime/inference.ts";
import type { Option } from "./options.ts";
import type { Snapshot } from "./snapshot.ts";

const PROMPT = readFileSync(new URL("../../prompts/cfo.md", import.meta.url), "utf8").replace(/<!--[\s\S]*?-->/, "").trim();
export const PROMPT_SHA256 = createHash("sha256").update(PROMPT).digest("hex");
export const LLM_TOTAL_CAP_MICRO = 60_000n; // 0.06 USDC for every paid CFO decision call (task budget)

const clip = (n: number) => (s: string) => s.slice(0, n);
export const DecisionSchema = z.object({
  action: z.enum(["HOLD", "SWAP_HBAR_TO_USDC", "SWAP_USDC_TO_HBAR", "DEPOSIT_BONZO", "WITHDRAW_BONZO", "REPAY_BONZO", "SWEEP_TO_VAULT", "PROPOSE_VAULT_RELEASE"]),
  asset: z.enum(["HBAR", "USDC"]).default("USDC"),
  amount_pct: z.coerce.number().min(0).max(100),
  reasons: z.array(z.string().transform(clip(140))).min(1).max(5).transform((a) => a.slice(0, 3)),
  expected_effect: z.string().transform(clip(200)),
  confidence: z.coerce.number().min(0).max(1).default(0.5),
});
export type LlmDecision = z.infer<typeof DecisionSchema>;

export async function cfoLlmSpent(db: Db): Promise<bigint> {
  const [r] = await db.select({ n: sql<string>`coalesce(sum(${paymentsOut.amount}),0)` }).from(paymentsOut).where(and(eq(paymentsOut.agent, "cfo"), eq(paymentsOut.purpose, "inference")));
  return BigInt(r?.n ?? 0);
}

export function promptInput(s: Snapshot, level: number, options: Option[], trigger: string, caps: unknown) {
  return {
    trigger, threat_level: level, snapshot: Object.fromEntries(s.inputs.map((i) => [i.name, i.value])),
    positions: { bonzo_usdc_deposited: Number(s.bonzo.usdcDeposited) / 1e6, bonzo_usdc_debt: Number(s.bonzo.usdcDebt) / 1e6 },
    menu: options.map((o) => ({ action: o.action, expected_value_usd: o.expected_value, why: o.why, policy_allows: o.policy.allowed, policy_note: o.policy.checks.find((c) => !c.ok)?.detail })),
    caps: JSON.parse(JSON.stringify(caps, (_k, v) => (typeof v === "bigint" ? v.toString() : v))),
  };
}

export type DecideResult =
  | { ok: true; decision: LlmDecision; model: string; paymentTx?: string; spend: bigint; raw: unknown }
  | { ok: false; decision: LlmDecision; reason: string; spend: bigint; raw?: unknown };

const HOLD: LlmDecision = { action: "HOLD", asset: "USDC", amount_pct: 0, reasons: ["no valid model decision; failing safe"], expected_effect: "no change", confidence: 0 };

export async function decide(db: Db, input: ReturnType<typeof promptInput>): Promise<DecideResult> {
  const spent = await cfoLlmSpent(db);
  if (spent >= LLM_TOTAL_CAP_MICRO) return { ok: false, decision: { ...HOLD, reasons: [`CFO inference budget used (${spent}/${LLM_TOTAL_CAP_MICRO} micro-USDC); holding`] }, reason: "budget", spend: 0n };
  const r = await structured("cfo", DecisionSchema, [{ role: "system", content: PROMPT }, { role: "user", content: JSON.stringify(input) }], { db });
  if (!r.ok) return { ok: false, decision: { ...HOLD, reasons: [`model unavailable (${r.reason}${r.detail ? `: ${r.detail}` : ""}); holding`] }, reason: r.reason, spend: 0n };
  return { ok: true, decision: r.value, model: r.model, paymentTx: r.paymentTx, spend: r.spend, raw: r.value };
}
