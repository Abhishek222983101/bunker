// P5: read-only view of the Bloxchain fleet for /fleet and /proofs: vault addresses, who holds which role, and the latest vault events
// with BaseScan links. Public data only (addresses and tx hashes); keys never leave agent_keys.
import { connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { bloxEvents, db, kv } from "@bunker/db";
import { json } from "@/lib/server/http";

const EXPLORER = "https://sepolia.basescan.org";

type Vaults = {
  chainId: number; updated: string; owner: string; broadcaster: string; requester: string; recovery: string; usdc: string;
  official: { factory: string; implementation: string; catalog?: string };
  reviewer: { address: string; temporary: boolean };
  vaults: Record<string, { address: string; name: string; index: string; mintTx?: string }>;
};

export async function GET() {
  await connection();
  const [row] = await db().select().from(kv).where(eq(kv.key, "blox.vaults"));
  const rec = row?.value as Vaults | undefined;
  if (!rec) return json({ network: "base-sepolia", status: "missing" }, { cache: 15 });
  const events = await db().select().from(bloxEvents).orderBy(desc(bloxEvents.id)).limit(60);
  return json({
    network: "base-sepolia", chain_id: rec.chainId, updated: rec.updated,
    official: { ...rec.official, link: `${EXPLORER}/address/${rec.official.factory}` },
    roles: {
      owner: rec.owner, broadcaster: rec.broadcaster, recovery: rec.recovery,
      agent_requester: rec.requester, reviewer: rec.reviewer.address, reviewer_is_temporary: rec.reviewer.temporary,
    },
    vaults: Object.entries(rec.vaults).map(([key, v]) => ({
      key, ...v, label: key === "client" ? `${v.name} (demo)`.replace("(demo) (demo)", "(demo)") : v.name,
      links: { basescan: `${EXPLORER}/address/${v.address}`, ...(v.mintTx ? { mint: `${EXPLORER}/tx/${v.mintTx}` } : {}) },
    })),
    events: events.map((e) => ({
      id: e.id, vault: e.vault, kind: e.kind, status: e.status, inner_status: e.innerStatus, at: e.createdAt,
      drill: (e.details as { drill?: boolean } | null)?.drill === true,
      ...(e.txHash ? { tx: e.txHash, link: `${EXPLORER}/tx/${e.txHash}` } : {}),
    })),
    source: "neon" as const,
  }, { cache: 15 });
}
