// Text-change history of one name on its resolver (`TextUpdated` logs, oldest first), for the pq.key succession check.
// Alchemy's free tier caps `eth_getLogs` at 10 blocks and publicnode prunes history, so logs come from the Tenderly public gateway
// (address-filtered ranges of 1,000,000 blocks work there) over a bounded lookback window (default 2,000,000 blocks, about 9 months).
import { createPublicClient, http, namehash, parseAbiItem, type Address, type PublicClient } from "viem";
import { sepolia } from "viem/chains";
import { resolverAbi } from "../abi.ts";
import type { TextEvent } from "../pq/commitment.ts";

const textUpdated = parseAbiItem("event TextUpdated(uint256 indexed recordId, string indexed keyHash, string key, string value)");
const CHUNK = 1_000_000n;
const LOGS_RPC = "https://sepolia.gateway.tenderly.co";

export const logsClient = (): PublicClient => createPublicClient({ chain: sepolia, transport: http(process.env.SEPOLIA_LOGS_RPC_URL || LOGS_RPC) });

export async function textHistory(pub: PublicClient, o: { resolver: Address; name: string; match: (key: string) => boolean; lookbackBlocks?: bigint; fromBlock?: bigint }): Promise<TextEvent[]> {
  const recordId = await pub.readContract({ address: o.resolver, abi: resolverAbi, functionName: "getRecordId", args: [namehash(o.name)] });
  const logs = logsClient();
  const head = await logs.getBlockNumber();
  const lookback = o.lookbackBlocks ?? 2_000_000n;
  const start = o.fromBlock ?? (head > lookback ? head - lookback : 0n);
  const ranges: Array<[bigint, bigint]> = [];
  for (let from = start; from <= head; from += CHUNK) ranges.push([from, from + CHUNK - 1n < head ? from + CHUNK - 1n : head]);
  const found = (await Promise.all(ranges.map(([fromBlock, toBlock]) => logs.getLogs({ address: o.resolver, event: textUpdated, args: { recordId }, fromBlock, toBlock })))).flat();
  return found
    .sort((a, b) => Number(a.blockNumber! - b.blockNumber!) || a.transactionIndex! - b.transactionIndex! || a.logIndex! - b.logIndex!)
    .map((l) => ({ key: l.args.key!, value: l.args.value! }))
    .filter((e) => o.match(e.key));
}
