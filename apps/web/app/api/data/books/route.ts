// The Most Profitable Agent ledger: every line from the mirror node with a HashScan link, classified,
// with outside vs ours revenue kept apart. Syncs from the mirror in the background (30 s throttle).
import { after, connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, counterparties, kv, ledgerLines } from "@bunker/db";
import { syncBooks, totals } from "@bunker/hedera/books";
import { mirror, usdPerHbar, tokenBalance } from "@bunker/hedera/mirror";
import { readRegistry } from "@bunker/hedera/registry";
import { AGENTS, OWNER_SOURCES, USDC, hashscan } from "@bunker/hedera/constants";
import { json } from "@/lib/server/http";

async function maybeSync() {
  const d = db();
  const [row] = await d.select().from(kv).where(eq(kv.key, "books.synced_at"));
  const last = (row?.value as { at?: number } | undefined)?.at ?? 0;
  if (Date.now() - last < 30_000) return;
  await d.insert(kv).values({ key: "books.synced_at", value: { at: Date.now() } }).onConflictDoUpdate({ target: kv.key, set: { value: { at: Date.now() } } });
  await syncBooks(d);
}

export async function GET(req: Request) {
  await connection();
  const d = db();
  if (new URL(req.url).searchParams.get("sync") === "now") await syncBooks(d);
  else after(() => maybeSync().catch((e) => console.error("[books] sync", e)));
  const [rows, cps, reg, rate] = await Promise.all([
    d.select().from(ledgerLines).orderBy(desc(ledgerLines.consensusTs)).limit(2000),
    d.select().from(counterparties),
    readRegistry(d),
    usdPerHbar(),
  ]);
  const classMap = new Map(cps.map((c) => [c.account, c.class]));
  const balances = await Promise.all(AGENTS.map(async (a) => {
    const id = reg.accounts[a]?.id;
    const acc = id ? await mirror().account(id).catch(() => null) : null;
    return { agent: a, id, hbar: acc ? acc.balance.balance / 1e8 : null, usdc: acc ? Number(tokenBalance(acc, USDC.id) ?? 0n) / 1e6 : null };
  }));
  const spendableUsd = balances.reduce((n, b) => n + (b.usdc ?? 0) + (b.hbar ?? 0) * rate, 0);
  const t = totals(rows.map((r) => ({ ...r, amount: BigInt(r.amount) })), {
    classOf: (cp) => (cp ? ((classMap.get(cp) as "outside" | "ours" | undefined) ?? "unknown") : "unknown"),
    ownerSources: new Set(Object.values(OWNER_SOURCES)), booksOpenAt: reg.booksOpenAt ?? null, usdPerHbar: rate, spendableUsd,
  });
  const lines = rows.slice(0, 300).map((r) => ({
    ts: r.consensusTs, account: r.account, agent: AGENTS.find((a) => reg.accounts[a]?.id === r.account) ?? null,
    category: r.category, direction: r.direction, asset: r.asset, amount: r.amount.toString(),
    counterparty: r.counterparty, counterparty_class: r.counterparty ? (classMap.get(r.counterparty) ?? null) : null,
    tx: r.txId, link: hashscan.tx(r.txId),
  }));
  return json({ totals: t, balances, books_open_at: reg.booksOpenAt ?? null, counterparties: cps.map((c) => ({ account: c.account, class: c.class, label: c.label, funding_trail: c.fundingTrail })), lines, as_of: new Date().toISOString() }, { cache: 10 });
}
