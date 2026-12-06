// A2A agent card.
import { connection } from "next/server";
import { BRAND, PAYMENT, SERVICES, priceLabel, originFrom, refreshLivePrices } from "@/lib/catalog";
import { json } from "@/lib/server/http";

export async function GET(req: Request) {
  await connection();
  await refreshLivePrices().catch(() => {}); // PE.8: show the live (adaptive) price, constants if the DB is unreachable
  const o = originFrom(req);
  return json({
    protocolVersion: "0.3.0", name: BRAND.name, description: `${BRAND.tagline}. ${BRAND.rule}`, url: `${o}/api/mcp`, preferredTransport: "JSONRPC",
    provider: { organization: BRAND.name, url: o }, version: "1.0.0", documentationUrl: `${o}/llms.txt`,
    capabilities: { streaming: false, pushNotifications: false },
    defaultInputModes: ["application/json"], defaultOutputModes: ["application/json"],
    skills: SERVICES.map((s) => ({ id: s.id, name: s.title, description: `${s.summary} ${priceLabel(s)} per call via ${PAYMENT.protocol} on ${PAYMENT.network}.`, tags: ["post-quantum", "security", s.id], examples: [`GET ${o}${s.path}${s.params[0] ? `?${s.params[0].name}=${s.params[0].example}` : ""}`] })),
    "x-payment": PAYMENT,
  }, { cache: 300 });
}
