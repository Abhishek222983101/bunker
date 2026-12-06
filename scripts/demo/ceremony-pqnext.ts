// P6.8: the phone's generation-1 PQ commitment (pairing.pq_next, sha256 over the gen-1 ML-DSA + SLH-DSA public keys)
// must be what key.bunkerdesk.eth publishes as pq.next. Reads ENS Sepolia; no writes. Records the check as an artefact when it matches.
import "../lib/env.ts";
import { eq } from "drizzle-orm";
import { db as makeDb, kv } from "@bunker/db";
import { sepoliaPublic, readText, parseCommitment } from "../../packages/ens/src/index.ts";
import { recordArtefact } from "../lib/proofs.ts";

const [p] = await makeDb().select().from(kv).where(eq(kv.key, "pairing"));
const pairing = p!.value as { pq_next: string; key_id: string };
const name = "key.bunkerdesk.eth";
const pub = sepoliaPublic();
const next = parseCommitment(await readText(pub, name, "pq.next"));
const key = await readText(pub, name, "pq.key");
console.log(`pq.next on ENS : ${next ?? "(not set)"}`);
console.log(`phone gen-1    : ${pairing.pq_next}`);
console.log(`pq.key on ENS  : ${key || "(not set)"}`);
const ok = !!next && next === pairing.pq_next.toLowerCase();
console.log(ok ? "MATCH: the committed next key set is the phone's generation 1" : "MISMATCH or not written yet");
if (ok) await recordArtefact({ name: "ceremony-pq-next-check", kind: "ens", chain: "ens-sepolia", url: `https://sepolia.app.ens.domains/${name}`, note: `P6.8: ENS ${name} pq.next equals the Bunker Key phone's generation-1 commitment (${next!.slice(0, 16)}…)` });
process.exit(ok ? 0 : 1);
