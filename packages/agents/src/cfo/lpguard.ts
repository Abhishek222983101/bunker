// P7.7 fallback (Bonzo deposits are blocked upstream): the same "get out before it hurts" guard on a REAL Hedera DeFi primitive,
// a SaucerSwap V2 concentrated-liquidity position (USDC 0.0.5449 / WHBAR, 0.3%). It is NOT a Bonzo borrow and not a loan:
// the risk it watches is the price leaving the position's range (the position turns 100% into one asset and earns nothing).
//   trigger (pure, tested): tick outside the range, tick within a buffer of an edge (20% of the width, 40% at L2), or L3.
//   action: exit everything (decreaseLiquidity + collect + burn) to the CFO's own account. Recipient is never chosen by the model.
// Every open and every exit is a `decisions` row + a PQ-signed envelope on the HCS decisions topic.
import { eq } from "drizzle-orm";
import { kv, type Db } from "@bunker/db";
import { mirror, type AgentHandle } from "@bunker/hedera";
import { saucerlp } from "@bunker/hedera/defi";
import { RULE_VERSION } from "@bunker/core/policy";
import { takeSnapshot } from "./snapshot.ts";
import { loadDcaConfig } from "./dca.ts";
import { newId, recordDecision, type DecisionRecord } from "./record.ts";

export type LpState = { tokenSN: string; tickLower: number; tickUpper: number; openedAt: string; openTx: string; closedAt?: string; exitTx?: string };
export type LpVerdict = { exit: boolean; trigger: "out_of_range" | "near_edge" | "threat_L3" | null; inRange: boolean; bufferTicks: number; ticksToEdge: number; detail: string };

/** Pure trigger rule. `ticksToEdge` is the distance from the pool tick to the nearer range edge (negative = outside). */
export function lpTrigger(tick: number, lower: number, upper: number, level: number): LpVerdict {
  const width = upper - lower;
  const inRange = tick >= lower && tick < upper;
  const ticksToEdge = inRange ? Math.min(tick - lower, upper - tick) : -Math.min(Math.abs(tick - lower), Math.abs(tick - upper));
  const bufferTicks = Math.max(saucerlp.LP.tickSpacing, Math.round(width * (level >= 2 ? 0.4 : 0.2)));
  if (level >= 3) return { exit: true, trigger: "threat_L3", inRange, bufferTicks, ticksToEdge, detail: "L3: exits only" };
  if (!inRange) return { exit: true, trigger: "out_of_range", inRange, bufferTicks, ticksToEdge, detail: `pool tick ${tick} is outside [${lower}, ${upper}): the position is all one asset and earns nothing` };
  if (ticksToEdge < bufferTicks) return { exit: true, trigger: "near_edge", inRange, bufferTicks, ticksToEdge, detail: `pool tick ${tick} is ${ticksToEdge} ticks from an edge (buffer ${bufferTicks}, ${level >= 2 ? "40" : "20"}% of the width)` };
  return { exit: false, trigger: null, inRange, bufferTicks, ticksToEdge, detail: `in range, ${ticksToEdge} ticks from the nearer edge (buffer ${bufferTicks})` };
}

const KEY = "cfo.lp";
export async function lpState(db: Db): Promise<LpState | null> {
  const [r] = await db.select().from(kv).where(eq(kv.key, KEY));
  return (r?.value ?? null) as LpState | null;
}
const saveLp = (db: Db, v: LpState) => db.insert(kv).values({ key: KEY, value: v }).onConflictDoUpdate({ target: kv.key, set: { value: v } });

async function centPerHbar(): Promise<number> {
  const r = (await mirror().raw("/network/exchangerate")) as { current_rate: { cent_equivalent: number; hbar_equivalent: number } };
  return r.current_rate.cent_equivalent / r.current_rate.hbar_equivalent;
}

type Checks = DecisionRecord["policy"]["checks"];
function baseRecord(o: Partial<DecisionRecord> & Pick<DecisionRecord, "kind" | "trigger" | "inputs" | "choice" | "reasons" | "expected_effect" | "txs" | "policy">): DecisionRecord {
  return {
    id: newId(), at: new Date().toISOString(), agent: "cfo", options: [], rejected: [], confidence: 0.8, naive_rule: { choice: "hold the position", differs: false },
    prompt_sha256: null, model: null, llm_payment_tx: null, expected: { value_usd: 0 }, drill: false, ...o,
  };
}

/** Open one position around the current tick. Amounts are capped by kv cfo.caps (tighten-only); the recipient is the CFO itself. */
export async function openLpPosition(db: Db, cfo: AgentHandle, o: { trigger: string; halfWidthTicks: number; hbar: bigint; drill?: boolean }): Promise<{ decisionId: string; tokenSN: string; txs: { label: string; url: string }[]; hcs: { url: string; seq: number } }> {
  const cfg = await loadDcaConfig(db);
  const snap = await takeSnapshot(db);
  const ps = await saucerlp.poolState();
  const lower = saucerlp.floorTick(ps.tick) - o.halfWidthTicks, upper = saucerlp.floorTick(ps.tick) + saucerlp.LP.tickSpacing + o.halfWidthTicks;
  const hbar = o.hbar < cfg.caps.swapHbarMax ? o.hbar : cfg.caps.swapHbarMax;
  // USDC side sized from the pool's own price with 10% headroom (the position manager takes only what the range needs; the rest stays here).
  const px = saucerlp.usdcPerHbar(ps.tick);
  const usdc = BigInt(Math.ceil((Number(hbar) / 1e8) * px * 1.1 * 1e6));
  const checks: Checks = [
    { rule: "recipient_is_self", ok: true, detail: `position NFT and proceeds go to the CFO's own account ${snap.accountId}; the model names no address` },
    { rule: "cap_hbar", ok: hbar <= cfg.caps.swapHbarMax, detail: `${Number(hbar) / 1e8} HBAR <= cap ${Number(cfg.caps.swapHbarMax) / 1e8} (kv cfo.caps, tighten-only)` },
    { rule: "cap_usdc", ok: usdc <= cfg.caps.swapUsdcMax, detail: `${Number(usdc) / 1e6} USDC <= cap ${Number(cfg.caps.swapUsdcMax) / 1e6}` },
    { rule: "range_known", ok: lower < upper, detail: `ticks [${lower}, ${upper}) around pool tick ${ps.tick} (spacing 60)` },
  ];
  if (checks.some((c) => !c.ok)) throw new Error(`lp open refused: ${checks.find((c) => !c.ok)!.rule}`);
  const txs: { label: string; url: string }[] = [];
  // An HTS-facade approve costs ~1.26 HBAR [OBSERVED], so an existing allowance that already covers the amount is reused.
  const al = (await mirror().raw(`/accounts/${snap.accountId}/allowances/tokens?spender.id=${saucerlp.LP.positionManager}&token.id=0.0.5449`)) as { allowances?: { amount: number }[] } | null;
  if (BigInt(al?.allowances?.[0]?.amount ?? 0) < usdc) { const a = await saucerlp.approvePositionManager(cfo.client, usdc); txs.push({ label: "approve SaucerSwap V2 position manager for USDC", url: a.url }); }
  const fee = await saucerlp.mintFeeTinybars(await centPerHbar());
  const m = await saucerlp.mint(cfo.client, { recipientEvm: snap.evm, tickLower: lower, tickUpper: upper, usdcMicro: usdc, hbarTinybars: hbar, feeTinybars: fee });
  txs.push({ label: `mint V2 liquidity position ticks [${lower}, ${upper}) with up to ${Number(hbar) / 1e8} HBAR + ${Number(usdc) / 1e6} USDC (mint fee ${Number(fee) / 1e8} HBAR)`, url: m.url });
  // The minted serial: the newest LP NFT in the CFO's account (the mirror lags a few seconds, so retry).
  let sn: number | undefined;
  for (let i = 0; i < 8 && !sn; i++) {
    if (i) await new Promise((r) => setTimeout(r, 3000));
    const nfts = (await mirror().raw(`/accounts/${snap.accountId}/nfts?token.id=${saucerlp.LP.nftToken}&order=desc&limit=1`)) as { nfts: { serial_number: number }[] } | null;
    sn = nfts?.nfts?.[0]?.serial_number;
  }
  if (!sn) throw new Error("mint went through but no LP NFT serial found in the CFO account yet; run adoptLpPosition");
  return recordOpen(db, cfo, { snap, ps, px, tokenSN: String(sn), lower, upper, hbar, txs, mintUrl: m.url, trigger: o.trigger, drill: o.drill, checks });
}

type OpenCtx = { snap: Awaited<ReturnType<typeof takeSnapshot>>; ps: saucerlp.PoolState; px: number; tokenSN: string; lower: number; upper: number; hbar: bigint; txs: { label: string; url: string }[]; mintUrl: string; trigger: string; drill?: boolean; checks: Checks };
async function recordOpen(db: Db, cfo: AgentHandle, c: OpenCtx) {
  const st: LpState = { tokenSN: c.tokenSN, tickLower: c.lower, tickUpper: c.upper, openedAt: new Date().toISOString(), openTx: c.mintUrl };
  await saveLp(db, st);
  const rec = baseRecord({
    kind: "cfo.lp_open", trigger: c.trigger, drill: !!c.drill,
    inputs: [...c.snap.inputs, { name: "v2_pool_tick", value: c.ps.tick, source: `SaucerSwap V2 pool ${c.ps.pool} slot0`, at: c.ps.at }, { name: "v2_hbar_price_usdc", value: Number(c.px.toFixed(4)), source: "1.0001^tick", at: c.ps.at }],
    options: [{ action: "OPEN_LP", expected_value: 0, why: "earn the 0.3% fee on a tight range while watching the exit trigger" }, { action: "HOLD", expected_value: 0, why: "baseline" }],
    choice: { action: "OPEN_LP", amount: c.hbar.toString(), asset: "HBAR" },
    reasons: [`P7.7 fallback: Bonzo is blocked upstream, so the liquidation-style guard runs on a V2 position (NFT serial ${c.tokenSN}); range [${c.lower}, ${c.upper}) around tick ${c.ps.tick}`, "exit trigger: out of range, within 20% of an edge (40% at L2), or L3"],
    expected_effect: "a live position the range guard can exit; fee income on this pool is negligible, the point is the guard", txs: c.txs, policy: { rule_version: RULE_VERSION, checks: c.checks },
  });
  const hcs = await recordDecision(db, cfo, rec, {});
  return { decisionId: rec.id, tokenSN: st.tokenSN, txs: c.txs, hcs };
}

/** Recovery: the mint tx went through but the serial lookup lagged. Reads the position on chain and records it. */
export async function adoptLpPosition(db: Db, cfo: AgentHandle, o: { tokenSN: string; mintTxUrl: string; mintLabel: string; trigger: string }) {
  const snap = await takeSnapshot(db);
  const ps = await saucerlp.poolState();
  const pos = await saucerlp.position(BigInt(o.tokenSN));
  const checks: Checks = [{ rule: "recipient_is_self", ok: true, detail: `position NFT ${o.tokenSN} is in the CFO's own account ${snap.accountId}` }, { rule: "range_known", ok: true, detail: `ticks [${pos.tickLower}, ${pos.tickUpper}) read from the position manager` }];
  return recordOpen(db, cfo, { snap, ps, px: saucerlp.usdcPerHbar(ps.tick), tokenSN: o.tokenSN, lower: pos.tickLower, upper: pos.tickUpper, hbar: 0n, txs: [{ label: o.mintLabel, url: o.mintTxUrl }], mintUrl: o.mintTxUrl, trigger: o.trigger, checks });
}

export type LpGuardResult = { skipped: string | null; verdict?: LpVerdict; decisionId?: string; txs?: { label: string; url: string }[]; hcs?: { url: string; seq: number }; error?: string };

/** Evaluate the open position; exit for real when the trigger fires. `o.levelOverride`/`o.drill` label a drill run (price moved by our own swap). */
export async function runLpGuard(db: Db, cfo: AgentHandle, o: { trigger: string; drill?: boolean; levelOverride?: number }): Promise<LpGuardResult> {
  const st = await lpState(db);
  if (!st || st.closedAt) return { skipped: "no open LP position" };
  const snap = await takeSnapshot(db, { drillLevel: !!o.drill });
  const level = typeof o.levelOverride === "number" ? o.levelOverride : snap.level?.level ?? 3;
  const ps = await saucerlp.poolState();
  const pos = await saucerlp.position(BigInt(st.tokenSN));
  const v = lpTrigger(ps.tick, st.tickLower, st.tickUpper, level);
  if (!v.exit) return { skipped: v.detail, verdict: v };
  const txs: { label: string; url: string }[] = [];
  let error: string | undefined;
  const checks: Checks = [{ rule: "recipient_is_self", ok: true, detail: `proceeds collected to the CFO's own account ${snap.accountId}` }, { rule: "exit_only", ok: true, detail: "an exit never adds risk; allowed at every threat level" }];
  try {
    const na = await saucerlp.approveNft(cfo.client, snap.accountId, BigInt(st.tokenSN));
    txs.push({ label: `NFT allowance #${st.tokenSN} for the position manager (needed to burn the NFT)`, url: na.url });
    const r = await saucerlp.exitPosition(cfo.client, { tokenSN: BigInt(st.tokenSN), liquidity: pos.liquidity, recipientEvm: snap.evm, amount0Min: 0n, amount1Min: 0n });
    txs.push({ label: `exit V2 position #${st.tokenSN}: decreaseLiquidity(all) + collect + burn`, url: r.url });
    await saveLp(db, { ...st, closedAt: new Date().toISOString(), exitTx: r.url });
  } catch (e) {
    error = (e as Error).message.slice(0, 300);
    const url = /\((https:\/\/hashscan[^)]*)\)/.exec(error)?.[1];
    if (url) txs.push({ label: "failed transaction (reverted, gas spent)", url });
  }
  const priceNow = saucerlp.usdcPerHbar(ps.tick);
  const rec = baseRecord({
    kind: "cfo.lp_guard", trigger: o.trigger, drill: !!o.drill,
    inputs: [...snap.inputs,
      { name: "v2_pool_tick", value: ps.tick, source: `SaucerSwap V2 pool ${ps.pool} slot0`, at: ps.at },
      { name: "v2_hbar_price_usdc", value: Number(priceNow.toFixed(4)), source: "1.0001^tick", at: ps.at },
      { name: "lp_range", value: `[${st.tickLower}, ${st.tickUpper})`, source: "kv cfo.lp (opened by the CFO)", at: st.openedAt },
      { name: "lp_ticks_to_edge", value: v.ticksToEdge, source: "pool tick vs range", at: ps.at }],
    options: [{ action: "EXIT_LP", expected_value: 0, why: v.detail }, { action: "HOLD_LP", expected_value: 0, why: "keep earning fees; rejected because the trigger fired" }],
    rejected: [{ action: "HOLD_LP", reason: `trigger ${v.trigger}: ${v.detail}` }],
    choice: { action: error ? "HOLD" : "EXIT_LP" },
    reasons: [`range guard trigger: ${v.trigger}`, v.detail, `position #${st.tokenSN}, liquidity ${pos.liquidity}`],
    expected_effect: "all liquidity withdrawn and collected to the CFO account (USDC + WHBAR), NFT burned; no more exposure to the pool",
    txs, error, policy: { rule_version: RULE_VERSION, checks },
  });
  const hcs = await recordDecision(db, cfo, rec, {});
  return { skipped: null, verdict: v, decisionId: rec.id, txs, hcs, error };
}


