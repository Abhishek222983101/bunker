import { connection } from "next/server";
import { BRAND, PAYMENT, SERVICES, priceLabel, originFrom, refreshLivePrices } from "@/lib/catalog";
import { json } from "@/lib/server/http";

export async function GET(req: Request) {
  await connection();
  await refreshLivePrices().catch(() => {}); // PE.8: show the live (adaptive) price, constants if the DB is unreachable
  const paths: Record<string, unknown> = {};
  for (const s of SERVICES) {
    paths[s.path] = { get: {
      operationId: `bunker_${s.id}`, summary: `${s.title} (${priceLabel(s)} via x402)`, description: s.summary,
      parameters: s.params.map((p) => ({ name: p.name, in: p.in, required: p.required, description: p.description, schema: { type: "string", ...(p.pattern ? { pattern: p.pattern } : {}) }, example: p.example })),
      "x-payment": { ...PAYMENT, amount: s.price.toString() },
      responses: { "200": { description: s.returns }, "400": { description: "bad input (no payment asked)" }, "402": { description: "payment required: PAYMENT-REQUIRED header (base64 JSON)" } },
    } };
    if (s.free) paths[s.free.path] = { get: { operationId: `bunker_${s.id}_free`, summary: `${s.title} preview (free)`, description: s.free.note, parameters: s.params.map((p) => ({ name: p.name, in: p.in, required: p.required, schema: { type: "string" }, example: p.example })), responses: { "200": { description: "grade + headline" }, "429": { description: "rate limited" } } } };
  }
  paths["/api/r/reports/{id}"] = { get: { operationId: "bunker_verify_report", summary: "Verify a report (free)", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "payload, envelope, verification, HCS anchor" } } } };
  paths["/api/r/keys/{agent}"] = { get: { operationId: "bunker_pq_keys", summary: "Public PQ keys (free)", parameters: [{ name: "agent", in: "path", required: true, schema: { type: "string", enum: ["desk", "watch", "cfo", "guard"] } }], responses: { "200": { description: "current + next generation" } } } };
  return json({ openapi: "3.1.0", info: { title: BRAND.name, version: "1.0.0", description: `${BRAND.tagline}. ${BRAND.rule}` }, servers: [{ url: originFrom(req) }], paths }, { cache: 300 });
}
