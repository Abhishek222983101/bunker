// P3.1 dry run: fetch every feed (no conditional headers, nothing saved), rules-only classify, print new items.
import "../lib/env.ts";
import { db } from "@bunker/db";
import { watch } from "@bunker/agents";
const { fresh, runs } = await watch.pollFeeds(db(), watch.FEEDS, { conditional: false });
console.table(runs);
const { out } = await watch.classify(fresh, { llm: false });
for (const c of out.sort((a, b) => b.severity - a.severity).slice(0, 25)) console.log(`sev ${c.severity} ${c.source.padEnd(16)} ${c.publishedAt?.toISOString().slice(0, 10) ?? "-"} ${c.title.slice(0, 100)}`);
console.log(`${fresh.length} new items`, await watch.pollMarket());
