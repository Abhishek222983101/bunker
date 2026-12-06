// P1.7 — our Hedera footprint: agent accounts (live balances from the mirror) and HCS topics, with explorer links.
import { connection } from "next/server";
import { db } from "@bunker/db";
import { readRegistry } from "@bunker/hedera/registry";
import { mirror, tokenBalance } from "@bunker/hedera/mirror";
import { AGENTS, TOPICS, TOPIC_POSTER, USDC, hashscan } from "@bunker/hedera/constants";
import { json } from "@/lib/server/http";

export async function GET() {
  await connection();
  const reg = await readRegistry(db());
  const accounts = await Promise.all(
    AGENTS.map(async (agent) => {
      const a = reg.accounts[agent];
      if (!a) return { agent, status: "missing" as const };
      const live = await mirror().account(a.id).catch(() => null);
      return {
        agent,
        id: a.id,
        evm: a.evm ?? null,
        hbar_tinybars: live ? BigInt(live.balance.balance) : null,
        usdc_micro: live ? tokenBalance(live, USDC.id) : null,
        key_type: live?.key?._type ?? null,
        links: { hashscan: hashscan.account(a.id) },
        source: "mirror" as const,
      };
    }),
  );
  const topics = await Promise.all(
    TOPICS.map(async (name) => {
      const t = reg.topics[name];
      if (!t) return { name, status: "missing" as const };
      const seq = await mirror().latestTopicSeq(t.id).catch(() => null);
      return { name, id: t.id, poster: TOPIC_POSTER[name], last_seq: seq, links: { hashscan: hashscan.topic(t.id) } };
    }),
  );
  return json({ network: "hedera:testnet", books_open_at: reg.booksOpenAt ?? null, accounts, topics, as_of: new Date().toISOString() }, { cache: 15 });
}
