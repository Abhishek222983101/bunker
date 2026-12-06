// ERC-8004 registration files, one per agent: `?agent=check|notary|watch|cfo|guard` (default: the desk, `check`).
// `registrations` and the ENS service entry give the two-way ENSIP-25 link (registry URI <-> name).
import { connection } from "next/server";
import { db } from "@bunker/db";
import { readRegistry } from "@bunker/hedera/registry";
import { FLEET_LABELS, parentName, readEnsState } from "@bunker/ens";
import { BRAND, originFrom } from "@/lib/catalog";
import { json, problem } from "@/lib/server/http";

export async function GET(req: Request) {
  await connection();
  const o = originFrom(req);
  const label = new URL(req.url).searchParams.get("agent") ?? "check";
  if (!(FLEET_LABELS as readonly string[]).includes(label) || label === "key") return problem(404, "unknown_agent", `agents: ${FLEET_LABELS.filter((l) => l !== "key").join(", ")}`);
  const parent = parentName();
  const [reg, ens] = await Promise.all([readRegistry(db()), readEnsState(parent, db())]);
  const own = ens.erc8004[label === "notary" ? "check" : label];
  return json({
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: `${BRAND.name} ${label}`, description: `${BRAND.tagline}. ${BRAND.rule}`, image: `${o}/icon.svg`,
    services: [
      { name: "web", endpoint: o }, { name: "MCP", endpoint: `${o}/api/mcp`, version: "2025-06-18" },
      { name: "A2A", endpoint: `${o}/.well-known/agent-card.json`, version: "0.3.0" },
      { name: "ENS", endpoint: `${label}.${parent}` },
    ],
    x402Support: true, active: true,
    registrations: own ? [{ agentId: Number(own.agentId), agentRegistry: `eip155:${own.chainId}:${own.registry}` }] : [],
    supportedTrust: ["reputation", "crypto-economic"],
    hedera: { network: "testnet", accounts: Object.fromEntries(Object.entries(reg.accounts).map(([k, v]) => [k, v?.id])) },
  }, { cache: 300 });
}
