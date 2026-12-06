// MPA-X3: publish the current books summary as a PQ-signed envelope (kind "ledger") on the HCS `books` topic, posted by desk.
// Same summary the /api/data/books route computes (outside revenue, ours, costs by category, profit, jobs, margin, as_of)
// plus a sha256 over the full line list. Usage: pnpm tsx scripts/demo/books-anchor.ts [--no-sync]   (costs about $0.001)
import "../lib/env.ts";
import { createHash } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { db as makeDb, counterparties, kv, ledgerLines } from "@bunker/db";
import { buildEnvelope, countersignSlh } from "@bunker/core";
import { AGENTS, OWNER_SOURCES, USDC, currentPqKeys, hashscan, publishEnvelope, readRegistry, syncBooks, totals, usdPerHbar, tokenBalance, mirror, asAgent } from "@bunker/hedera";

const db = makeDb();
if (!process.argv.includes("--no-sync")) await syncBooks(db);
const [rows, cps, reg, rate] = await Promise.all([db.select().from(ledgerLines).orderBy(asc(ledgerLines.consensusTs)), db.select().from(counterparties), readRegistry(db), usdPerHbar()]);
const classMap = new Map(cps.map((c) => [c.account, c.class]));
const bal = await Promise.all(AGENTS.map(async (a) => { const id = reg.accounts[a]?.id; const acc = id ? await mirror().account(id).catch(() => null) : null; return (Number(tokenBalance(acc as never, USDC.id) ?? 0n) / 1e6) + (acc ? acc.balance.balance / 1e8 : 0) * rate; }));
const t = totals(rows.map((r) => ({ ...r, amount: BigInt(r.amount) })), {
  classOf: (cp) => (cp ? ((classMap.get(cp) as "outside" | "ours" | undefined) ?? "unknown") : "unknown"),
  ownerSources: new Set(Object.values(OWNER_SOURCES)), booksOpenAt: reg.booksOpenAt ?? null, usdPerHbar: rate, spendableUsd: bal.reduce((n, x) => n + x, 0),
});
const canon = rows.map((r) => [r.consensusTs, r.txId, r.account, r.category, r.direction, r.asset, r.amount.toString(), r.counterparty ?? ""].join("|")).join("\n");
const linesSha256 = createHash("sha256").update(canon).digest("hex");
const as_of = new Date().toISOString();
const summary = {
  kind: "books.anchor", as_of, outside_revenue_usd: t.outside_revenue, ours_revenue_usd: t.ours_revenue, costs_usd: t.costs, profit_usd: t.profit,
  jobs: t.jobs, margin_per_job_usd: t.margin_per_job, line_count: rows.length, lines_sha256: linesSha256, usd_per_hbar: rate,
  note: "outside revenue excludes our own purchases (OURS list); costs are valued at the mirror exchange rate",
};
const topic = reg.topics.books?.id;
if (!topic) throw new Error("no books topic in the registry");
const desk = await asAgent("desk", db);
try {
  const keys = await currentPqKeys(db, "desk");
  const env = countersignSlh(buildEnvelope("ledger", summary, keys, { signer: "desk", slh: "defer", drill: false }), keys);
  const url = `${process.env.APP_URL ?? "https://bunker-delta-two.vercel.app"}/api/data/books`;
  const pub = await publishEnvelope(desk.client, topic, env, { url, x: { k: "books.anchor", out: t.outside_revenue, ours: t.ours_revenue, p: t.profit, jobs: t.jobs.paid, n: rows.length, sha: linesSha256.slice(0, 32) } });
  const link = hashscan.message(pub.topicId, pub.seq);
  await db.insert(kv).values({ key: `books.anchor.${pub.seq}`, value: { payload: summary, envelope: env, hcs: pub } }).onConflictDoUpdate({ target: kv.key, set: { value: { payload: summary, envelope: env, hcs: pub } } });
  await db.insert(kv).values({ key: "books.anchor.latest", value: { seq: pub.seq, link, at: as_of } }).onConflictDoUpdate({ target: kv.key, set: { value: { seq: pub.seq, link, at: as_of } } });
  console.log(JSON.stringify({ summary, link }, null, 2));
} finally { desk.client.close(); }
process.exit(0);
