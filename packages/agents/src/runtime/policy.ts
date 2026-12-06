// The guard (PE.3). Kit policies gate only Kit tools; every other outbound action (x402 buyer, ENS, Bloxchain, HCS)
// goes through assertAllowed(): destination must be a committed exit or an allow-listed payee, with a per-payee
// daily budget and per-payment cap. Config is human-owned (registry + kv); an agent can propose, never loosen.
import { and, eq, gte, sql } from "drizzle-orm";
import { kv, paymentsOut, type Db, db as makeDb } from "@bunker/db";
import { readRegistry, RHIZO, BLOCKY402, type AgentName } from "@bunker/hedera";
import { ulid } from "ulid";
import type { GuardKind } from "./types.ts";

export type PayeeRule = { label: string; dailyBudget: bigint; maxPerPayment: bigint; agents?: AgentName[] };
export type GuardPolicy = {
  /** Committed exits (sealed addresses, vault): the only destinations for a `transfer`. */
  exits: ReadonlySet<string>;
  payees: Record<string, PayeeRule>;
  agentDailyCap: bigint;
  allowedKinds: ReadonlySet<GuardKind>;
};
export type GuardRequest = { agent: AgentName; kind: GuardKind; payee?: string; amount?: bigint; asset?: string; purpose?: string; tool?: string };
export type Decision = { ok: true } | { ok: false; rule: string; detail: string };

export class PolicyRefused extends Error {
  constructor(public rule: string, public detail: string) { super(`[policy:${rule}] ${detail}`); }
}

export const AGENT_DAILY_CAP: Record<AgentName, bigint> = { desk: 300_000n, watch: 300_000n, cfo: 200_000n, guard: 0n };
const KINDS: Record<AgentName, GuardKind[]> = { desk: ["payment", "hcs"], watch: ["payment", "hcs"], cfo: ["payment", "transfer", "hcs", "bloxchain", "ens"], guard: ["hcs", "bloxchain"] };
const BASE_PAYEES: Record<string, PayeeRule> = {
  [RHIZO.payee]: { label: "Rhizo inference", dailyBudget: 250_000n, maxPerPayment: 5_000n },
  [BLOCKY402.feePayer]: { label: "Blocky402 fee payer", dailyBudget: 0n, maxPerPayment: 0n },
};
const num = (v: unknown) => { try { return BigInt(v as string); } catch { return 0n; } };

/** Human-maintained payee allow-list in kv `policy.payees` ({account: {label, dailyBudget, maxPerPayment, agents?}}), strings for bigint. */
export async function loadPolicy(agent: AgentName, db: Db = makeDb()): Promise<GuardPolicy> {
  const reg = await readRegistry(db);
  const exits = new Set<string>([reg.accounts["sealed-1"]?.id, reg.accounts["sealed-2"]?.id, reg.accounts.vault?.id].filter((x): x is string => !!x));
  const [row] = await db.select().from(kv).where(eq(kv.key, "policy.payees"));
  const payees: Record<string, PayeeRule> = { ...BASE_PAYEES };
  for (const [acct, r] of Object.entries((row?.value ?? {}) as Record<string, { label: string; dailyBudget: string; maxPerPayment: string; agents?: AgentName[] }>)) {
    payees[acct] = { label: r.label, dailyBudget: num(r.dailyBudget), maxPerPayment: num(r.maxPerPayment), agents: r.agents };
  }
  return { exits, payees, agentDailyCap: AGENT_DAILY_CAP[agent], allowedKinds: new Set(KINDS[agent]) };
}

/** Pure rule check, unit-tested. spentAgent / spentPayee = last 24 h from payments_out. */
export function evaluate(p: GuardPolicy, r: GuardRequest, spentAgent: bigint, spentPayee: bigint): Decision {
  const no = (rule: string, detail: string): Decision => ({ ok: false, rule, detail });
  if (!p.allowedKinds.has(r.kind)) return no("kind_not_allowed", `${r.agent} may not do ${r.kind}`);
  if (r.kind === "transfer") {
    if (!r.payee || !p.exits.has(r.payee)) return no("destination_not_committed", `${r.payee ?? "none"} is not a committed exit`);
    return { ok: true }; // exits are fixed by the ceremony; amounts are bound by the committed schedule, not by the agent
  }
  if (r.kind === "payment") {
    const rule = r.payee ? p.payees[r.payee] : undefined;
    if (!r.payee || !rule) return no("payee_not_allowed", `${r.payee ?? "none"} is not on the allow list`);
    if (rule.agents && !rule.agents.includes(r.agent)) return no("payee_not_for_agent", `${r.payee} is not allowed for ${r.agent}`);
    const amt = r.amount ?? 0n;
    if (amt > rule.maxPerPayment) return no("per_payment_cap", `${amt} > ${rule.maxPerPayment} for ${rule.label}`);
    if (spentPayee + amt > rule.dailyBudget) return no("payee_budget", `${spentPayee}+${amt} > ${rule.dailyBudget} for ${rule.label}`);
    if (spentAgent + amt > p.agentDailyCap) return no("agent_daily_cap", `${spentAgent}+${amt} > ${p.agentDailyCap}`);
  }
  return { ok: true };
}

async function spent(db: Db, agent: string, payTo?: string): Promise<bigint> {
  const since = new Date(Date.now() - 24 * 3600_000);
  const where = payTo ? and(eq(paymentsOut.agent, agent), gte(paymentsOut.createdAt, since), eq(paymentsOut.payTo, payTo)) : and(eq(paymentsOut.agent, agent), gte(paymentsOut.createdAt, since));
  const [r] = await db.select({ n: sql<string>`coalesce(sum(${paymentsOut.amount}), 0)` }).from(paymentsOut).where(where);
  return BigInt(r?.n ?? 0);
}

/** Records a refusal with its rule (shown on /agents). Never throws. */
export async function logRefusal(db: Db, r: GuardRequest, rule: string, detail: string) {
  console.warn(`[guard] refused ${r.agent} ${r.tool ?? r.kind}: ${rule}`);
  try {
    const value = { at: new Date().toISOString(), agent: r.agent, kind: r.kind, tool: r.tool ?? null, rule, detail, payee: r.payee ?? null, amount: r.amount?.toString() ?? null };
    await db.insert(kv).values({ key: `refusal.${Date.now()}.${ulid().slice(-6)}`, value });
  } catch (e) { console.error("[guard] could not log refusal:", (e as Error).message.slice(0, 80)); }
}

/** Throws PolicyRefused (after logging it) unless the request passes every rule. */
export async function assertAllowed(r: GuardRequest, opts: { db?: Db; policy?: GuardPolicy } = {}): Promise<void> {
  const db = opts.db ?? makeDb();
  const policy = opts.policy ?? (await loadPolicy(r.agent, db));
  const d = evaluate(policy, r, r.kind === "payment" ? await spent(db, r.agent) : 0n, r.kind === "payment" && r.payee ? await spent(db, r.agent, r.payee) : 0n);
  if (!d.ok) { await logRefusal(db, r, d.rule, d.detail); throw new PolicyRefused(d.rule, d.detail); }
}

/** BuyPolicy for the x402 buyer derived from the guard config: same allow-list, same caps. */
export async function buyPolicyFor(agent: AgentName, db: Db = makeDb()) {
  const p = await loadPolicy(agent, db);
  const payees = Object.entries(p.payees).filter(([, r]) => r.dailyBudget > 0n && (!r.agents || r.agents.includes(agent)));
  return {
    maxPerPayment: payees.reduce((m, [, r]) => (r.maxPerPayment > m ? r.maxPerPayment : m), 0n),
    dailyCap: p.agentDailyCap,
    perPayeeDailyCap: payees.reduce((m, [, r]) => (r.dailyBudget > m ? r.dailyBudget : m), 0n),
    allowedPayees: payees.map(([a]) => a),
  };
}
