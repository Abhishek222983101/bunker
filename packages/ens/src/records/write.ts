// Record writes on the PermissionedResolver. Setters take the DNS-encoded name; text, address and data records
// are batched in one `multicall` (ensjs `setRecords` has no data support, so we encode the calls ourselves).
import { encodeFunctionData, type Address, type Hex, type PublicClient, type WalletClient } from "viem";
import { resolverAbi } from "../abi.ts";
import { send } from "../tx.ts";
import { dnsEncode } from "../util.ts";

export type RecordSet = {
  texts?: Record<string, string>;
  /** SLIP-44 coin type to raw address bytes. */
  coins?: Array<{ coinType: bigint; value: Hex }>;
  data?: Record<string, Hex>;
};

export function recordCalls(name: string, r: RecordSet): Hex[] {
  const dns = dnsEncode(name);
  return [
    ...Object.entries(r.texts ?? {}).map(([k, v]) => encodeFunctionData({ abi: resolverAbi, functionName: "setText", args: [dns, k, v] })),
    ...(r.coins ?? []).map((c) => encodeFunctionData({ abi: resolverAbi, functionName: "setAddress", args: [dns, c.coinType, c.value] })),
    ...Object.entries(r.data ?? {}).map(([k, v]) => encodeFunctionData({ abi: resolverAbi, functionName: "setData", args: [dns, k, v] })),
  ];
}

/** One tx for the whole set; the signer needs the matching setter roles on `resolver`. */
export async function writeRecords(wallet: WalletClient, pub: PublicClient, o: { resolver: Address; name: string; records: RecordSet }): Promise<Hex> {
  const calls = recordCalls(o.name, o.records);
  if (!calls.length) throw new Error("no records to write");
  const { hash } = await send(wallet, pub, { address: o.resolver, abi: resolverAbi, functionName: "multicall", args: [calls], account: wallet.account!, chain: wallet.chain });
  return hash;
}
