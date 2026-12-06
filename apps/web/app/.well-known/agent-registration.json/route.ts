// ERC-8004 registration file (the on-chain registration and ENSIP-25 link land in the ENS phase).
import { connection } from "next/server";
import { db } from "@bunker/db";
import { readRegistry } from "@bunker/hedera/registry";
import { BRAND, originFrom } from "@/lib/catalog";
import { json } from "@/lib/server/http";

export async function GET(req: Request) {
  await connection();
  const o = originFrom(req);
  const reg = await readRegistry(db());
  return json({
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: BRAND.name, description: `${BRAND.tagline}. ${BRAND.rule}`, image: `${o}/icon.svg`,
    services: [
      { name: "web", endpoint: o }, { name: "MCP", endpoint: `${o}/api/mcp`, version: "2025-06-18" },
      { name: "A2A", endpoint: `${o}/.well-known/agent-card.json`, version: "0.3.0" },
      { name: "ENS", endpoint: process.env.ENS_PARENT ?? "bunkerdesk.eth" },
    ],
    x402Support: true, active: true,
    registrations: [],
    supportedTrust: ["reputation", "crypto-economic"],
    hedera: { network: "testnet", accounts: Object.fromEntries(Object.entries(reg.accounts).map(([k, v]) => [k, v?.id])) },
  }, { cache: 300 });
}
