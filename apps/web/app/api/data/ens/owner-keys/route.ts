// Public post-quantum keys of the owner's phone (the pairing), the key set behind `pq.key` on key.<parent>. Public keys only.
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db, kv } from "@bunker/db";
import { PQ_ALG, formatCommitment, keySetCommitment } from "@bunker/ens";
import { json, problem } from "@/lib/server/http";

export async function GET() {
  await connection();
  const [row] = await db().select().from(kv).where(eq(kv.key, "pairing"));
  const p = row?.value as { mldsa_pk: string; slh_pk: string; pq_next: string; key_id: string } | undefined;
  if (!p) return problem(404, "not_paired", "the Bunker Key has not been paired yet");
  return json({
    algorithms: PQ_ALG, key_id: p.key_id,
    keys: [{ generation: 0, status: "current", ml_dsa_65: p.mldsa_pk, slh_dsa_sha2_128s: p.slh_pk, commitment: keySetCommitment(p.mldsa_pk, p.slh_pk) }],
    next: { commitment: formatCommitment(p.pq_next), note: "hash of the next key set; the keys themselves are revealed only at rotation" },
  }, { cache: 60 });
}
