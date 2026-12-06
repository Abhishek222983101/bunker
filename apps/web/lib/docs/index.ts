import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const ORIGIN = (process.env.APP_URL ?? "https://bunker-delta-two.vercel.app").replace(/\/$/, "");

export type DocMeta = { slug: string; title: string; group: string; blurb: string };
export const DOCS: DocMeta[] = [
  { slug: "overview", title: "Overview", group: "Start", blurb: "What Bunker is, in one page." },
  { slug: "quickstart", title: "Quickstart for agents", group: "Start", blurb: "curl, an x402 client, MCP and an ENS name." },
  { slug: "concepts/threat-levels", title: "Threat levels", group: "Concepts", blurb: "L0 to L3, and what each one triggers." },
  { slug: "concepts/exits", title: "Pre-committed exits", group: "Concepts", blurb: "Agents pull the alarm, never pick the exit." },
  { slug: "concepts/bunker-key", title: "The Bunker Key", group: "Concepts", blurb: "The offline phone that approves by QR." },
  { slug: "concepts/envelopes", title: "Post-quantum envelopes", group: "Concepts", blurb: "Two signature families on every answer." },
  { slug: "architecture", title: "Architecture", group: "Architecture", blurb: "Agents, chains and how they fit." },
  { slug: "integrations/hedera", title: "Hedera", group: "Integrations", blurb: "x402, HCS, schedules, the 2-of-2 vault." },
  { slug: "integrations/ens", title: "ENS", group: "Integrations", blurb: "Names, records and who may edit them." },
  { slug: "integrations/bloxchain", title: "Bloxchain", group: "Integrations", blurb: "Split roles and review-before-settle." },
  { slug: "api", title: "API reference", group: "Reference", blurb: "Routes, prices, errors, live from openapi.json." },
  { slug: "security", title: "Security and honest limits", group: "Reference", blurb: "What is protected, and what is not." },
  { slug: "proofs", title: "Proofs", group: "Reference", blurb: "Every requirement row, resolved." },
  { slug: "changelog", title: "Changelog", group: "Reference", blurb: "What shipped, newest first." },
];
export const GROUPS = ["Start", "Concepts", "Architecture", "Integrations", "Reference"];
export const hrefOf = (slug: string) => (slug === "overview" ? "/docs" : `/docs/${slug}`);

export type Heading = { depth: 2 | 3; text: string; id: string };
import { slugify } from "./slug";
export { slugify };

export function rawDoc(slug: string): string | null {
  if (!DOCS.some((d) => d.slug === slug)) return null;
  try {
    return readFileSync(join(process.cwd(), "content", "docs", `${slug}.md`), "utf8").replaceAll("{{ORIGIN}}", ORIGIN);
  } catch { return null; }
}

export function headingsOf(md: string): Heading[] {
  const out: Heading[] = [];
  let fence = false;
  for (const line of md.split("\n")) {
    if (line.startsWith("```")) fence = !fence;
    if (fence) continue;
    const m = /^(##|###) (.+)$/.exec(line);
    if (m) out.push({ depth: m[1].length as 2 | 3, text: m[2].replace(/[`*]/g, ""), id: slugify(m[2].replace(/[`*]/g, "")) });
  }
  return out;
}

/** Plain text for search and for agents: markup removed, proof chips turned into "label (url)". */
export function plainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, (b) => b.replace(/```\w*.*\n?/g, ""))
    .replace(/:proof\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/^:::.*$/gm, "")
    .replace(/[>#*`|]/g, " ")
    .replace(/\[!\w+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export type SearchEntry = { slug: string; href: string; title: string; group: string; headings: string[]; text: string };
export function searchIndex(): SearchEntry[] {
  return DOCS.map((d) => {
    const md = rawDoc(d.slug) ?? "";
    return { slug: d.slug, href: hrefOf(d.slug), title: d.title, group: d.group, headings: headingsOf(md).map((h) => h.text), text: plainText(md).slice(0, 4000) };
  });
}
