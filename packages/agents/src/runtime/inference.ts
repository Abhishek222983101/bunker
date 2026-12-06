// Inference caps + structured output (PE.4, ARCH §17). Event-woken LLMs cannot overspend: each agent has a hard daily
// call cap counted from payments_out; at the cap it runs on rules only and says `llm: capped`.
import { and, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { paymentsOut, db as makeDb, type Db } from "@bunker/db";
import type { AgentName } from "@bunker/hedera";
import { chat, MODELS, type ChatMessage } from "../llm/rhizo.ts";

export const INFERENCE_DAILY_CALLS: Record<AgentName, number> = { watch: 80, desk: 60, cfo: 48, guard: 0 };

export async function inferenceBudget(agent: AgentName, db: Db = makeDb()) {
  const since = new Date(Date.now() - 24 * 3600_000);
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(paymentsOut).where(and(eq(paymentsOut.agent, agent), eq(paymentsOut.purpose, "inference"), gte(paymentsOut.createdAt, since)));
  const used = r?.n ?? 0;
  return { used, cap: INFERENCE_DAILY_CALLS[agent], capped: used >= INFERENCE_DAILY_CALLS[agent] };
}

export type Structured<T> = { ok: true; value: T; paymentTx?: string; spend: bigint; model: string } | { ok: false; reason: "capped" | "offline" | "invalid" | "error"; detail?: string };

/** One paid Rhizo call (through the policy-guarded buyer) validated against a zod schema, one repair retry. */
export async function structured<T>(agent: AgentName, schema: z.ZodType<T>, messages: ChatMessage[], opts: { db?: Db; model?: string } = {}): Promise<Structured<T>> {
  const b = await inferenceBudget(agent, opts.db);
  if (b.capped) return { ok: false, reason: "capped", detail: `${b.used}/${b.cap} calls today` };
  if (process.env.BUNKER_OFFLINE === "1") return { ok: false, reason: "offline" };
  let spend = 0n; let tx: string | undefined; let model = "";
  const parse = (t: string) => { const m = t.match(/\{[\s\S]*\}/); if (!m) return null; try { return schema.parse(JSON.parse(m[0])); } catch { return null; } };
  try {
    let msgs = messages;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await chat(agent, msgs, { model: opts.model ?? MODELS.json, maxTokens: 700, timeoutMs: 45_000 });
      if (r.payment) { spend += r.payment.amount; tx = r.payment.tx; }
      model = r.model;
      const v = parse(r.content);
      if (v) return { ok: true, value: v, paymentTx: tx, spend, model };
      msgs = [...messages, { role: "assistant", content: r.content.slice(0, 800) }, { role: "user", content: "That was not valid JSON for the schema. Reply with only the JSON object." }];
    }
    return { ok: false, reason: "invalid" };
  } catch (e) { return { ok: false, reason: "error", detail: (e as Error).message.slice(0, 160) }; }
}
