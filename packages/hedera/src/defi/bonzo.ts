// P7.1 / P7.4 / P7.7 Bonzo Lend (Aave v2 fork) called directly. Reads over hashio; writes via ContractExecuteTransaction.
import { encodeFunctionData, parseAbi, type Hex } from "viem";
import type { Client } from "@hiero-ledger/sdk";
import { EVM, IDS, longZero } from "./constants.ts";
import { execute, publicClient, type ExecResult } from "./evm.ts";

const poolAbi = parseAbi([
  "function getReservesList() view returns (address[])",
  "function getReserveData(address asset) view returns ((uint256 data) configuration, uint128 liquidityIndex, uint128 variableBorrowIndex, uint128 currentLiquidityRate, uint128 currentVariableBorrowRate, uint128 currentStableBorrowRate, uint40 lastUpdateTimestamp, address aTokenAddress, address stableDebtTokenAddress, address variableDebtTokenAddress, address interestRateStrategyAddress, uint8 id)",
  "function getUserAccountData(address user) view returns (uint256 totalCollateralETH, uint256 totalDebtETH, uint256 availableBorrowsETH, uint256 currentLiquidationThreshold, uint256 ltv, uint256 healthFactor)",
  "function deposit(address asset, uint256 amount, address onBehalfOf, uint16 referralCode)",
  "function withdraw(address asset, uint256 amount, address to) returns (uint256)",
  "function borrow(address asset, uint256 amount, uint256 interestRateMode, uint16 referralCode, address onBehalfOf)",
  "function repay(address asset, uint256 amount, uint256 rateMode, address onBehalfOf) returns (uint256)",
]);
const erc20Abi = parseAbi(["function approve(address spender, uint256 amount) returns (bool)", "function symbol() view returns (string)", "function balanceOf(address) view returns (uint256)"]);
const whbarAbi = parseAbi(["function deposit() payable"]);

export const HF_ONE = 10n ** 18n;
const pool = EVM.bonzoPool as Hex;
const rc = () => publicClient();

export type Reserve = { asset: Hex; symbol: string; ltvBps: number; liqThresholdBps: number; active: boolean; frozen: boolean; borrowing: boolean; liquidityRate: bigint; variableBorrowRate: bigint; aToken: Hex; variableDebtToken: Hex };

const bits = (v: bigint, o: number, n: number) => Number((v >> BigInt(o)) & ((1n << BigInt(n)) - 1n));

export async function reservesList(): Promise<Hex[]> { return [...(await rc().readContract({ address: pool, abi: poolAbi, functionName: "getReservesList" }))] as Hex[]; }

export async function reserveData(asset: Hex): Promise<Reserve> {
  const d = (await rc().readContract({ address: pool, abi: poolAbi, functionName: "getReserveData", args: [asset] })) as unknown as readonly unknown[] & { configuration?: { data: bigint } };
  const cfg = (d.configuration?.data ?? (d[0] as { data: bigint }).data) as bigint;
  const g = (name: string, i: number) => ((d as unknown as Record<string, unknown>)[name] ?? d[i]) as never;
  const symbol = await rc().readContract({ address: asset, abi: erc20Abi, functionName: "symbol" }).catch(() => "?");
  return {
    asset, symbol, ltvBps: bits(cfg, 0, 16), liqThresholdBps: bits(cfg, 16, 16), active: bits(cfg, 56, 1) === 1, frozen: bits(cfg, 57, 1) === 1, borrowing: bits(cfg, 58, 1) === 1,
    liquidityRate: g("currentLiquidityRate", 3), variableBorrowRate: g("currentVariableBorrowRate", 4), aToken: g("aTokenAddress", 7), variableDebtToken: g("variableDebtTokenAddress", 9),
  };
}

export type UserData = { collateralBase: bigint; debtBase: bigint; availableBorrowsBase: bigint; liqThresholdBps: bigint; ltvBps: bigint; healthFactor: bigint; healthFactorNum: number | null; at: string; source: string };

/** healthFactor is 1e18-scaled; max uint256 means "no debt" (reported as null). */
export async function userAccountData(user: Hex): Promise<UserData> {
  const r = await rc().readContract({ address: pool, abi: poolAbi, functionName: "getUserAccountData", args: [user] });
  const hf = r[5];
  return { collateralBase: r[0], debtBase: r[1], availableBorrowsBase: r[2], liqThresholdBps: r[3], ltvBps: r[4], healthFactor: hf, healthFactorNum: hf > 10n ** 30n ? null : Number(hf) / 1e18, at: new Date().toISOString(), source: `bonzo-lendingpool:${IDS.bonzoPool}` };
}

/** HTS ERC-20 balance of an EVM address (aToken / debt token / any token facade). */
export const erc20Balance = (token: Hex, who: Hex) => rc().readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [who] });

const callPool = (client: Client, data: Hex, gas = 1_500_000): Promise<ExecResult> => execute(client, { contractId: IDS.bonzoPool, data, gas });

/** ERC-20 approve of the pool on an HTS token facade (token's own 0.0.N). */
export const approvePool = (client: Client, tokenId: string, amount: bigint) =>
  execute(client, { contractId: tokenId, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [pool, amount] }), gas: 800_000 });

export const deposit = (client: Client, asset: Hex, amount: bigint, onBehalfOf: Hex) => callPool(client, encodeFunctionData({ abi: poolAbi, functionName: "deposit", args: [asset, amount, onBehalfOf, 0] }));
export const withdraw = (client: Client, asset: Hex, amount: bigint, to: Hex) => callPool(client, encodeFunctionData({ abi: poolAbi, functionName: "withdraw", args: [asset, amount, to] }));
export const borrow = (client: Client, asset: Hex, amount: bigint, onBehalfOf: Hex) => callPool(client, encodeFunctionData({ abi: poolAbi, functionName: "borrow", args: [asset, amount, 2n, 0, onBehalfOf] }), 2_000_000);
export const repay = (client: Client, asset: Hex, amount: bigint, onBehalfOf: Hex) => callPool(client, encodeFunctionData({ abi: poolAbi, functionName: "repay", args: [asset, amount, 2n, onBehalfOf] }));

/** Wrap native HBAR into WHBAR (SaucerSwap WHBAR contract 0.0.15057, deposit()). */
export const wrapHbar = (client: Client, tinybars: bigint) => execute(client, { contractId: IDS.whbarContract, data: encodeFunctionData({ abi: whbarAbi, functionName: "deposit" }), gas: 1_500_000, payableTinybars: tinybars });

export { longZero };
