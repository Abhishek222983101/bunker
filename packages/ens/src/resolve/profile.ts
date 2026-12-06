// The cold-agent walk as one function: a name in, a verified profile out (INTEGRATION §7). Every check reads live chain state;
// nothing is trusted from our own database. Used by scripts/demo/cold-agent.ts and the /api/data/ens route.
import { type Address, type Hex, type PublicClient } from "viem";
import { HEDERA_COIN, ETH_COIN, SEPOLIA_ID } from "../config.ts";
import { readAddress, readData, readText, findResolver } from "./read.ts";
import { textHistory } from "./history.ts";
import { KEY } from "../records/keys.ts";
import { decodeErc7930 } from "../records/erc7930.ts";
import { parsePaymentPreference } from "../records/payment.ts";
import { decodeAccountList, decodeChainList, verifyConsent, type ConsentVerdict } from "../consent/consent.ts";
import { keySetCommitment, parsePqKey, verifySuccession, type SuccessionVerdict } from "../pq/commitment.ts";
import { readAgentUri } from "../erc8004/registry.ts";
import { PQ_STATUS } from "../records/keys.ts";

export type ProfileDeps = {
  sepolia: PublicClient;
  /** Public clients for the chains that host ERC-8004 registries, by chain id. */
  registryChains: Record<number, PublicClient>;
  getJson: (url: string) => Promise<unknown>;
};

export type RegistryLink = { chainId: number; registry: Address; agentId: string; nameToRegistry: boolean; registryToName: boolean; agentUri: string | null };
export type AccountCheck = { chainId: number; account: Address; verdict: ConsentVerdict };

export type AgentProfile = {
  name: string;
  resolver: Address | null;
  context: string;
  endpoints: { mcp: string; a2a: string; web: string };
  addresses: { evm: Hex; hedera: Hex };
  registry: RegistryLink[];
  accounts: AccountCheck[];
  pq: { alg: string; key: string; next: string; status: string; statusKnown: boolean; keySetMatches: boolean | null; succession: SuccessionVerdict };
  payment: { raw: Hex; entries: ReturnType<typeof parsePaymentPreference> };
};

const REG_KEY = /^agent-registration\[(0x[0-9a-fA-F]+)\]\[(\d+)\]$/;

async function checkRegistry(d: ProfileDeps, name: string, keys: Set<string>): Promise<RegistryLink[]> {
  const links: RegistryLink[] = [];
  for (const key of keys) {
    const m = REG_KEY.exec(key);
    const reg = m && decodeErc7930(m[1]!);
    if (!m || !reg?.address) continue;
    const agentId = m[2]!;
    const nameToRegistry = (await readText(d.sepolia, name, key)) !== "";
    const chain = d.registryChains[reg.chainId];
    let agentUri: string | null = null;
    let registryToName = false;
    if (chain) {
      agentUri = await readAgentUri(chain, BigInt(agentId)).catch(() => null);
      const file = agentUri ? ((await d.getJson(agentUri).catch(() => null)) as { services?: Array<{ name: string; endpoint: string }>; registrations?: Array<{ agentId: number; agentRegistry: string }> } | null) : null;
      registryToName = !!file?.services?.some((s) => s.name === "ENS" && s.endpoint === name)
        && !!file.registrations?.some((r) => String(r.agentId) === agentId && r.agentRegistry.toLowerCase() === `eip155:${reg.chainId}:${reg.address!.toLowerCase()}`);
    }
    links.push({ chainId: reg.chainId, registry: reg.address, agentId, nameToRegistry, registryToName, agentUri });
  }
  return links;
}

async function checkAccounts(d: ProfileDeps, name: string): Promise<AccountCheck[]> {
  const chainsRaw = await readData(d.sepolia, name, KEY.accountsChains);
  const out: AccountCheck[] = [];
  if (chainsRaw === "0x") return out;
  for (const chainId of decodeChainList(chainsRaw)) {
    const list = await readData(d.sepolia, name, KEY.accounts(chainId));
    if (list === "0x") continue;
    for (const account of decodeAccountList(list)) {
      const record = await readData(d.sepolia, name, KEY.accountConsent(chainId, account));
      out.push({ chainId, account, verdict: record === "0x" ? { ok: false, reason: "no consent record" } : await verifyConsent({ name, accountChainId: chainId, account, recordsChainId: SEPOLIA_ID }, record) });
    }
  }
  return out;
}

async function checkPq(d: ProfileDeps, name: string, resolver: Address, keySetFetched: unknown) {
  const [alg, key, next, status] = await Promise.all([KEY.pqAlg, KEY.pqKey, KEY.pqNext, KEY.pqStatus].map((k) => readText(d.sepolia, name, k)));
  const parsed = parsePqKey(key ?? "");
  let keySetMatches: boolean | null = null;
  if (parsed?.url) {
    const doc = keySetFetched as { keys?: Array<{ ml_dsa_65: string; slh_dsa_sha2_128s: string }> } | null;
    keySetMatches = !!doc?.keys?.some((k) => keySetCommitment(k.ml_dsa_65, k.slh_dsa_sha2_128s) === parsed.hash);
  }
  const history = await textHistory(d.sepolia, { resolver, name, match: (k) => k === KEY.pqKey || k === KEY.pqNext });
  return { alg: alg ?? "", key: key ?? "", next: next ?? "", status: status ?? "", statusKnown: (PQ_STATUS as readonly string[]).includes(status ?? ""), keySetMatches, succession: verifySuccession(history) };
}

export async function resolveAgentProfile(d: ProfileDeps, name: string): Promise<AgentProfile> {
  const resolver = await findResolver(d.sepolia, name);
  if (!resolver) throw new Error(`${name} has no resolver`);
  const [context, mcp, a2a, web, evm, hedera, paymentRaw] = await Promise.all([
    readText(d.sepolia, name, KEY.context), readText(d.sepolia, name, KEY.endpoint("mcp")), readText(d.sepolia, name, KEY.endpoint("a2a")), readText(d.sepolia, name, KEY.endpoint("web")),
    readAddress(d.sepolia, name, ETH_COIN), readAddress(d.sepolia, name, HEDERA_COIN), readData(d.sepolia, name, KEY.paymentPreference),
  ]);
  const keys = new Set((await textHistory(d.sepolia, { resolver, name, match: (k) => REG_KEY.test(k) })).map((e) => e.key));
  const pqUrl = parsePqKey(await readText(d.sepolia, name, KEY.pqKey))?.url;
  const keySet = pqUrl ? await d.getJson(pqUrl).catch(() => null) : null;
  const [registry, accounts, pq] = await Promise.all([checkRegistry(d, name, keys), checkAccounts(d, name), checkPq(d, name, resolver, keySet)]);
  return {
    name, resolver, context, endpoints: { mcp, a2a, web }, addresses: { evm, hedera }, registry, accounts, pq,
    payment: { raw: paymentRaw, entries: paymentRaw === "0x" ? null : parsePaymentPreference(paymentRaw) },
  };
}
