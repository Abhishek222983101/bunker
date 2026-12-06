// P7.1 chainlink: HBAR/USD latestRoundData with a staleness check. Context only, never a veto (the testnet pool is ~3.5x off).
import { parseAbi } from "viem";
import { EVM, MAX_PRICE_AGE_SEC } from "./constants.ts";
import { publicClient } from "./evm.ts";

const abi = parseAbi([
  "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
  "function decimals() view returns (uint8)",
]);

export type ChainlinkPrice = { value: number; raw: bigint; decimals: number; updatedAt: string; ageSec: number; stale: boolean; source: string };

export async function hbarUsd(nowMs = Date.now()): Promise<ChainlinkPrice> {
  const c = publicClient();
  const [round, decimals] = await Promise.all([
    c.readContract({ address: EVM.chainlinkHbarUsd, abi, functionName: "latestRoundData" }),
    c.readContract({ address: EVM.chainlinkHbarUsd, abi, functionName: "decimals" }),
  ]);
  const updated = Number(round[3]);
  const ageSec = Math.max(0, Math.floor(nowMs / 1000) - updated);
  return { value: Number(round[1]) / 10 ** decimals, raw: round[1], decimals, updatedAt: new Date(updated * 1000).toISOString(), ageSec, stale: ageSec > MAX_PRICE_AGE_SEC, source: `chainlink:${EVM.chainlinkHbarUsd}` };
}

/** The rule from the plan: a stale value is rejected (callers drop it from the snapshot, they do not trade on it). */
export async function freshHbarUsd(nowMs?: number): Promise<ChainlinkPrice> {
  const p = await hbarUsd(nowMs);
  if (p.stale) throw new Error(`chainlink HBAR/USD is ${p.ageSec}s old (> ${MAX_PRICE_AGE_SEC}s)`);
  return p;
}
