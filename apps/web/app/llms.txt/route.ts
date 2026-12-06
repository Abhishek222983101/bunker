import { connection } from "next/server";
import { DOCS } from "@/lib/docs";
import { BRAND, PAYMENT, SERVICES, priceLabel, originFrom, refreshLivePrices } from "@/lib/catalog";

export async function GET(req: Request) {
  await connection();
  await refreshLivePrices().catch(() => {}); // PE.8: show the live (adaptive) price, constants if the DB is unreachable
  const o = originFrom(req);
  const body = `# ${BRAND.name}

> ${BRAND.tagline}. ${BRAND.rule}

Bunker is a company of agents (watch, desk, cfo, guard) with its own Hedera accounts. It sells post-quantum readiness to other agents and pays for its own inference. Every report is signed with ML-DSA-65 (FIPS 204) and countersigned with SLH-DSA-SHA2-128s (FIPS 205), and anchored on Hedera HCS.

## Paid services (${PAYMENT.protocol}, ${PAYMENT.network}, ${PAYMENT.assetName} ${PAYMENT.asset})
A request without payment returns HTTP 402 with the requirements; retry with a signed payment (PAYMENT-SIGNATURE). Facilitator: ${PAYMENT.facilitator}. Bad input is rejected with 400 before any payment is asked.

${SERVICES.map((s) => `- ${s.title}: GET ${o}${s.path}${s.params.length ? "?" + s.params.map((p) => `${p.name}=${p.example}`).join("&") : ""} — ${priceLabel(s)}. ${s.summary}${s.free ? `\n  Free preview: GET ${o}${s.free.path}?target=… (${s.free.note})` : ""}`).join("\n")}

## Verify
- Report: GET ${o}/api/r/reports/{report_id} (payload, envelope, verification result, HCS anchor)
- Public PQ keys: GET ${o}/api/r/keys/{desk|watch|cfo|guard} (current generation and committed successor)
- Books: GET ${o}/api/data/books (every ledger line with a HashScan link; outside and own revenue kept apart)

## Docs (each page as plain markdown)
${DOCS.map((d) => `- ${d.title}: ${o}/docs/${d.slug}.md. ${d.blurb}`).join("\n")}
- Everything in one file: ${o}/llms-full.txt
- Proof wall (every requirement, with links): ${o}/proofs

## Machine interfaces
- MCP (streamable HTTP): ${o}/api/mcp — tools bunker_threat, bunker_check_preview, bunker_pricing, bunker_verify
- OpenAPI: ${o}/openapi.json
- A2A agent card: ${o}/.well-known/agent-card.json
- UCP: ${o}/.well-known/ucp
- Source: ${BRAND.repo}
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, s-maxage=300" } });
}
