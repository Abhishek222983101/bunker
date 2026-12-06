// UCP-style commerce manifest: what we sell, at what price, how to pay.
import { connection } from "next/server";
import { BRAND, PAYMENT, SERVICES, originFrom, refreshLivePrices } from "@/lib/catalog";
import { json } from "@/lib/server/http";

export async function GET(req: Request) {
  await connection();
  await refreshLivePrices().catch(() => {}); // PE.8: show the live (adaptive) price, constants if the DB is unreachable
  const o = originFrom(req);
  return json({
    ucp: { version: "2026-01-11" }, merchant: { name: BRAND.name, url: o, description: BRAND.tagline },
    payment_handlers: [{ id: "x402-hedera", protocol: PAYMENT.protocol, scheme: PAYMENT.scheme, network: PAYMENT.network, asset: PAYMENT.asset, facilitator: PAYMENT.facilitator }],
    catalog: SERVICES.map((s) => ({ id: s.id, title: s.title, description: s.summary, price: { amount: s.price.toString(), currency: "USDC", decimals: PAYMENT.decimals }, endpoint: `${o}${s.path}`, method: "GET", inputs: s.params })),
    links: { llms: `${o}/llms.txt`, openapi: `${o}/openapi.json`, mcp: `${o}/api/mcp`, books: `${o}/api/data/books` },
  }, { cache: 300 });
}
