// Which vault/phone a ceremony targets. "real" = the owner's paired phone; "test" = the simulated phone (test seed, small vault) for automated runs.
import { eq } from "drizzle-orm";
import { kv, type Db } from "@bunker/db";
import { readRegistry } from "@bunker/hedera";
import type { Pairing } from "./verify";

export type Profile = "real" | "test";
export type Ctx = { vault: string; sealed1: { id: string; evm: string }; cfo?: string; pairing: Pairing; label: Profile };

export async function loadCtx(db: Db, profile: Profile = "real"): Promise<Ctx> {
  const reg = await readRegistry(db);
  if (profile === "test") {
    const [row] = await db.select().from(kv).where(eq(kv.key, "ceremony.test"));
    if (!row) throw new Error("no test profile: run scripts/demo/ceremony-testvault.ts");
    const t = row.value as { vault: string; sealed1: { id: string; evm: string }; pairing: Pairing };
    return { ...t, cfo: reg.accounts.cfo?.id, label: "test" };
  }
  const [pr] = await db.select().from(kv).where(eq(kv.key, "pairing"));
  const vault = reg.accounts.vault?.id;
  const s1 = reg.accounts["sealed-1"];
  if (!pr || !vault || !s1?.evm) throw new Error("no vault or pairing yet: run scripts/setup/hedera-vault.ts");
  return { vault, sealed1: { id: s1.id, evm: s1.evm }, cfo: reg.accounts.cfo?.id, pairing: pr.value as Pairing, label: "real" };
}
