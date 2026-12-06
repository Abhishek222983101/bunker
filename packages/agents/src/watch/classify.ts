// Classification (P3.2): Rhizo inference over ≤ 5 items per batch, zod-validated, one repair retry, then rules-only.
import { readFileSync } from "node:fs";
import { z } from "zod";
import { chat, MODELS } from "../llm/rhizo.ts";
import { TOPIC, type FeedItem } from "./feeds.ts";

export const PROMPT_VERSION = "watch-classify v1";
const PROMPT = readFileSync(new URL("../../prompts/watch-classify.md", import.meta.url), "utf8").replace(/<!--[\s\S]*?-->/, "").trim();

export const Verdict = z.object({
  id: z.number().int(),
  relevant: z.boolean(),
  severity: z.number().int().min(0).max(3),
  family: z.enum(["hardware", "algorithm", "standard", "advisory", "market", "other"]).catch("other"),
  why: z.string().max(400).transform((s) => s.slice(0, 140)),
});
export type Verdict = z.infer<typeof Verdict>;
export type Classified = FeedItem & { severity: number; relevance: number; family: string; why: string; by: "llm" | "rules"; paymentTx?: string };

const esc = (s: string) => s.replace(/</g, "‹").replace(/>/g, "›");
export const itemBlock = (i: FeedItem, id: number) => `<item id="${id}">\nsource: ${i.source}${i.official ? " (official)" : ""}\ntitle: ${esc(i.title)}\ntext: ${esc(i.summary).slice(0, 2000)}\n</item>`;

/** Deterministic fallback, also the floor when the LLM is down. */
export function rulesVerdict(i: FeedItem): Omit<Verdict, "id"> {
  const t = `${i.title} ${i.summary}`;
  const topical = TOPIC.test(t);
  let severity = topical ? 1 : 0;
  if (/joint statement|advisor|deprecat|disallow|migrat\w* (deadline|by 20)|logical qubits|error[- ]corrected|resource estimate|fewer than [\d,]+ (physical )?qubits|(attack|break)s? (on )?(kyber|ml-kem|dilithium|ml-dsa|falcon|sike)/i.test(t)) severity = 2;
  if (/(recover|derive)d? (a |the )?(real )?private key|factor(ed|s) rsa-?2048|rsa-?2048 (is )?(broken|factored)|move (funds|now)/i.test(t)) severity = 3;
  return { relevant: severity > 0, severity, family: /qubit|processor|hardware/i.test(t) ? "hardware" : i.official ? "advisory" : /nist|fips|standard/i.test(t) ? "standard" : "algorithm", why: "rules: keyword match" };
}

function parse(text: string, n: number): Verdict[] | null {
  const m = text.match(/\[[\s\S]*\]/);
  if (!m) return null;
  try {
    const arr = z.array(Verdict).parse((JSON.parse(m[0]) as Record<string, unknown>[]).map((o, k) => ({ ...o, id: Number(o.id ?? k), severity: Math.round(Number(o.severity)), relevant: o.relevant === true || o.relevant === "true" })));
    return arr.length === n ? arr : null;
  } catch { return null; }
}

export async function classify(items: FeedItem[], opts: { llm?: boolean } = {}): Promise<{ out: Classified[]; llm: "ok" | "unavailable" | "off"; payments: string[] }> {
  const payments: string[] = [];
  const out: Classified[] = [];
  let llm: "ok" | "unavailable" | "off" = opts.llm === false ? "off" : "ok";
  for (let b = 0; b < items.length; b += 5) {
    const batch = items.slice(b, b + 5);
    let verdicts: Verdict[] | null = null;
    if (llm === "ok") {
      const user = batch.map((i, k) => itemBlock(i, k)).join("\n\n");
      try {
        const r1 = await chat("watch", [{ role: "system", content: PROMPT }, { role: "user", content: user }], { model: MODELS.json, maxTokens: 1500, timeoutMs: 45_000 });
        if (r1.payment) payments.push(r1.payment.tx);
        verdicts = parse(r1.content, batch.length);
        if (!verdicts) console.warn(`[watch] unparseable (${r1.model}): ${JSON.stringify(r1.content.slice(0, 200))}`);
        if (!verdicts) {
          const r2 = await chat("watch", [{ role: "system", content: PROMPT }, { role: "user", content: user }, { role: "assistant", content: r1.content.slice(0, 1500) }, { role: "user", content: `That was not a valid JSON array of exactly ${batch.length} objects. Reply with only the JSON array.` }], { model: MODELS.json, maxTokens: 1500, timeoutMs: 45_000 });
          if (r2.payment) payments.push(r2.payment.tx);
          verdicts = parse(r2.content, batch.length);
        }
      } catch (e) {
        console.warn("[watch] llm unavailable:", (e as Error).message.slice(0, 120));
        llm = "unavailable";
      }
    }
    batch.forEach((item, k) => {
      const v = verdicts?.find((x) => x.id === k);
      const rules = rulesVerdict(item);
      // The LLM may raise or lower severity, but an official advisory never drops below the rules floor.
      const severity = v ? (item.official ? Math.max(v.severity, rules.severity) : v.severity) : rules.severity;
      out.push({ ...item, severity, relevance: (v ? v.relevant : rules.relevant) ? 1 : 0.2, family: v?.family ?? rules.family, why: v?.why ?? rules.why, by: v ? "llm" : "rules", paymentTx: v ? payments.at(-1) : undefined });
    });
  }
  return { out, llm, payments };
}
