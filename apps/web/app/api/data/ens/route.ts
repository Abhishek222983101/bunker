// Live ENS identity, read from chain on every call (15 s cache): names, resolvers, the EAC matrix, ERC-8004 links and, with ?name=, the full
// verified profile the cold agent sees. Only kv "ens.names" (public addresses and tx hashes) comes from our database.
import { connection } from "next/server";
import { db } from "@bunker/db";
import {
  KEY, HEDERA_TESTNET_ID, SEPOLIA_ID, explorer, findResolver, hederaPublic, mayWrite, parentName, readEnsState, readText, resolveAgentProfile, sepoliaPublic,
  type Address, type SetterScope,
} from "@bunker/ens";
import { json, problem } from "@/lib/server/http";

const getJson = async (url: string) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`${url} -> ${r.status}`);
  return r.json();
};

type Row = { agent: string; label: string; account: Address; scope: SetterScope };

export async function GET(req: Request) {
  await connection();
  const parent = parentName();
  const pub = sepoliaPublic();
  const asked = new URL(req.url).searchParams.get("name");
  if (asked) {
    if (!asked.endsWith(`.${parent}`)) return problem(400, "bad_name", `names must end in .${parent}`);
    try {
      return json(await resolveAgentProfile({ sepolia: pub, registryChains: { [HEDERA_TESTNET_ID]: hederaPublic(), [SEPOLIA_ID]: pub }, getJson }, asked), { cache: 15 });
    } catch (e) { return problem(502, "resolve_failed", e instanceof Error ? e.message : "resolve failed"); }
  }
  const st = await readEnsState(parent, db());
  const text = (k: string): Row["scope"] => ({ kind: "text", key: k });
  const rows: Row[] = [
    { agent: "watch", label: "watch", account: st.keys.watch as Address, scope: text(KEY.threatLevel) },
    { agent: "watch-backup", label: "watch", account: st.keys["watch-backup"] as Address, scope: text(KEY.threatLevel) },
    { agent: "guard", label: "guard", account: st.keys.guard as Address, scope: text(KEY.pqStatus) },
    { agent: "guard", label: "guard", account: st.keys.guard as Address, scope: text(KEY.pqKey) },
    { agent: "watch", label: "watch", account: st.keys.watch as Address, scope: text(KEY.pqNext) },
    { agent: "guard", label: "guard", account: st.keys.guard as Address, scope: text(KEY.pqNext) },
  ].filter((r) => r.account && st.agents[r.label]);
  const [names, eac] = await Promise.all([
    Promise.all(Object.values(st.agents).map(async (a) => ({
      name: a.name, label: a.label, resolver: await findResolver(pub, a.name),
      threat_level: a.label === "watch" ? await readText(pub, a.name, KEY.threatLevel) : undefined,
      pq_status: await readText(pub, a.name, KEY.pqStatus),
      links: { ens_app: explorer.ensApp(a.name), create_tx: a.createTx ? explorer.sepoliaTx(a.createTx) : null },
    }))),
    Promise.all(rows.map(async (r) => ({ ...r, resource: "key" in r.scope ? r.scope.key : String(r.scope.coinType), allowed: await mayWrite(pub, { resolver: st.agents[r.label]!.resolver, account: r.account, scope: r.scope }) }))),
  ]);
  return json({
    chain: "sepolia", parent, user_registry: st.userRegistry ?? null, names, eac,
    erc8004: Object.fromEntries(Object.entries(st.erc8004).map(([l, r]) => [l, { ...r, hashscan: explorer.hashscanEvmTx(r.registerTx) }])),
    txs: Object.fromEntries(Object.entries(st.txs).filter(([, v]) => String(v).startsWith("0x")).map(([k, v]) => [k, explorer.sepoliaTx(String(v))])),
    as_of: new Date().toISOString(), source: "chain",
  }, { cache: 15 });
}
