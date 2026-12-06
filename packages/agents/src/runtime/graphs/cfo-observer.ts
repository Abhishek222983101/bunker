// Placeholder CFO graph so /agents shows four live graphs. Lane C replaces it with registerAgent(cfoSpec) built from
// makeAgentGraph's AgentSpec shape. This one observes only: it can never propose a transfer.
import { desc, eq } from "drizzle-orm";
import { threatLevels } from "@bunker/db";
import type { AgentSpec } from "../types.ts";

export const cfoObserverSpec: AgentSpec = {
  agent: "cfo",
  async observe(ctx) {
    const [lvl] = await ctx.db.select().from(threatLevels).where(eq(threatLevels.drill, false)).orderBy(desc(threatLevels.createdAt)).limit(1);
    return { observation: { level: lvl?.level ?? null, hcsSeq: lvl?.hcsSeq ?? null }, log: [`observe: threat level ${lvl?.level ?? "n/a"}`] };
  },
  async reason(_ctx, s) {
    return { proposal: null, log: [`reason: level ${s.observation.level}; the committed schedule decides, the CFO only watches (observer graph)`] };
  },
  async act() { return {}; },
};
