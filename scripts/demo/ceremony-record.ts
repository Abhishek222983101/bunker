// Records the simulated-phone Bloxchain reviews (P6.7) as artefacts and the BLX-H4 proof row. Reads `ceremonies` for the on-chain refs.
import "../lib/env.ts";
import { desc, eq } from "drizzle-orm";
import { ceremonies, db as makeDb } from "@bunker/db";
import { recordArtefact, recordProof } from "../lib/proofs.ts";

const rows = await makeDb().select().from(ceremonies).where(eq(ceremonies.kind, "blox.review")).orderBy(desc(ceremonies.createdAt));
const done = rows.filter((r) => r.status === "onchain" && (r.request as { profile?: string }).profile === "test");
const by = (op: string) => done.find((r) => (r.request as { op: string }).op === op);
const links: Array<{ label: string; url: string; chain: string }> = [];
for (const op of ["cancel", "approve"]) {
  const r = by(op);
  if (!r) continue;
  const refs = r.chainRefs as { tx: string; status: string; links: { tx: string } };
  await recordArtefact({ name: `ceremony-test-blox-${op}`, kind: "tx", chain: "base-sepolia", url: refs.links.tx, id: refs.tx, note: `P6.7 simulated phone (test seed) signed the EIP-712 meta-${op} through the /ceremony flow (ECDSA recovered address = REVIEWER + ML-DSA + SLH-DSA verified); pending request ended ${refs.status}` });
  links.push({ label: `phone meta-${op} (${refs.status})`, url: refs.links.tx, chain: "base-sepolia" });
}
if (links[0]) await recordProof("BLX-H4", { url: links[0].url, chain: "base-sepolia", note: "Review-before-settle: a pending withdrawal cancelled/approved by the Bunker Key phone (REVIEWER role) via the ceremony. Simulated-phone run with a test seed; owner's real-phone pass is the on-camera step. [V10]: the phone cannot verify the digest binds the displayed request, so it shows 'Unverifiable' and approving needs typed confirmation.", links });
console.log(links.map((l) => `${l.label} ${l.url}`).join("\n"));
process.exit(0);
