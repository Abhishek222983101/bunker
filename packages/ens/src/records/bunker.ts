// The record set Bunker publishes on one agent name (DESIGN-KERNEL "ENS"): ENSIP-26 context and endpoints, ENSIP-31 payment preference,
// address records, the pq.* succession records and the Bloxchain vault link. Pure: facts in, `RecordSet` out.
import type { Address, Hex } from "viem";
import { ETH_COIN, HEDERA_COIN, type FleetLabel } from "../config.ts";
import { KEY } from "./keys.ts";
import type { RecordSet } from "./write.ts";

export const ROLE_TEXT: Record<FleetLabel, string> = {
  watch: "Scores the post-quantum threat level 0-3 from public feeds, signs it and writes threat.level here. Its key may edit only that record.",
  check: "Sells the quantum-exposure Check ($0.01 USDC over x402 on Hedera): grade A-F, evidence, fixes, signed with ML-DSA-65 and SLH-DSA.",
  notary: "Sells a post-quantum timestamp for any sha256/sha384 digest ($0.002 USDC over x402): two-family signature anchored on HCS.",
  cfo: "Moves Bunker's own treasury within caps and de-risks on a rising threat level. Can only tighten, never choose a destination.",
  guard: "Rotates keys, requests the pre-signed evacuation and writes pq.status and pq.key here. Its key may edit only those records.",
  key: "The Bunker Key: the owner's offline phone. It holds the post-quantum approval keys and the committed successor (pq.next).",
};

export type NameFacts = {
  label: FleetLabel;
  origin: string;
  /** Agent EVM address on Sepolia (addr 60). */
  sepolia?: Address;
  /** Agent Hedera ECDSA key as an EVM alias (addr 3030, raw 20 bytes; our reading, see FEEDBACK). */
  hederaAlias?: Address;
  pq: { alg: string; key: string; next: string };
  payment?: Hex;
  vault?: Address;
};

const endpointsFor = (label: FleetLabel, origin: string) => ({
  mcp: `${origin}/api/mcp`,
  a2a: `${origin}/.well-known/agent-card.json`,
  web: label === "key" ? `${origin}/key` : origin,
});

export function agentRecords(f: NameFacts): RecordSet {
  const e = endpointsFor(f.label, f.origin);
  const texts: Record<string, string> = {
    [KEY.context]: JSON.stringify({ agent: f.label, role: ROLE_TEXT[f.label], rule: "Agents can pull the alarm. They can never pick the exit.", docs: `${f.origin}/llms.txt` }),
    [KEY.endpoint("mcp")]: e.mcp,
    [KEY.endpoint("a2a")]: e.a2a,
    [KEY.endpoint("web")]: e.web,
    [KEY.pqAlg]: f.pq.alg,
    [KEY.pqKey]: f.pq.key,
    [KEY.pqNext]: f.pq.next,
    [KEY.pqStatus]: "ok",
  };
  if (f.vault) texts[KEY.vaultBase] = f.vault;
  return {
    texts,
    coins: [
      ...(f.sepolia ? [{ coinType: ETH_COIN, value: f.sepolia as Hex }] : []),
      ...(f.hederaAlias ? [{ coinType: HEDERA_COIN, value: f.hederaAlias as Hex }] : []),
    ],
    ...(f.payment ? { data: { [KEY.paymentPreference]: f.payment } } : {}),
  };
}
