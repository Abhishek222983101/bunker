// P5.10 (mode B): the owner signs the lockdown (guard batch at nonce n, role batch at n+1) and the blob is stored ENCRYPTED in kv
// `blox.lockdown.presigned.<vault>` for the guard to broadcast. The signature carries txId 0 in this protocol version, so it does NOT go
// stale when the vault processes other requests; it goes stale only when the owner's nonce advances (any other owner meta-tx) or at the deadline.
// Sign it right before each filmed take. Usage: presign-lockdown.ts [--fleet | bunker | client] [--ttl 14400]
import "../lib/env.ts";
import { eq } from "drizzle-orm";
import { kv } from "@bunker/db";
import { encryptSecret } from "@bunker/hedera";
import { FLEET, encodeBlob, presignLockdown, type FleetKey } from "../../packages/bloxchain/src/index.ts";
import { db } from "./lib/store.ts";
import { setup } from "./lib/common.ts";

const args = process.argv.slice(2);
const ttlSec = Number(args[args.indexOf("--ttl") + 1] || 4 * 3600) || 4 * 3600;
const keys: FleetKey[] = args.includes("--fleet") ? FLEET.map((f) => f.key) : [((args.find((a) => a === "bunker" || a === "client") ?? "client") as FleetKey)];
for (const key of keys) {
  const s = await setup(key);
  const blob = await presignLockdown(s.c, { owner: s.owner, defs: s.defs, requester: s.requester.address, tokens: [s.usdc], ttlSec, drill: true });
  const k = `blox.lockdown.presigned.${s.vault.toLowerCase()}`;
  const value = { enc: encryptSecret(Buffer.from(encodeBlob(blob)), `bunker/blox-lockdown/${s.vault.toLowerCase()}`), vault: s.vault, ownerNonce: blob.ownerNonce, deadline: blob.deadline, signedAt: blob.signedAt, drill: true };
  await db.insert(kv).values({ key: k, value }).onConflictDoUpdate({ target: kv.key, set: { value } });
  console.log(`${key}: presigned (owner nonce ${blob.ownerNonce}, deadline ${new Date(Number(blob.deadline) * 1000).toISOString()}) stored in kv ${k.slice(0, 40)}...`);
}
void eq;
