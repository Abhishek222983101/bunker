// Records P1 artefacts from the registry (idempotent).
import "../lib/env.ts";
import { db as makeDb } from "@bunker/db";
import { AGENTS, TOPICS, readRegistry, hashscan } from "@bunker/hedera";
import { recordArtefact } from "../lib/proofs.ts";

const reg = await readRegistry(makeDb());
for (const a of AGENTS) {
  const acc = reg.accounts[a]!;
  await recordArtefact({ name: `hedera:${a}`, kind: "account", chain: "hedera-testnet", id: acc.id, url: hashscan.account(acc.id), note: `ECDSA + EVM alias ${acc.evm}; USDC associated` });
}
for (const t of TOPICS) {
  const top = reg.topics[t]!;
  await recordArtefact({ name: `hcs:${t}`, kind: "topic", chain: "hedera-testnet", id: top.id, url: hashscan.topic(top.id), note: "submit key = posting agent; admin key = guard" });
}
for (const tx of reg.seedTxs ?? []) await recordArtefact({ name: `seed:${tx.split("@")[0]}:${tx.split("@")[1]}`, kind: "tx", chain: "hedera-testnet", id: tx, url: hashscan.tx(tx), note: "labelled seed from an owner source (before books open)" });
const [schedule, fire, payerRule] = process.argv.slice(2);
if (schedule) await recordArtefact({ name: "spike:phone-signed-schedule", kind: "schedule", chain: "hedera-testnet", id: schedule, url: hashscan.schedule(schedule), note: "P1.6: phone-style ECDSA signature on a frozen ScheduleCreate body; pending until guard ScheduleSign; 60-day expiry accepted" });
if (fire) await recordArtefact({ name: "spike:guard-fires-schedule", kind: "tx", chain: "hedera-testnet", id: fire, url: hashscan.tx(fire), note: "P1.6: guard ScheduleSign → executed" });
if (payerRule) await recordArtefact({ name: "spike:payer-signature-counts", kind: "schedule", chain: "hedera-testnet", id: payerRule, url: hashscan.schedule(payerRule), note: "P1.6: guard as ScheduleCreate payer executes at once → payer must be outside the vault KeyList" });
console.log("recorded");
