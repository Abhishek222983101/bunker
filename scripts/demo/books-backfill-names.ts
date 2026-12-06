// One-off, free: fills kv `books.txnames` (tx id -> transaction name) for existing network-fee ledger lines (sync keeps it current afterwards).
import "../lib/env.ts";
import { eq } from "drizzle-orm";
import { db, kv, ledgerLines } from "@bunker/db";
import { mirror } from "@bunker/hedera/mirror";
import { NAMES_KEY } from "@bunker/hedera/books";
const d = db();
const [row] = await d.select().from(kv).where(eq(kv.key, NAMES_KEY));
const names = { ...((row?.value ?? {}) as Record<string, string>) };
const fee = await d.select({ tx: ledgerLines.txId }).from(ledgerLines).where(eq(ledgerLines.category, "cost.network"));
let n = 0;
for (const { tx } of fee) {
  if (names[tx]) continue;
  const t = (await mirror().transaction(tx).catch(() => [])) as { name?: string }[];
  if (t[0]?.name) { names[tx] = t[0].name; n++; }
}
await d.insert(kv).values({ key: NAMES_KEY, value: names }).onConflictDoUpdate({ target: kv.key, set: { value: names } });
console.log("names", Object.keys(names).length, "added", n);
process.exit(0);
