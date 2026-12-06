// SDA-H3 Smart DCA: runs N real tranches (default 3) a few minutes apart through the same code the worker timer uses.
// Usage: pnpm tsx scripts/demo/cfo-dca.ts [--n 3] [--gap 150] [--drill 0]   (--drill L: label drill, level override; real swaps, tiny)
import "../lib/env.ts";
import { db } from "@bunker/db";
import { asAgent } from "@bunker/hedera";
import { runDcaTranche } from "@bunker/agents/cfo";
const a = process.argv.slice(2);
const arg = (k: string) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : undefined; };
const n = Number(arg("n") ?? 3), gap = Number(arg("gap") ?? 150), drill = arg("drill");
for (let i = 1; i <= n; i++) {
  const cfo = await asAgent("cfo", db());
  try {
    const r = await runDcaTranche(db(), cfo, { trigger: `manual:dca tranche ${i}/${n}`, minIntervalSec: Math.max(gap - 30, 0), ...(drill !== undefined ? { drill: true, levelOverride: Number(drill) } : {}) });
    console.log(`tranche ${i}/${n}:`, r.skipped ? `SKIPPED ${r.skipped}` : `${r.plan.mode} id ${r.decisionId} x${r.plan.volFactor.toFixed(2)} vol ${(r.plan.vol * 100).toFixed(2)}%`);
    for (const t of r.txs ?? []) console.log("  tx", t.label, t.url);
    if (r.hcs) console.log("  hcs", r.hcs.url);
    if (r.error) console.log("  error", r.error);
  } finally { cfo.client.close(); }
  if (i < n) await new Promise((res) => setTimeout(res, gap * 1000));
}
process.exit(0);
