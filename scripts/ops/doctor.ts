// P1.5 — `pnpm doctor`: the whole on-chain footprint in one command, read from the mirror (source of truth).
import "../lib/env.ts";
import { db as makeDb } from "@bunker/db";
import { AGENTS, TOPICS, TOPIC_POSTER, USDC, KeyStore, mirror, readRegistry, hashscan, reconcileStatuses } from "@bunker/hedera";

const db = makeDb();
const reg = await readRegistry(db);
const store = new KeyStore(db);
const ok = (b: boolean) => (b ? "✓" : "✗");
let problems = 0;

console.log("\nBunker doctor · Hedera testnet\n");
console.log("ACCOUNT  ID              HBAR       USDC     KEY              USDC  STORED-KEY  ");
const livePubs: Record<string, string> = {};
for (const agent of AGENTS) {
  const id = reg.accounts[agent]?.id;
  if (!id) { console.log(`${agent.padEnd(8)} (missing)`); problems++; continue; }
  const a = await mirror().account(id);
  const usdc = a?.balance.tokens.find((t) => t.token_id === USDC.id);
  const live = a?.key?.key ?? "";
  livePubs[agent] = live;
  const { activeId } = reconcileStatuses(await store.list(agent), live);
  const good = !!a && !!usdc && activeId !== null;
  if (!good) problems++;
  console.log(
    `${agent.padEnd(8)} ${id.padEnd(15)} ${((a?.balance.balance ?? 0) / 1e8).toFixed(2).padStart(8)}  ${((usdc?.balance ?? 0) / 1e6).toFixed(2).padStart(8)}  ${(a?.key?._type ?? "?").padEnd(16)} ${ok(!!usdc).padEnd(5)} ${ok(activeId !== null)}`,
  );
}

console.log("\nTOPIC      ID              SEQ   SUBMIT-KEY=AGENT  ADMIN=GUARD");
for (const name of TOPICS) {
  const id = reg.topics[name]?.id;
  if (!id) { console.log(`${name.padEnd(10)} (missing)`); problems++; continue; }
  const [t, seq] = await Promise.all([mirror().topic(id), mirror().latestTopicSeq(id)]);
  const submitOk = t?.submit_key?.key === livePubs[TOPIC_POSTER[name]];
  const adminOk = t?.admin_key?.key === livePubs.guard;
  if (!submitOk || !adminOk) problems++;
  console.log(`${name.padEnd(10)} ${id.padEnd(15)} ${String(seq).padStart(4)}   ${ok(submitOk)} ${TOPIC_POSTER[name].padEnd(13)}  ${ok(adminOk)}`);
}

console.log(`\nBooks open at: ${reg.booksOpenAt ?? "not set"}`);
console.log(`Explorer: ${AGENTS.map((a) => reg.accounts[a] && hashscan.account(reg.accounts[a]!.id)).filter(Boolean)[0]} …`);
console.log(problems ? `\n${problems} problem(s) found.` : "\nAll green.");
process.exit(problems ? 1 : 0);
