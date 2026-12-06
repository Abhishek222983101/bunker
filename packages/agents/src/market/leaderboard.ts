// Agent-economy exposure leaderboard (PE.6): the watch agent grades the payee accounts it finds in the bazaar with the
// same deterministic Check we sell, and publishes the ranking (worst first) with an HCS notice when it changes.
import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { kv, type Db } from "@bunker/db";
import { AGENTS, OURS_STATIC, asAgent, publish, readRegistry } from "@bunker/hedera";
import { runCheck } from "../desk/check/index.ts";
import type { Listing } from "./discover.ts";

export type Row = { account: string; services: string[]; grade: string; score: number; headline: string; checkedAt: string };
export type Leaderboard = { at: string; rows: Row[]; fCount: number; hcs?: { topic: string; seq: number } };
export const LEADERBOARD_KEY = "market.leaderboard";
const MAX_ACCOUNTS = 12;

export async function buildLeaderboard(db: Db, listings: Listing[]): Promise<Leaderboard> {
  const reg = await readRegistry(db);
  const ours = new Set<string>([...OURS_STATIC, ...AGENTS.map((a) => reg.accounts[a]?.id).filter((x): x is string => !!x)]);
  const byPayee = new Map<string, string[]>();
  for (const l of listings) {
    if (ours.has(l.payTo)) continue;
    byPayee.set(l.payTo, [...(byPayee.get(l.payTo) ?? []), new URL(l.resource).host]);
  }
  const rows: Row[] = [];
  for (const [account, hosts] of [...byPayee].slice(0, MAX_ACCOUNTS)) {
    try {
      const r = await runCheck(account);
      rows.push({ account, services: [...new Set(hosts)].slice(0, 3), grade: r.grade, score: r.score, headline: r.headline.slice(0, 160), checkedAt: r.as_of });
    } catch (e) { console.warn(`[leaderboard] ${account}: ${(e as Error).message.slice(0, 80)}`); }
  }
  rows.sort((a, b) => a.score - b.score);
  const board: Leaderboard = { at: new Date().toISOString(), rows, fCount: rows.filter((r) => r.grade === "F").length };
  const hash = createHash("sha256").update(JSON.stringify(rows.map((r) => [r.account, r.grade]))).digest("hex").slice(0, 16);
  const [prev] = await db.select().from(kv).where(eq(kv.key, LEADERBOARD_KEY));
  const prevBoard = prev?.value as (Leaderboard & { hash?: string }) | undefined;
  if (prevBoard?.hash === hash) {
    board.hcs = prevBoard.hcs;
  } else if (rows.length) {
    const topic = reg.topics.threat?.id;
    if (topic) {
      const watch = await asAgent("watch", db);
      try {
        const msg = { v: 1, t: "leaderboard", h: hash, x: { n: rows.length, f: board.fCount, worst: rows[0]!.account }, u: `${process.env.APP_URL ?? ""}/api/data/agents/leaderboard` };
        const pub = await publish(watch.client, topic, new TextEncoder().encode(JSON.stringify(msg)));
        board.hcs = { topic: pub.topicId, seq: pub.seq };
      } finally { watch.client.close(); }
    }
  }
  const value = { ...board, hash };
  await db.insert(kv).values({ key: LEADERBOARD_KEY, value }).onConflictDoUpdate({ target: kv.key, set: { value } });
  return board;
}
