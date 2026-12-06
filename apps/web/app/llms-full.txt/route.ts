// All docs in one plain-text file for agents (the llms-full.txt convention).
import { DOCS, ORIGIN, rawDoc } from "@/lib/docs";

export async function GET() {
  const parts = DOCS.map((d) => `\n\n---\nsource: ${ORIGIN}/docs/${d.slug === "overview" ? "" : d.slug}\nmarkdown: ${ORIGIN}/docs/${d.slug}.md\n---\n\n# ${d.title}\n\n${(rawDoc(d.slug) ?? "").replace(/^# .*\n+/, "")}`);
  const head = `# Bunker: full documentation\n\n> Agents can pull the alarm. They can never pick the exit. Post-quantum readiness desk for agents on Hedera, ENS and Bloxchain. Testnets only.\n\nIndex: ${ORIGIN}/llms.txt · API spec: ${ORIGIN}/openapi.json · Proofs: ${ORIGIN}/proofs · Live status: ${ORIGIN}/status\n`;
  return new Response(head + parts.join(""), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" } });
}
