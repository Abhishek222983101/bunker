// EVM collector: has this address ever signed (public key exposed) on the chains we watch, and does it hold code?
import { createPublicClient, http, formatEther, type PublicClient } from "viem";
import { sepolia, baseSepolia, hederaTestnet } from "viem/chains";
import { POINTS, type Finding } from "@bunker/core";

export type EvmChainFacts = { chain: string; nonce: number; isContract: boolean; balance: string; error?: string };
const CHAINS = [
  { name: "sepolia", chain: sepolia, url: () => process.env.SEPOLIA_RPC_URL, explorer: "https://sepolia.etherscan.io/address/" },
  { name: "base-sepolia", chain: baseSepolia, url: () => process.env.BASE_SEPOLIA_RPC_URL, explorer: "https://sepolia.basescan.org/address/" },
  { name: "hedera-testnet", chain: hederaTestnet, url: () => "https://testnet.hashio.io/api", explorer: "https://hashscan.io/testnet/account/" },
] as const;

let clients: Map<string, PublicClient> | null = null;
const client = (c: (typeof CHAINS)[number]) => {
  clients ??= new Map();
  let x = clients.get(c.name);
  if (!x) clients.set(c.name, (x = createPublicClient({ chain: c.chain, transport: http(c.url() || undefined, { timeout: 6_000, retryCount: 1 }) }) as PublicClient));
  return x;
};

export async function collectEvm(address: `0x${string}`): Promise<{ facts: EvmChainFacts[]; findings: Finding[] }> {
  const facts = await Promise.all(
    CHAINS.map(async (c): Promise<EvmChainFacts> => {
      try {
        const pc = client(c);
        const [nonce, code, bal] = await Promise.all([pc.getTransactionCount({ address }), pc.getCode({ address }), pc.getBalance({ address })]);
        return { chain: c.name, nonce, isContract: !!code && code !== "0x", balance: formatEther(bal) };
      } catch (e) {
        return { chain: c.name, nonce: 0, isContract: false, balance: "0", error: (e as Error).message.slice(0, 80) };
      }
    }),
  );
  return { facts, findings: evmFindings(address, facts) };
}

export function evmFindings(address: string, facts: EvmChainFacts[]): Finding[] {
  const ev = (c: string) => {
    const x = CHAINS.find((k) => k.name === c)!;
    return { label: `${c}: address`, url: x.explorer + address };
  };
  const findings: Finding[] = [];
  const contract = facts.find((f) => f.isContract);
  const signed = facts.filter((f) => f.nonce > 0 && !f.isContract);
  if (contract) findings.push({ id: "info", title: `Contract on ${contract.chain}`, detail: "A contract has no private key of its own; grade its owner or admin key instead.", points: 0, evidence: [ev(contract.chain)] });
  else if (signed.length)
    findings.push({
      id: "account.exposed_key_value",
      title: `Public key exposed: this address has signed ${signed.reduce((n, f) => n + f.nonce, 0)} transaction(s)`,
      detail: `Every signature reveals the secp256k1 public key. Seen on ${signed.map((f) => f.chain).join(", ")}. Funds that stay here are exposed to key recovery.`,
      points: POINTS["account.exposed_key_value"],
      evidence: signed.map((f) => ev(f.chain)),
      action: "Keep funds at rest in a fresh address that has never signed (sealed), and spend from a separate hot address",
    });
  else findings.push({ id: "account.sealed", title: "Sealed: this address has never signed", detail: "No transaction from this address on the chains checked, so its public key has never been revealed.", points: POINTS["account.sealed"], evidence: facts.filter((f) => !f.error).map((f) => ev(f.chain)) });
  return findings;
}
