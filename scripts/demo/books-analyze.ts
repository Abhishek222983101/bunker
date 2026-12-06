// Free, read-only: groups ledger lines by category and (for network fees) by mirror transaction name.
import "../lib/env.ts";
import { db, ledgerLines, kv } from "@bunker/db";
import { mirror } from "@bunker/hedera/mirror";
import { readRegistry } from "@bunker/hedera/registry";
const d = db();
const reg = await readRegistry(d);
const rows = await d.select().from(ledgerLines);
console.log("booksOpenAt", reg.booksOpenAt, "rows", rows.length);
const open = Number(reg.booksOpenAt ?? 0);
const by = new Map<string, { n: number; sum: bigint }>();
for (const r of rows) { const k = `${Number(r.consensusTs) > open ? "post" : "pre"} ${r.category} ${r.direction} ${r.asset}`; const e = by.get(k) ?? { n: 0, sum: 0n }; e.n++; e.sum += BigInt(r.amount); by.set(k, e); }
for (const [k, v] of [...by].sort()) console.log(k.padEnd(48), v.n, v.sum.toString());
const names = new Map<string, { n: number; sum: bigint; accts: Set<string> }>();
const fee = rows.filter((r) => r.category === "cost.network" && Number(r.consensusTs) > open);
const cache = new Map<string, string>();
for (const r of fee) {
  let nm = cache.get(r.txId);
  if (!nm) { const t = (await mirror().transaction(r.txId).catch(() => [])) as { name?: string }[]; nm = t[0]?.name ?? "?"; cache.set(r.txId, nm); }
  const e = names.get(nm) ?? { n: 0, sum: 0n, accts: new Set() }; e.n++; e.sum += BigInt(r.amount); e.accts.add(r.account); names.set(nm, e);
}
for (const [k, v] of [...names].sort((a, b) => Number(b[1].sum - a[1].sum))) console.log(k.padEnd(28), v.n, (Number(v.sum) / 1e8).toFixed(3), "HBAR", [...v.accts].join(","));
process.exit(0);
