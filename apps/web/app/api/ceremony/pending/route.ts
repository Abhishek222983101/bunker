// P6.7: PENDING Bloxchain requests on a vault, for the /ceremony "Review a pending request" picker (operator; views are permissioned).
import { connection } from "next/server";
import { bearer } from "@/lib/server/auth";
import { json, problem } from "@/lib/server/http";
import { pendingOnVault } from "@/lib/ceremony/blox";

export async function GET(req: Request) {
  await connection();
  if (!bearer(req, "OPERATOR_TOKEN")) return problem(401, "unauthorized", "operator token required");
  const v = new URL(req.url).searchParams.get("vault") ?? "bunker";
  if (v !== "bunker" && v !== "client") return problem(422, "invalid", "vault must be bunker or client");
  try {
    const r = await pendingOnVault(v);
    return json({ vault: r.vault, pending: r.pending.map((p) => ({ tx_id: p.txId, to: p.recipient, amount_usdc: p.amountMicro ? Number(p.amountMicro) / 1e6 : undefined, release_time: p.releaseTime })) });
  } catch (e) {
    return problem(500, "pending_failed", e instanceof Error ? e.message : "could not read the vault");
  }
}
