// P7.1 / P7.4 SaucerSwap V2: QuoterV2 quote (pool's own price) and the router exactInput. HBAR is traded as WHBAR.
import { concatHex, decodeFunctionResult, encodeFunctionData, numberToHex, parseAbi, type Hex } from "viem";
import type { Client } from "@hiero-ledger/sdk";
import { EVM, IDS, POOL_FEE } from "./constants.ts";
import { execute, publicClient, type ExecResult } from "./evm.ts";

const quoterAbi = parseAbi(["function quoteExactInput(bytes path, uint256 amountIn) returns (uint256 amountOut, uint160[] sqrtPriceX96AfterList, uint32[] initializedTicksCrossedList, uint256 gasEstimate)"]);
const routerAbi = parseAbi([
  "function exactInput((bytes path, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum) params) payable returns (uint256 amountOut)",
  "function refundETH() payable",
  "function unwrapWHBAR(uint256 minAmount, address recipient) payable",
  "function multicall(bytes[] data) payable returns (bytes[] results)",
]);
// Gas limits were tested at 300k/150k: the charged fee did not move (0.339 HBAR at a 1.2M limit, 0.341 at 300k; fee follows gas USED, ~196k)
// [OBSERVED 6 Dec], so the original generous limits are kept (no revert risk) and the cost lever is fewer, fee-efficient swaps (cfo/dca.ts).
export const SWAP_GAS = 1_200_000;
export const APPROVE_GAS = 800_000;
const erc20Abi = parseAbi(["function approve(address spender, uint256 amount) returns (bool)"]);

/** tokenIn(20) | fee(3) | tokenOut(20). */
export const encodePath = (tokenIn: Hex, fee: number, tokenOut: Hex): Hex => concatHex([tokenIn, numberToHex(fee, { size: 3 }), tokenOut]);
export const PATH_HBAR_TO_USDC = encodePath(EVM.whbar, POOL_FEE, EVM.usdc);
export const PATH_USDC_TO_HBAR = encodePath(EVM.usdc, POOL_FEE, EVM.whbar);

export type Quote = { amountIn: bigint; amountOut: bigint; gasEstimate: bigint; direction: "HBAR_TO_USDC" | "USDC_TO_HBAR"; at: string; source: string };

/** 1 ℏ is 1e8 tinybars; HBAR and WHBAR have the same 8 decimals. */
export async function quote(direction: Quote["direction"], amountIn: bigint): Promise<Quote> {
  const path = direction === "HBAR_TO_USDC" ? PATH_HBAR_TO_USDC : PATH_USDC_TO_HBAR;
  const data = encodeFunctionData({ abi: quoterAbi, functionName: "quoteExactInput", args: [path, amountIn] });
  const r = await publicClient().call({ to: EVM.quoterV2, data });
  if (!r.data) throw new Error("quoter returned no data");
  const [amountOut, , , gasEstimate] = decodeFunctionResult({ abi: quoterAbi, functionName: "quoteExactInput", data: r.data });
  return { amountIn, amountOut, gasEstimate, direction, at: new Date().toISOString(), source: `saucerswap-quoterv2:${IDS.quoterV2}` };
}

/** Minimum out at `slippageBps` below the pool's own quote (rule: ≤ 100 bps). */
export const minOut = (q: bigint, slippageBps: number) => (q * BigInt(10_000 - slippageBps)) / 10_000n;

/** Native HBAR in → USDC (5449) to the agent's own account. Router: multicall[exactInput, refundETH] with msg.value. */
export async function swapHbarForUsdc(client: Client, o: { recipientEvm: Hex; amountInTinybars: bigint; minOut: bigint; deadlineSec?: number }): Promise<ExecResult> {
  const deadline = BigInt(Math.floor(Date.now() / 1000) + (o.deadlineSec ?? 300));
  const swap = encodeFunctionData({ abi: routerAbi, functionName: "exactInput", args: [{ path: PATH_HBAR_TO_USDC, recipient: o.recipientEvm, deadline, amountIn: o.amountInTinybars, amountOutMinimum: o.minOut }] });
  const refund = encodeFunctionData({ abi: routerAbi, functionName: "refundETH" });
  const data = encodeFunctionData({ abi: routerAbi, functionName: "multicall", args: [[swap, refund]] });
  return execute(client, { contractId: IDS.swapRouter, data, gas: SWAP_GAS, payableTinybars: o.amountInTinybars });
}

/** ERC-20 (HTS facade) approve of the router. */
export const approveRouter = (client: Client, token: "usdc", amount: bigint) =>
  execute(client, { contractId: IDS.usdcDefi, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [EVM.swapRouter, amount] }), gas: APPROVE_GAS });

/** USDC (5449) → WHBAR → unwrapped to HBAR for the agent: multicall[exactInput(recipient=router), unwrapWHBAR]. Needs a prior approve. */
export async function swapUsdcForHbar(client: Client, o: { recipientEvm: Hex; amountIn: bigint; minOut: bigint; deadlineSec?: number }): Promise<ExecResult> {
  const deadline = BigInt(Math.floor(Date.now() / 1000) + (o.deadlineSec ?? 300));
  const swap = encodeFunctionData({ abi: routerAbi, functionName: "exactInput", args: [{ path: PATH_USDC_TO_HBAR, recipient: EVM.swapRouter, deadline, amountIn: o.amountIn, amountOutMinimum: o.minOut }] });
  const unwrap = encodeFunctionData({ abi: routerAbi, functionName: "unwrapWHBAR", args: [o.minOut, o.recipientEvm] });
  const data = encodeFunctionData({ abi: routerAbi, functionName: "multicall", args: [[swap, unwrap]] });
  return execute(client, { contractId: IDS.swapRouter, data, gas: SWAP_GAS });
}
