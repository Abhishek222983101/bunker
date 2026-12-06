// P7.1 snapshot: every value carries {value, source, at, url?}. Level comes from HCS; balances and Bonzo/pool numbers from chain.
import { desc, eq, gte, sql } from "drizzle-orm";
import { paymentsOut, threatLevels, type Db } from "@bunker/db";
import { USDC, USDC_DEFI, hashscan, mirror, readRegistry } from "@bunker/hedera";
import { bonzo, chainlink, saucerswap, EVM, longZero } from "@bunker/hedera/defi";
type ChainlinkPrice = chainlink.ChainlinkPrice;
import { readThreatFromHcs, type HcsLevel } from "./hcs-level.ts";

export type Input = { name: string; value: string | number | boolean | null; source: string; at: string; url?: string };
export type Snapshot = {
  at: string;
  accountId: string;
  evm: `0x${string}`;
  level: HcsLevel | null;
  balances: { hbar: bigint; usdcDefi: bigint; usdcRevenue: bigint };
  chainlink: ChainlinkPrice | null;
  chainlinkNote?: string;
  pool: { quote1Hbar: bigint; usdPerHbar: number; at: string; gasEstimate: bigint } | null;
  bonzo: { reserves: number; usdcSupplyApyPct: number | null; usdcBorrowApyPct: number | null; hf: number | null; collateralBase: bigint; debtBase: bigint; liqThresholdBps: bigint; usdcDeposited: bigint; usdcDebt: bigint; depositSim: { ok: boolean; reason?: string } };
  burn24hMicro: bigint;
  odds: { probability: number | null; question?: string } | null;
  inputs: Input[];
};

const ray = (r: bigint) => (Number(r) / 1e27) * 100;

/** eth_call simulation of a Bonzo deposit of 1 micro-USDC from the CFO (a revert vetoes Bonzo actions; see core/policy). */
export async function simulateBonzoDeposit(evm: `0x${string}`): Promise<{ ok: boolean; reason?: string }> {
  const { encodeFunctionData, parseAbi } = await import("viem");
  const { publicClient } = await import("@bunker/hedera/defi");
  try {
    await publicClient().call({ account: evm, to: EVM.bonzoPool, data: encodeFunctionData({ abi: parseAbi(["function deposit(address,uint256,address,uint16)"]), functionName: "deposit", args: [EVM.usdc, 1n, evm, 0] }) });
    return { ok: true };
  } catch (e) { return { ok: false, reason: String((e as { details?: string }).details ?? (e as Error).message).replace(/\[Request ID:[^\]]*\]\s*/, "").slice(0, 120) }; }
}

export async function takeSnapshot(db: Db, opts: { drillLevel?: boolean } = {}): Promise<Snapshot> {
  const now = new Date().toISOString();
  const reg = await readRegistry(db);
  const accountId = reg.accounts.cfo?.id ?? process.env.CFO_ACCOUNT_ID!;
  const topic = reg.topics.threat?.id ?? process.env.TOPIC_THREAT!;
  const acct = (await mirror().raw(`/accounts/${accountId}`)) as { evm_address: string; balance: { balance: number; tokens: { token_id: string; balance: number }[] } } | null;
  const evm = (acct?.evm_address ?? "0x") as `0x${string}`;
  const tok = (id: string) => BigInt(acct?.balance.tokens.find((t) => t.token_id === id)?.balance ?? 0);
  const balances = { hbar: BigInt(acct?.balance.balance ?? 0), usdcDefi: tok(USDC_DEFI.id), usdcRevenue: tok(USDC.id) };

  const [level, cl, q, ud, reserves, sim, burn, lvlRow] = await Promise.all([
    readThreatFromHcs(topic, { drill: opts.drillLevel ? "only" : "exclude" }).catch(() => null),
    chainlink.hbarUsd().then((p) => ({ p, note: undefined as string | undefined })).catch((e: Error) => ({ p: null, note: e.message.slice(0, 80) })),
    saucerswap.quote("HBAR_TO_USDC", 100_000_000n).catch(() => null),
    bonzo.userAccountData(evm).catch(() => null),
    bonzo.reservesList().catch(() => [] as `0x${string}`[]),
    simulateBonzoDeposit(evm),
    db.select({ n: sql<string>`coalesce(sum(${paymentsOut.amount}),0)` }).from(paymentsOut).where(gte(paymentsOut.createdAt, new Date(Date.now() - 864e5))),
    db.select().from(threatLevels).where(eq(threatLevels.drill, false)).orderBy(desc(threatLevels.createdAt)).limit(1),
  ]);
  const usdcReserve = await bonzo.reserveData(EVM.usdc).catch(() => null);
  const aUsdc = usdcReserve ? await bonzo.erc20Balance(usdcReserve.aToken, evm).catch(() => 0n) : 0n;
  const dUsdc = usdcReserve ? await bonzo.erc20Balance(usdcReserve.variableDebtToken, evm).catch(() => 0n) : 0n;
  const market = (lvlRow[0]?.envelope as { payload?: { market?: { probability?: number; slug?: string } } } | null)?.payload?.market;
  const chain = cl.p && !cl.p.stale ? cl.p : null;
  const snap: Snapshot = {
    at: now, accountId, evm, level, balances,
    chainlink: chain, chainlinkNote: cl.p?.stale ? `stale (${cl.p.ageSec}s old), dropped` : cl.note,
    pool: q ? { quote1Hbar: q.amountOut, usdPerHbar: Number(q.amountOut) / 1e6, at: q.at, gasEstimate: q.gasEstimate } : null,
    bonzo: {
      reserves: reserves.length, usdcSupplyApyPct: usdcReserve ? ray(usdcReserve.liquidityRate) : null, usdcBorrowApyPct: usdcReserve ? ray(usdcReserve.variableBorrowRate) : null,
      hf: ud?.healthFactorNum ?? null, collateralBase: ud?.collateralBase ?? 0n, debtBase: ud?.debtBase ?? 0n, liqThresholdBps: ud?.liqThresholdBps ?? 0n, usdcDeposited: aUsdc, usdcDebt: dUsdc, depositSim: sim,
    },
    burn24hMicro: BigInt(burn[0]?.n ?? 0), odds: market ? { probability: market.probability ?? null, question: market.slug } : null, inputs: [],
  };
  const hasLvl = snap.level;
  snap.inputs = [
    { name: "threat_level", value: hasLvl ? hasLvl.level : null, source: `HCS threat topic ${topic} seq ${hasLvl?.seq ?? "n/a"}${hasLvl?.drill ? " (drill)" : ""}`, at: hasLvl?.at ?? now, url: hasLvl?.url },
    { name: "hbar_balance", value: Number(balances.hbar) / 1e8, source: "mirror", at: now, url: hashscan.account(accountId) },
    { name: "usdc_5449_balance", value: Number(balances.usdcDefi) / 1e6, source: "mirror (DeFi USDC 0.0.5449)", at: now, url: hashscan.account(accountId) },
    { name: "usdc_429274_balance", value: Number(balances.usdcRevenue) / 1e6, source: "mirror (x402 revenue USDC)", at: now },
    { name: "chainlink_hbar_usd", value: chain?.value ?? null, source: chain ? chain.source : `chainlink dropped: ${snap.chainlinkNote ?? "n/a"}`, at: chain?.updatedAt ?? now },
    { name: "saucerswap_usdc_per_hbar", value: snap.pool?.usdPerHbar ?? null, source: `saucerswap QuoterV2 0.0.1390002 (pool's own price; ${chain && snap.pool ? (snap.pool.usdPerHbar / chain.value).toFixed(1) + "x Chainlink, context only" : "no Chainlink"})`, at: snap.pool?.at ?? now },
    { name: "bonzo_reserves", value: reserves.length, source: "bonzo LendingPool getReservesList()", at: now, url: hashscan.account("0.0.4999355").replace("/account/", "/contract/") },
    { name: "bonzo_health_factor", value: snap.bonzo.hf, source: "bonzo getUserAccountData(cfo)", at: ud?.at ?? now },
    { name: "bonzo_usdc_supply_apy_pct", value: snap.bonzo.usdcSupplyApyPct, source: "bonzo getReserveData(5449)", at: now },
    { name: "bonzo_deposit_simulation", value: sim.ok ? "ok" : `reverts: ${sim.reason}`, source: "hashio eth_call from the cfo account", at: now },
    { name: "burn_24h_usdc", value: Number(snap.burn24hMicro) / 1e6, source: "payments_out (db, inference)", at: now },
    { name: "market_odds", value: snap.odds?.probability ?? null, source: "polymarket via latest watch envelope (db)", at: lvlRow[0]?.createdAt.toISOString() ?? now },
  ];
  return snap;
}

export { longZero };
