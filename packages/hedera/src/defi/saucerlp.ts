// SaucerSwap V2 concentrated liquidity (testnet): one USDC(5449)/WHBAR 0.3% position, the pool's own tick as the price signal.
// Used by the CFO range guard (agents/cfo/lpguard.ts): mint a tight position, watch the tick, exit on a trigger.
// Reads over hashio (viem); writes are ContractExecuteTransactions signed by the agent key. Recipient is always the agent itself.
import { encodeFunctionData, parseAbi, type Hex } from "viem";
import { AccountAllowanceApproveTransaction, AccountId, ContractId, NftId, TokenAssociateTransaction, TokenId, type Client } from "@hiero-ledger/sdk";
import { EVM, IDS, POOL_FEE, longZero } from "./constants.ts";
import { execute, publicClient, type ExecResult } from "./evm.ts";

export const LP = { positionManager: "0.0.1308184", factory: "0.0.1197038", nftToken: "0.0.1310436", tickSpacing: 60 } as const;
const pm = longZero(LP.positionManager);
const MAX_U128 = (1n << 128n) - 1n;

const pmAbi = parseAbi([
  "function mint((address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline) params) payable returns (uint256 tokenSN, uint128 liquidity, uint256 amount0, uint256 amount1)",
  "function decreaseLiquidity((uint256 tokenSN, uint128 liquidity, uint256 amount0Min, uint256 amount1Min, uint256 deadline) params) payable returns (uint256 amount0, uint256 amount1)",
  "function collect((uint256 tokenSN, address recipient, uint128 amount0Max, uint128 amount1Max) params) payable returns (uint256 amount0, uint256 amount1)",
  "function burn(uint256 tokenSN) payable",
  "function refundETH() payable",
  "function multicall(bytes[] data) payable returns (bytes[] results)",
  "function positions(uint256 tokenSN) view returns (address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)",
]);
const factoryAbi = parseAbi(["function getPool(address,address,uint24) view returns (address)", "function mintFee() view returns (uint256)"]);
const poolAbi = parseAbi(["function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 a, uint16 b, uint16 c, uint8 feeProtocol, bool unlocked)", "function liquidity() view returns (uint128)"]);
const erc20Abi = parseAbi(["function approve(address spender, uint256 amount) returns (bool)"]);
const whbarAbi = parseAbi(["function withdraw(uint256 wad)"]);

export type PoolState = { pool: Hex; tick: number; sqrtPriceX96: bigint; liquidity: bigint; at: string };
export async function poolState(): Promise<PoolState> {
  const c = publicClient();
  const pool = (await c.readContract({ address: longZero(LP.factory), abi: factoryAbi, functionName: "getPool", args: [EVM.usdc, EVM.whbar, POOL_FEE] })) as Hex;
  const [s, liquidity] = await Promise.all([c.readContract({ address: pool, abi: poolAbi, functionName: "slot0" }), c.readContract({ address: pool, abi: poolAbi, functionName: "liquidity" })]);
  return { pool, tick: Number(s[1]), sqrtPriceX96: s[0], liquidity, at: new Date().toISOString() };
}

/** Pool tick -> HBAR price in USDC (token1 per token0 raw = 1.0001^tick; HBAR 8 dp, USDC 6 dp). */
export const usdcPerHbar = (tick: number) => 100 / 1.0001 ** tick;
export const floorTick = (t: number) => Math.floor(t / LP.tickSpacing) * LP.tickSpacing;

export type Position = { tokenSN: bigint; token0: Hex; token1: Hex; fee: number; tickLower: number; tickUpper: number; liquidity: bigint; owed0: bigint; owed1: bigint };
export async function position(tokenSN: bigint): Promise<Position> {
  const p = await publicClient().readContract({ address: pm, abi: pmAbi, functionName: "positions", args: [tokenSN] });
  // SaucerSwap V2 returns 10 words (no nonce/operator) [OBSERVED 6 Dec].
  return { tokenSN, token0: p[0], token1: p[1], fee: Number(p[2]), tickLower: Number(p[3]), tickUpper: Number(p[4]), liquidity: p[5], owed0: p[8], owed1: p[9] };
}

/** mintFee() is in tinycent; HBAR = fee / (cent per HBAR). Rate from the mirror node's exchange-rate API. */
export async function mintFeeTinybars(centPerHbar: number): Promise<bigint> {
  const tinycent = (await publicClient().readContract({ address: longZero(LP.factory), abi: factoryAbi, functionName: "mintFee" })) as bigint;
  return BigInt(Math.ceil((Number(tinycent) / 1e8 / centPerHbar) * 1e8));
}

export const associateLpNft = async (client: Client, accountId: string) => {
  const r = await new TokenAssociateTransaction().setAccountId(AccountId.fromString(accountId)).setTokenIds([TokenId.fromString(LP.nftToken)]).execute(client);
  await r.getReceipt(client);
  return { txId: r.transactionId.toString() };
};
/** burn() needs the NFT allowance for the position manager so it can take the NFT back and burn it (SaucerSwap docs, "Burning the NFT"). */
export const approveNft = async (client: Client, ownerId: string, tokenSN: bigint) => {
  const r = await new AccountAllowanceApproveTransaction().approveTokenNftAllowance(new NftId(TokenId.fromString(LP.nftToken), Number(tokenSN)), AccountId.fromString(ownerId), ContractId.fromString(LP.positionManager)).execute(client);
  await r.getReceipt(client);
  return { txId: r.transactionId.toString(), url: `https://hashscan.io/testnet/transaction/${encodeURIComponent(r.transactionId.toString())}` };
};
export const approvePositionManager = (client: Client, usdcMicro: bigint) =>
  execute(client, { contractId: IDS.usdcDefi, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [pm, usdcMicro] }), gas: 800_000 });
export const approveWhbarContract = (client: Client, tinybars: bigint) =>
  execute(client, { contractId: IDS.whbarToken, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [EVM.whbarContract, tinybars] }), gas: 800_000 });
export const unwrapWhbar = (client: Client, tinybars: bigint) =>
  execute(client, { contractId: IDS.whbarContract, data: encodeFunctionData({ abi: whbarAbi, functionName: "withdraw", args: [tinybars] }), gas: 800_000 });

/** Mint one position to the agent itself. `hbarTinybars` is the WHBAR side (sent as HBAR); `feeTinybars` is the position-manager mint fee. */
export async function mint(client: Client, o: { recipientEvm: Hex; tickLower: number; tickUpper: number; usdcMicro: bigint; hbarTinybars: bigint; feeTinybars: bigint; deadlineSec?: number }): Promise<ExecResult> {
  const m = encodeFunctionData({ abi: pmAbi, functionName: "mint", args: [{ token0: EVM.usdc, token1: EVM.whbar, fee: POOL_FEE, tickLower: o.tickLower, tickUpper: o.tickUpper, amount0Desired: o.usdcMicro, amount1Desired: o.hbarTinybars, amount0Min: 0n, amount1Min: 0n, recipient: o.recipientEvm, deadline: BigInt(Math.floor(Date.now() / 1000) + (o.deadlineSec ?? 300)) }] });
  const data = encodeFunctionData({ abi: pmAbi, functionName: "multicall", args: [[m, encodeFunctionData({ abi: pmAbi, functionName: "refundETH" })]] });
  return execute(client, { contractId: LP.positionManager, data, gas: 900_000, payableTinybars: o.hbarTinybars + o.feeTinybars });
}

/** Full exit: decreaseLiquidity(all) + collect(all, to the agent) + burn the NFT. Output stays WHBAR/USDC in the agent's account. */
export async function exitPosition(client: Client, o: { tokenSN: bigint; liquidity: bigint; recipientEvm: Hex; amount0Min: bigint; amount1Min: bigint; deadlineSec?: number }): Promise<ExecResult> {
  const dec = encodeFunctionData({ abi: pmAbi, functionName: "decreaseLiquidity", args: [{ tokenSN: o.tokenSN, liquidity: o.liquidity, amount0Min: o.amount0Min, amount1Min: o.amount1Min, deadline: BigInt(Math.floor(Date.now() / 1000) + (o.deadlineSec ?? 300)) }] });
  const col = encodeFunctionData({ abi: pmAbi, functionName: "collect", args: [{ tokenSN: o.tokenSN, recipient: o.recipientEvm, amount0Max: MAX_U128, amount1Max: MAX_U128 }] });
  const burn = encodeFunctionData({ abi: pmAbi, functionName: "burn", args: [o.tokenSN] });
  const data = encodeFunctionData({ abi: pmAbi, functionName: "multicall", args: [[dec, col, burn]] });
  return execute(client, { contractId: LP.positionManager, data, gas: 900_000 });
}
