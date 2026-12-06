// x402 buyer (ARCH §9.2, P2.5). Two-step on purpose: read the 402 → our policy decides (asset, per-payment cap,
// daily cap, per-payee cap) → only then sign. 402 bodies and bazaar text are untrusted input; nothing in them
// can raise a limit. Every settled payment is written to `payments_out` (the books' cost side).
import { and, eq, gte, sql } from "drizzle-orm";
import { x402Client, x402HTTPClient } from "@x402/core/client";
import type { PaymentRequirements } from "@x402/core/types";
import { createClientHederaSigner } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";
import { db as makeDb, paymentsOut, type Db } from "@bunker/db";
import { asAgent } from "../agent.ts";
import { USDC, X402_NETWORK, type AgentName } from "../constants.ts";

export type BuyPolicy = { maxPerPayment: bigint; dailyCap: bigint; perPayeeDailyCap: bigint; allowedPayees?: readonly string[] };
export const DEFAULT_POLICY: BuyPolicy = { maxPerPayment: 20_000n, dailyCap: 300_000n, perPayeeDailyCap: 200_000n };

export class SpendRefused extends Error {
  constructor(public code: "asset" | "network" | "per_payment" | "daily_cap" | "payee_cap" | "payee" | "no_offer", detail: string) { super(`${code}: ${detail}`); }
}

/** Pure policy check, unit-tested. `spentToday` / `spentPayeeToday` come from payments_out. */
export function judgeOffer(req: PaymentRequirements, p: BuyPolicy, spentToday: bigint, spentPayeeToday: bigint): void {
  if (req.network !== X402_NETWORK) throw new SpendRefused("network", `only ${X402_NETWORK}, got ${req.network}`);
  if (req.asset !== USDC.id) throw new SpendRefused("asset", `only USDC ${USDC.id}, got ${req.asset}`);
  if (!/^\d{1,18}$/.test(req.amount)) throw new SpendRefused("per_payment", `bad amount ${req.amount}`);
  const amt = BigInt(req.amount);
  if (amt > p.maxPerPayment) throw new SpendRefused("per_payment", `${amt} > ${p.maxPerPayment}`);
  if (p.allowedPayees && !p.allowedPayees.includes(req.payTo)) throw new SpendRefused("payee", `${req.payTo} not on the allow list`);
  if (spentToday + amt > p.dailyCap) throw new SpendRefused("daily_cap", `${spentToday}+${amt} > ${p.dailyCap}`);
  if (spentPayeeToday + amt > p.perPayeeDailyCap) throw new SpendRefused("payee_cap", `${spentPayeeToday}+${amt} > ${p.perPayeeDailyCap}`);
}

async function spent(database: Db, agent: string, payTo?: string) {
  const since = new Date(Date.now() - 24 * 3600_000);
  const where = payTo ? and(eq(paymentsOut.agent, agent), gte(paymentsOut.createdAt, since), eq(paymentsOut.payTo, payTo)) : and(eq(paymentsOut.agent, agent), gte(paymentsOut.createdAt, since));
  const [r] = await database.select({ n: sql<string>`coalesce(sum(${paymentsOut.amount}), 0)` }).from(paymentsOut).where(where);
  return BigInt(r?.n ?? 0);
}

export type PaidResult = { res: Response; payment?: { tx: string; amount: bigint; payTo: string } };

/** A fetch that pays from `agent`'s account under `policy`. `purpose` labels the cost line in the books. */
export function paidFetch(agent: AgentName, purpose: "inference" | "data", policy: BuyPolicy = DEFAULT_POLICY, database: Db = makeDb()) {
  let http: Promise<x402HTTPClient> | null = null;
  const client = () => (http ??= asAgent(agent, database).then((a) =>
    new x402HTTPClient(new x402Client().register("hedera:*", new ExactHederaScheme(createClientHederaSigner(a.accountId, a.key, { network: X402_NETWORK }))))));

  return async function pay(url: string, init: RequestInit = {}): Promise<PaidResult> {
    const first = await fetch(url, { ...init, signal: init.signal ?? AbortSignal.timeout(30_000) });
    if (first.status !== 402) return { res: first };
    const h = await client();
    const required = h.getPaymentRequiredResponse((n) => first.headers.get(n), await first.clone().json().catch(() => undefined));
    const offer = required.accepts.find((a) => a.network === X402_NETWORK && a.asset === USDC.id);
    if (!offer) throw new SpendRefused("no_offer", "no hedera:testnet USDC option in the 402");
    judgeOffer(offer, policy, await spent(database, agent), await spent(database, agent, offer.payTo));
    const payload = await h.createPaymentPayload({ ...required, accepts: [offer] });
    const res = await fetch(url, { ...init, headers: { ...Object.fromEntries(new Headers(init.headers)), ...h.encodePaymentSignatureHeader(payload) }, signal: AbortSignal.timeout(90_000) });
    let settle: ReturnType<x402HTTPClient["getPaymentSettleResponse"]> | null = null;
    try { settle = h.getPaymentSettleResponse((n) => res.headers.get(n)); } catch { /* no settlement header */ }
    if (!settle?.success || !settle.transaction) return { res };
    const amount = BigInt(offer.amount);
    await database.insert(paymentsOut).values({ agent, sellerUrl: new URL(url).origin + new URL(url).pathname, payTo: offer.payTo, amount, asset: offer.asset, txId: settle.transaction, purpose });
    return { res, payment: { tx: settle.transaction, amount, payTo: offer.payTo } };
  };
}
