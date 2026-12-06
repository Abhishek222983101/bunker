// The market behaviour of the watch agent as graph node bodies (trigger `market:*`): discover the bazaar, grade the payee
// accounts into the leaderboard, and make one budgeted purchase from an allow-listed seller (PE.6).
import { desc } from "drizzle-orm";
import { kv, type Db } from "@bunker/db";
import type { AgentSpec, Proposal } from "../runtime/types.ts";
import { buy, candidates, purchaseProposal, valueCheck } from "./buy.ts";
import { discover, leads, type Listing } from "./discover.ts";
import { buildLeaderboard } from "./leaderboard.ts";

const found = new Map<string, Listing[]>();

async function boughtRecently(db: Db): Promise<boolean> {
  const rows = await db.select().from(kv).orderBy(desc(kv.createdAt)).limit(200);
  return rows.some((r) => r.key.startsWith("market.purchase.") && (r.value as { ok?: boolean; at?: string }).ok === true && Date.now() - Date.parse((r.value as { at: string }).at) < 23 * 3600_000);
}

export const marketSpec: AgentSpec = {
  agent: "watch",
  async observe(ctx) {
    const listings = [...(await discover()), ...(await leads(ctx.db))];
    found.set(ctx.runId, listings);
    return { observation: { listings: listings.length, payees: new Set(listings.map((l) => l.payTo)).size }, log: [`observe: ${listings.length} bazaar listings`] };
  },
  async reason(ctx, st) {
    const listings = found.get(ctx.runId) ?? [];
    const cands = await candidates(ctx.db, "watch", listings);
    let proposal: Proposal = { action: "grade_bazaar", reason: `${listings.length} listings; no allow-listed seller to buy from` };
    let spend = 0n;
    if (cands.length && !(await boughtRecently(ctx.db))) {
      const c = cands[0]!;
      const d = await valueCheck(ctx.db, "watch", c, st.memory.recentScores);
      spend += d.spend;
      proposal = d.buy ? purchaseProposal(c, d) : { action: "grade_bazaar", reason: `skipped ${c.label}: ${d.why}` };
    }
    return { proposal, spend: spend.toString(), log: [`reason: ${proposal.action}`] };
  },
  async act(ctx, s) {
    const listings = found.get(ctx.runId) ?? [];
    try {
      const purchase = s.proposal?.action === "buy_data" ? await buy(ctx.db, "watch", s.proposal) : null;
      const board = await buildLeaderboard(ctx.db, listings);
      return { result: { purchase, leaderboard: { rows: board.rows.length, f: board.fCount, hcs: board.hcs ?? null } }, spend: purchase?.ok ? purchase.amount! : "0", log: [`act: ${purchase ? (purchase.ok ? `bought ${purchase.tx}` : `purchase failed: ${purchase.error}`) : "no purchase"}, ${board.rows.length} accounts graded`] };
    } finally { found.delete(ctx.runId); }
  },
};
