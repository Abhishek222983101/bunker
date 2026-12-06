// What the guard does at L3 (mode B): load the owner's pre-signed, encrypted lockdown blob from kv and have the relayer broadcast it.
// The vault rejects a stale or invalid signature; this script (like the guard) never builds or signs anything.
// Usage: broadcast-presigned.ts [bunker|client]
import "../lib/env.ts";
import { eq } from "drizzle-orm";
import { kv } from "@bunker/db";
import { decryptSecret } from "@bunker/hedera";
import { broadcastLockdown, decodeBlob, type FleetKey } from "../../packages/bloxchain/src/index.ts";
import { db } from "./lib/store.ts";
import { note, setup } from "./lib/common.ts";

const s = await setup((process.argv[2] ?? "client") as FleetKey);
const [row] = await db.select().from(kv).where(eq(kv.key, `blox.lockdown.presigned.${s.vault.toLowerCase()}`));
if (!row) throw new Error("no pre-signed lockdown stored: run presign-lockdown.ts first");
const v = row.value as { enc: string };
const blob = decodeBlob(Buffer.from(decryptSecret(v.enc, `bunker/blox-lockdown/${s.vault.toLowerCase()}`)).toString("utf8"));
const r = await broadcastLockdown(s.c, blob, s.broadcaster);
await note(s.vault, "lockdown.stored-blob.guard", r.guard.hash, "success", r.guard.status!, { drill: true, from: "kv blox.lockdown.presigned" });
await note(s.vault, "lockdown.stored-blob.role", r.role.hash, "success", r.role.status!, { drill: true });
