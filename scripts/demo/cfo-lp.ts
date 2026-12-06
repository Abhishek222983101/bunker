// P7.7 fallback on SaucerSwap V2 (real testnet txs). Steps:
//   prep                       unwrap 2 WHBAR to HBAR (own funds), associate the LP NFT, no owner top-up
//   open [--half 60] [--hbar 0.4]   mint a tight position around the pool tick (decision cfo.lp_open on HCS)
//   guard [--drill L]          evaluate the trigger once; exits for real when it fires (decision cfo.lp_guard on HCS)
//   status                     print the pool tick, the range and the verdict (free)
import "../lib/env.ts";
import { db } from "@bunker/db";
import { asAgent } from "@bunker/hedera";
import { saucerlp, saucerswap } from "@bunker/hedera/defi";
import { adoptLpPosition, lpState, lpTrigger, openLpPosition, runLpGuard } from "@bunker/agents/cfo";
const a = process.argv.slice(2);
const cmd = a[0];
const arg = (k: string) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : undefined; };
const cfo = await asAgent("cfo", db());
try {
  if (cmd === "prep") {
    const ap = await saucerlp.approveWhbarContract(cfo.client, 200_000_000n); console.log("approve WHBAR", ap.url);
    const un = await saucerlp.unwrapWhbar(cfo.client, 200_000_000n); console.log("unwrap 2 WHBAR -> HBAR", un.url);
    const as = await saucerlp.associateLpNft(cfo.client, cfo.accountId).catch((e: Error) => ({ txId: `already or failed: ${e.message.slice(0, 80)}` })); console.log("associate LP NFT", as.txId);
  } else if (cmd === "open") {
    const r = await openLpPosition(db(), cfo, { trigger: "manual:lp-open", halfWidthTicks: Number(arg("half") ?? 60), hbar: BigInt(Math.round(Number(arg("hbar") ?? 0.4) * 1e8)) });
    console.log("opened #" + r.tokenSN, r.decisionId); for (const t of r.txs) console.log(" tx", t.label, t.url); console.log(" hcs", r.hcs.url);
  } else if (cmd === "move") { // DRILL price move: the CFO sells HBAR into the same pool with its own funds so the tick approaches the range edge (labelled in the proof)
    const hbar = BigInt(Math.round(Number(arg("hbar") ?? 0.45) * 1e8));
    const q = await saucerswap.quote("HBAR_TO_USDC", hbar);
    const before = await saucerlp.poolState();
    const evm = (await (await fetch(`https://testnet.mirrornode.hedera.com/api/v1/accounts/${cfo.accountId}`)).json() as { evm_address: `0x${string}` }).evm_address;
    const r = await saucerswap.swapHbarForUsdc(cfo.client, { recipientEvm: evm, amountInTinybars: hbar, minOut: saucerswap.minOut(q.amountOut, 100) });
    await new Promise((res) => setTimeout(res, 4000));
    const after = await saucerlp.poolState();
    console.log("drill price move swap", r.url, "tick", before.tick, "->", after.tick);
  } else if (cmd === "adopt") { // recovery: adopt <serial> <tx id like 0.0.x@secs.nanos>
    const r = await adoptLpPosition(db(), cfo, { tokenSN: a[1]!, mintTxUrl: `https://hashscan.io/testnet/transaction/${encodeURIComponent(a[2]!)}`, mintLabel: "mint V2 liquidity position (tight range, USDC/WHBAR 0.3%)", trigger: "manual:lp-open" });
    console.log("adopted #" + r.tokenSN, r.decisionId, r.hcs.url);
  } else if (cmd === "guard") {
    const d = arg("drill");
    const r = await runLpGuard(db(), cfo, { trigger: d !== undefined ? "manual:lp-guard drill (price moved by our own swap)" : "manual:lp-guard", ...(d !== undefined ? { drill: true, levelOverride: Number(d) } : {}) });
    console.log(r.skipped ? `no exit: ${r.skipped}` : `EXIT ${r.verdict?.trigger} ${r.decisionId}`); for (const t of r.txs ?? []) console.log(" tx", t.label, t.url); if (r.hcs) console.log(" hcs", r.hcs.url); if (r.error) console.log(" error", r.error);
  } else {
    const st = await lpState(db()); const ps = await saucerlp.poolState();
    console.log("pool tick", ps.tick, "HBAR $", saucerlp.usdcPerHbar(ps.tick).toFixed(4), "state", JSON.stringify(st));
    if (st) { const v = lpTrigger(ps.tick, st.tickLower, st.tickUpper, 2); console.log(v); }
  }
} finally { cfo.client.close(); }
process.exit(0);
