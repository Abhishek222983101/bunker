// ENS collector (Sepolia): resolve the name's address and read its pq.* records.
import { createPublicClient, http, type PublicClient } from "viem";
import { sepolia } from "viem/chains";
import { normalize } from "viem/ens";
import { POINTS, type Finding } from "@bunker/core";

export type EnsFacts = { name: string; address: `0x${string}` | null; pq: Record<string, string | null> };
const KEYS = ["pq.key", "pq.next", "pq.alg", "pq.level", "bunker.vault"] as const;
let pc: PublicClient | null = null;
const c = () => (pc ??= createPublicClient({ chain: sepolia, transport: http(process.env.SEPOLIA_RPC_URL || undefined, { timeout: 8_000, retryCount: 1 }) }) as PublicClient);

export async function collectEns(name: string): Promise<{ facts: EnsFacts; findings: Finding[] }> {
  const n = normalize(name);
  const [address, ...vals] = await Promise.all([c().getEnsAddress({ name: n }).catch(() => null), ...KEYS.map((k) => c().getEnsText({ name: n, key: k }).catch(() => null))]);
  const pq = Object.fromEntries(KEYS.map((k, i) => [k, vals[i] ?? null]));
  const ev = [{ label: "ENS app (Sepolia)", url: `https://sepolia.app.ens.domains/${n}` }];
  const findings: Finding[] = [];
  if (pq["pq.next"] && pq["pq.key"]) findings.push({ id: "pq.committed", title: "Post-quantum successor committed (pq.next)", detail: `pq.key and pq.next are set (alg ${pq["pq.alg"] ?? "unknown"}).`, points: POINTS["pq.committed"], evidence: ev });
  return { facts: { name: n, address: address ?? null, pq }, findings };
}
