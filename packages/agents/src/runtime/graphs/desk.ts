// Desk agent graph. Wakes on a payment to its account (or a timer): refreshes the books through the existing sync and
// classifies the payer as ours/outside. On `timer:pricing` it runs adaptive pricing (PE.8): price follows measured cost.
// Deterministic: the desk's LLM work (Check summaries) stays in the paid route.
import { syncBooks } from "@bunker/hedera";
import { adaptPricing, unitEconomics } from "../../market/pricing.ts";
import { scoreDecisions } from "../../market/scoring.ts";
import type { AgentSpec } from "../types.ts";

export const deskSpec: AgentSpec = {
  agent: "desk",
  async observe(_ctx, s) {
    const events = (s.event.events as unknown[] | undefined) ?? [];
    return { observation: { payments: events.length, trigger: s.trigger }, log: [`observe: ${events.length} payment event(s)`] };
  },
  async reason(ctx, s) {
    if (s.trigger === "timer:pricing" || s.trigger === "pricing:manual") {
      const a = await adaptPricing(ctx.db, { dryRun: true });
      return a
        ? { proposal: { action: "adapt_price", reason: a.reason, params: { service: a.service, from: a.from, to: a.to } }, log: [`reason: ${a.service} ${a.from} → ${a.to}`] }
        : { proposal: null, log: ["reason: every margin is at or above target, no price change"] };
    }
    return { proposal: { action: "sync_books", reason: s.trigger.startsWith("payment") ? "a payment landed on the desk account" : "scheduled books refresh" }, log: ["reason: sync books"] };
  },
  async act(ctx, s) {
    if (s.proposal?.action === "adapt_price") {
      const a = await adaptPricing(ctx.db);
      return { result: a, log: [a ? `act: price ${a.service} ${a.from} → ${a.to}, HCS ${a.hcs?.seq ?? "n/a"}` : "act: no change"] };
    }
    const r = await syncBooks(ctx.db);
    const scored = await scoreDecisions(ctx.db, async (svc) => { const l = (await unitEconomics(ctx.db)).lines.find((x) => x.id === svc); return l ? l.margin : null; });
    return { result: { ...r, scored }, log: [`act: ${r.lines} new ledger lines, ${scored} decision(s) scored`] };
  },
};
