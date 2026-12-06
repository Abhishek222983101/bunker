// Live reads through the Universal Resolver proxy, cached for 15 s. Nothing here is hard-coded: a name goes in, records come out.
import { decodeFunctionResult, encodeFunctionData, namehash, type Address, type Hex, type PublicClient } from "viem";
import { ENS_V2 } from "../config.ts";
import { profileAbi, universalResolverAbi } from "../abi.ts";
import { dnsEncode } from "../util.ts";

const TTL_MS = 15_000;
const cache = new Map<string, { at: number; value: unknown }>();

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}

export const clearEnsCache = () => cache.clear();

type Profile = "text" | "addr" | "data";

async function read<P extends Profile>(pub: PublicClient, name: string, fn: P, args: readonly unknown[]): Promise<{ value: unknown; resolver: Address } | null> {
  const node = namehash(name);
  const calldata = encodeFunctionData({ abi: profileAbi, functionName: fn, args: [node, ...args] } as never);
  return cached(`${name}|${calldata}`, async () => {
    try {
      const [result, resolver] = await pub.readContract({ address: ENS_V2.universalResolver, abi: universalResolverAbi, functionName: "resolve", args: [dnsEncode(name), calldata] });
      return { value: decodeFunctionResult({ abi: profileAbi, functionName: fn, data: result } as never), resolver };
    } catch { return null; }
  });
}

export async function readText(pub: PublicClient, name: string, key: string): Promise<string> {
  return ((await read(pub, name, "text", [key]))?.value as string | undefined) ?? "";
}

export async function readData(pub: PublicClient, name: string, key: string): Promise<Hex> {
  return ((await read(pub, name, "data", [key]))?.value as Hex | undefined) ?? "0x";
}

export async function readAddress(pub: PublicClient, name: string, coinType: bigint): Promise<Hex> {
  return ((await read(pub, name, "addr", [coinType]))?.value as Hex | undefined) ?? "0x";
}

/** The resolver the Universal Resolver finds for a name (zero address when none). */
export async function findResolver(pub: PublicClient, name: string): Promise<Address | null> {
  return cached(`resolver|${name}`, async () => {
    try {
      const [resolver] = await pub.readContract({ address: ENS_V2.universalResolver, abi: universalResolverAbi, functionName: "findResolver", args: [dnsEncode(name)] });
      return /^0x0+$/.test(resolver) ? null : resolver;
    } catch { return null; }
  });
}
