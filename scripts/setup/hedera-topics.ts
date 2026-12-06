// P1.4 — five HCS topics. submitKey = the posting agent's key; adminKey = guard (so submit keys can follow a rotation).
// Idempotent. Ends by opening the books: everything before this timestamp is "seed".
import "../lib/env.ts";
import { TopicCreateTransaction } from "@hiero-ledger/sdk";
import { db as makeDb } from "@bunker/db";
import { TOPICS, TOPIC_POSTER, asAgent, readRegistry, writeRegistry, hashscan, publish } from "@bunker/hedera";
import { setEnv } from "../lib/env.ts";

const db = makeDb();
const guard = await asAgent("guard", db);
const reg = await readRegistry(db);

for (const name of TOPICS) {
  if (reg.topics[name]) { console.log(`= ${name.padEnd(9)} ${reg.topics[name]!.id} (exists)`); continue; }
  const poster = await asAgent(TOPIC_POSTER[name], db);
  const tx = await new TopicCreateTransaction()
    .setTopicMemo(`bunker:${name}:v1`)
    .setAdminKey(guard.key.publicKey)
    .setSubmitKey(poster.key.publicKey)
    .freezeWith(poster.client);
  const signed = poster.agent === "guard" ? tx : await tx.sign(guard.key);
  const resp = await signed.execute(poster.client);
  const topicId = (await resp.getReceipt(poster.client)).topicId!.toString();
  await writeRegistry(db, (r) => ({ ...r, topics: { ...r.topics, [name]: { id: topicId, createdTx: resp.transactionId.toString() } } }));
  setEnv({ [`TOPIC_${name.toUpperCase()}`]: topicId });
  // First message proves the submit key works (and shows on HashScan).
  const m = await publish(poster.client, topicId, { v: 1, t: "hello", h: "", k: "", s: "", x: { topic: name, poster: poster.agent } });
  console.log(`+ ${name.padEnd(9)} ${topicId}  seq ${m.seq}  ${hashscan.topic(topicId)}`);
  poster.client.close();
}

const now = new Date();
const after = await readRegistry(db);
if (!after.booksOpenAt) {
  const booksOpenAt = `${Math.floor(now.getTime() / 1000)}.000000000`;
  await writeRegistry(db, (r) => ({ ...r, booksOpenAt }));
  console.log(`books open at ${booksOpenAt} (${now.toISOString()}); earlier activity is seed`);
}
guard.client.close();
