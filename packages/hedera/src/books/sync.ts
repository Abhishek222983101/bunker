// Books sync (ARCH §9.2.1): page each of our accounts' transactions from the mirror after a per-account cursor,
// classify, upsert ledger_lines (unique per tx/account/asset), and classify paying counterparties by funding trail.
import { inArray, eq } from "drizzle-orm";
import { counterparties, kv, ledgerLines, payments, paymentsOut, type Db } from "@bunker/db";
import { mirror as defaultMirror, toMirrorTxId, type Mirror } from "../mirror/client.ts";
import { readRegistry } from "../registry.ts";
import { AGENTS, OWNER_SOURCES, BLOCKY402, RHIZO } from "../constants.ts";
import { classifyTx, type ClassifyCtx, type Line } from "./classify.ts";
import { MirrorSchemas } from "../mirror/index.ts";

/** kv: transaction id -> transaction name for network-fee lines (lets the operating P&L tell setup, drills and treasury from recurring fees). */
export const NAMES_KEY = "books.txnames";
const cursorKey = (a: string) => `books.cursor.${a}`;

export async function syncBooks(db: Db, m: Mirror = defaultMirror()): Promise<{ lines: number; accounts: number }> {
  const reg = await readRegistry(db);
  const agentIds = AGENTS.map((a) => reg.accounts[a]?.id).filter((x): x is string => !!x);
  const ownerSources = new Set<string>(Object.values(OWNER_SOURCES));
  const ours = new Set<string>([...agentIds, ...ownerSources]);
  const [pin, pout] = await Promise.all([
    db.select({ tx: payments.paymentTxId }).from(payments),
    db.select({ tx: paymentsOut.txId }).from(paymentsOut),
  ]);
  const ctx: ClassifyCtx = {
    ours, ownerSources, booksOpenAt: reg.booksOpenAt ?? null,
    paidIn: new Set(pin.map((p) => toMirrorTxId(p.tx))),
    paidOut: new Set(pout.filter((p) => p.tx).map((p) => toMirrorTxId(p.tx!))),
  };
  let total = 0;
  const [nm] = await db.select().from(kv).where(eq(kv.key, NAMES_KEY));
  const names = { ...((nm?.value ?? {}) as Record<string, string>) };
  let namesDirty = false;
  for (const account of agentIds) {
    const [cur] = await db.select().from(kv).where(eq(kv.key, cursorKey(account)));
    const after = (cur?.value as { ts?: string } | undefined)?.ts;
    const lines: Line[] = [];
    let last = after;
    for await (const raw of m.transactions(account, { after, order: "asc", max: 2_000 })) {
      const tx = MirrorSchemas.Transaction.parse(raw);
      const ls = classifyTx(tx, account, ctx);
      lines.push(...ls);
      if (ls.some((l) => l.category === "cost.network") && names[tx.transaction_id] !== tx.name) { names[tx.transaction_id] = tx.name; namesDirty = true; }
      last = tx.consensus_timestamp;
    }
    for (let i = 0; i < lines.length; i += 200) {
      await db.insert(ledgerLines).values(lines.slice(i, i + 200).map((l) => ({ ...l }))).onConflictDoNothing();
    }
    if (last && last !== after) await db.insert(kv).values({ key: cursorKey(account), value: { ts: last } }).onConflictDoUpdate({ target: kv.key, set: { value: { ts: last } } });
    total += lines.length;
  }
  if (namesDirty) await db.insert(kv).values({ key: NAMES_KEY, value: names }).onConflictDoUpdate({ target: kv.key, set: { value: names } });
  await classifyCounterparties(db, m, ours);
  return { lines: total, accounts: agentIds.length };
}

/** Revenue counterparties: `ours` if any sender within depth 2 of their funding trail is ours, else `outside`. */
export async function classifyCounterparties(db: Db, m: Mirror, ours: ReadonlySet<string>) {
  const revenue = await db.selectDistinct({ cp: ledgerLines.counterparty }).from(ledgerLines).where(eq(ledgerLines.category, "revenue"));
  const cps = revenue.map((r) => r.cp).filter((x): x is string => !!x);
  if (!cps.length) return;
  const known = new Set((await db.select({ a: counterparties.account }).from(counterparties).where(inArray(counterparties.account, cps))).map((r) => r.a));
  for (const cp of cps.filter((c) => !known.has(c))) {
    const trail = await fundingTrail(m, cp, 2);
    const isOurs = ours.has(cp) || trail.some((t) => ours.has(t.from));
    await db.insert(counterparties).values({ account: cp, class: isOurs ? "ours" : "outside", fundingTrail: trail, label: ours.has(cp) ? "labelled owner source" : null, checkedAt: new Date() }).onConflictDoNothing();
  }
}

export type TrailHop = { depth: number; account: string; from: string; tx: string; asset: string };
const SYSTEM = (a: string) => /^0\.0\.\d{1,3}$/.test(a) || a === BLOCKY402.feePayer || a === RHIZO.payee;

/** First inbound HBAR/USDC senders of an account, recursively (depth ≤ 2, ≤ 3 senders per hop). */
export async function fundingTrail(m: Mirror, account: string, depth: number, seen = new Set<string>()): Promise<TrailHop[]> {
  if (depth <= 0 || seen.has(account)) return [];
  seen.add(account);
  const hops: TrailHop[] = [];
  for await (const raw of m.transactions(account, { order: "asc", max: 25 })) {
    const tx = MirrorSchemas.Transaction.parse(raw);
    const senders = [
      ...tx.transfers.filter((t) => t.amount < 0 && !SYSTEM(t.account) && t.account !== account && tx.transfers.some((x) => x.account === account && x.amount > 0)).map((t) => ({ from: t.account, asset: "HBAR" })),
      ...tx.token_transfers.filter((t) => t.amount < 0 && t.account !== account && tx.token_transfers.some((x) => x.account === account && x.amount > 0 && x.token_id === t.token_id)).map((t) => ({ from: t.account, asset: t.token_id })),
    ];
    for (const s of senders) if (!hops.some((h) => h.from === s.from)) hops.push({ depth: 3 - depth, account, from: s.from, tx: tx.transaction_id, asset: s.asset });
    if (hops.length >= 3) break;
  }
  const deeper = await Promise.all(hops.map((h) => fundingTrail(m, h.from, depth - 1, seen)));
  return [...hops, ...deeper.flat()];
}
