// Plain-words summary for a paid Check, written by Rhizo inference. Input is our own finding titles only
// (token names and other on-chain text never reach the prompt), output is capped and stripped.
import type { CheckReport } from "./check/index.ts";
import { chat } from "../llm/rhizo.ts";

export async function summarize(r: CheckReport): Promise<{ text: string; model: string; cost_tx?: string } | null> {
  const lines = r.findings.map((f) => `${f.points >= 0 ? "+" : ""}${f.points} ${f.title}`).join("\n");
  try {
    const out = await chat("desk", [
      { role: "system", content: "You are the analyst at Bunker, a post-quantum security desk. An AI agent is about to pay or hold funds and bought this check. Write exactly two complete sentences, 25 to 45 words in total, plain words, no markdown, no lists. Sentence 1: what the worst finding lets someone do to the buyer's money, and why a quantum computer makes it worse. Sentence 2: the single most useful fix." },
      { role: "user", content: `Target kind: ${r.kind}. Grade ${r.grade}.\nFindings:\n${lines}` },
    ], { maxTokens: 220, timeoutMs: 25_000 });
    const text = out.content.replace(/[*_#`]/g, "").replace(/\s+/g, " ").slice(0, 400);
    return text ? { text, model: out.model, cost_tx: out.payment?.tx } : null;
  } catch (e) {
    console.warn("[summary] skipped:", (e as Error).message.slice(0, 120));
    return null;
  }
}
