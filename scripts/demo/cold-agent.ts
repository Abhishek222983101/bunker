// P4.7: the cold agent. It starts from a name and nothing else: endpoints -> registry, consents and pq.key chain verified -> payment
// preference -> the x402 challenge (no payment made; the paid Check is optional) -> a free check. Exits 0 only if every check passes.
//   pnpm tsx scripts/demo/cold-agent.ts check.bunkerdesk.eth
import "../lib/env.ts";
import {
  HEDERA_TESTNET_ID, formatUnits, hederaPublic, hederaTokenEvmAddress, resolveAgentProfile, sepoliaPublic, type AgentProfile, type Address,
} from "../../packages/ens/src/index.ts";

const name = process.argv[2];
if (!name?.endsWith(".eth")) { console.error("usage: cold-agent.ts <name.eth>"); process.exit(2); }

let failures = 0;
const step = (n: number, title: string) => console.log(`\n[${n}] ${title}`);
const check = (ok: boolean, label: string, detail = "") => { if (!ok) failures += 1; console.log(`    ${ok ? "ok  " : "FAIL"} ${label}${detail ? `  ${detail}` : ""}`); };
const getJson = async (url: string) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${url} -> ${r.status}`);
  return r.json();
};

console.log(`cold agent  name=${name}  (nothing else is known)`);
step(1, "resolve the name on Sepolia ENSv2 (Universal Resolver)");
const profile: AgentProfile = await resolveAgentProfile({ sepolia: sepoliaPublic(), registryChains: { [HEDERA_TESTNET_ID]: hederaPublic(), 11155111: sepoliaPublic() }, getJson }, name);
check(!!profile.resolver, "resolver found", profile.resolver ?? "");

step(2, "ENSIP-26 agent endpoints");
const e = profile.endpoints;
for (const [k, v] of Object.entries(e)) check(v.startsWith("https://"), `agent-endpoint[${k}]`, v);
console.log(`    agent-context ${profile.context.slice(0, 110)}...`);

step(3, "ERC-8004 registry link, both directions (ENSIP-25)");
check(profile.registry.length > 0, "agent-registration key found on the name");
for (const r of profile.registry) {
  check(r.nameToRegistry, `name -> registry: agent-registration[chain ${r.chainId}][${r.agentId}] = "1"`);
  check(r.registryToName, `registry -> name: agentURI lists ENS ${name} and agentId ${r.agentId}`, r.agentUri ?? "");
}

step(4, "ENSIP-28 owned accounts and their EIP-712 consent");
check(profile.accounts.length > 0, "accounts listed");
for (const a of profile.accounts) check(a.verdict.ok, `chain ${a.chainId} ${a.account}`, a.verdict.ok ? `consent valid until ${new Date(Number(a.verdict.expiresAt) * 1000).toISOString().slice(0, 10)}` : a.verdict.reason);

step(5, "post-quantum key chain (pq.* records, draft ENSIP-PQ-SUCCESSION)");
const pq = profile.pq;
console.log(`    pq.alg=${pq.alg}  pq.status=${pq.status}  pq.key=${pq.key.slice(0, 26)}...  pq.next=${pq.next.slice(0, 26)}...`);
check(pq.statusKnown && pq.status !== "compromised", "pq.status is a known, non-compromised value");
check(pq.keySetMatches === true, "published key set hashes to pq.key", pq.keySetMatches === null ? "no url in pq.key" : "");
check(pq.succession.ok, "succession chain from the resolver's change log", pq.succession.ok ? pq.succession.note : pq.succession.reason);

step(6, "ENSIP-31 payment-preference and the payee address");
const first = profile.payment.entries?.[0];
check(!!first, "payment-preference parses", `${profile.payment.entries?.length ?? 0} entries`);
let payTo: string | null = null;
if (first?.address) {
  const alias = profile.addresses.hedera;
  const acct = (await getJson(`https://testnet.mirrornode.hedera.com/api/v1/accounts/${alias}`).catch(() => null)) as { account?: string } | null;
  payTo = acct?.account ?? null;
  console.log(`    first choice: asset ${first.address} on chain ${first.chainId}; addr(3030)=${alias} -> Hedera account ${payTo ?? "?"}`);
  check(first.chainId === HEDERA_TESTNET_ID && !!payTo, "first choice is payable from the name's Hedera address");
}

step(7, "x402 challenge (no payment is made here)");
const card = (await getJson(e.a2a)) as { skills?: Array<{ id: string; examples?: string[] }> };
const skill = name.split(".")[0]!;
const url = card.skills?.find((s) => s.id === skill)?.examples?.[0]?.replace(/^GET /, "");
check(!!url, `A2A card advertises a "${skill}" route`, url ?? "");
if (url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  const header = r.headers.get("payment-required");
  check(r.status === 402 && !!header, "route answers 402 with PAYMENT-REQUIRED", `HTTP ${r.status}`);
  const req = header ? (JSON.parse(Buffer.from(header, "base64").toString()) as { accepts?: Array<{ network: string; asset: string; amount: string; payTo: string }> }).accepts?.[0] : undefined;
  if (req) {
    console.log(`    asks ${formatUnits(BigInt(req.amount), 6)} of ${req.asset} on ${req.network}, payTo ${req.payTo}`);
    check(req.payTo === payTo, "payTo equals the account behind addr(3030) on the name");
    check(!!first?.address && first.address.toLowerCase() === hederaTokenEvmAddress(req.asset).toLowerCase(), "asset equals the first payment-preference entry");
  }
}

step(8, "free check (grade only, unsigned)");
const origin = new URL(e.web).origin;
const free = (await getJson(`${origin}/api/free/check?target=0.0.429274`).catch(() => null)) as { grade?: string; headline?: string } | null;
check(!!free?.grade, "free check answered", free ? `grade ${free.grade}: ${free.headline}` : "");

console.log(`\n${failures === 0 ? "COLD AGENT OK" : `COLD AGENT FAILED (${failures})`}: ${name}`);
process.exit(failures === 0 ? 0 : 1);
