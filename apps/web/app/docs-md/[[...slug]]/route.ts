// Every doc as plain markdown for agents: /docs/<slug>.md is rewritten here (see next.config.ts).
import { DOCS, rawDoc } from "@/lib/docs";

export function generateStaticParams() {
  return [{ slug: ["index"] }, ...DOCS.map((d) => ({ slug: d.slug.split("/") }))];
}

export async function GET(_req: Request, ctx: { params: Promise<{ slug?: string[] }> }) {
  const s = (await ctx.params).slug?.join("/") ?? "overview";
  const slug = s === "index" ? "overview" : s;
  const d = DOCS.find((x) => x.slug === slug);
  const md = rawDoc(slug);
  if (!d || !md) return new Response("not found", { status: 404 });
  return new Response(`# ${d.title}\n\n> ${d.blurb}\n\n${md.replace(/^# .*\n+/, "")}`, { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=300" } });
}
