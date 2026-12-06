// Guard agent graph: deterministic, NO LLM (an attacker cannot talk it into anything). It watches for a pending vault
// release request (kv `vault.release.request`, written by the ceremony lane) and only proposes it; a human signature is
// required to continue (interrupt, PE.5). On approval it records the authorisation in kv `vault.release.approved.<id>`
// for the ceremony/schedule code to consume. The guard never picks a destination: the committed exits are fixed by the ceremony.
import { desc, eq } from "drizzle-orm";
import { kv, threatLevels } from "@bunker/db";
import type { AgentSpec } from "../types.ts";

type Verifier = (payload: unknown, requestId: string | undefined) => boolean | Promise<boolean>;
/** Default: the payload must say it was verified by the ceremony route and carry a signature. The ceremony lane installs the strict check. */
let verifier: Verifier = (p) => { const o = p as { verified?: boolean; signature?: string; by?: string } | null; return !!o && o.verified === true && typeof o.signature === "string" && o.signature.length > 0 && o.by === "owner-phone"; };
export const setApprovalVerifier = (v: Verifier) => { verifier = v; };

export const REQUEST_KEY = "vault.release.request";
export type ReleaseRequest = { id: string; status: "pending" | "approved" | "refused"; reason?: string; drill?: boolean };

export const guardSpec: AgentSpec = {
  agent: "guard",
  async observe(ctx) {
    const [[req], [lvl]] = await Promise.all([
      ctx.db.select().from(kv).where(eq(kv.key, REQUEST_KEY)),
      ctx.db.select().from(threatLevels).where(eq(threatLevels.drill, false)).orderBy(desc(threatLevels.createdAt)).limit(1),
    ]);
    const r = req?.value as ReleaseRequest | undefined;
    return { observation: { level: lvl?.level ?? null, request: r && r.status === "pending" ? r : null }, log: [`observe: level ${lvl?.level ?? "n/a"}, ${r?.status === "pending" ? "release request pending" : "no request"}`] };
  },
  async reason(_ctx, s) {
    const r = s.observation.request as ReleaseRequest | null;
    if (!r) return { proposal: null, log: ["reason: nothing to guard"] };
    return { proposal: { action: "vault_release", reason: r.reason ?? "release requested", params: { requestId: r.id, drill: r.drill === true } }, log: ["reason: release requires a human signature"] };
  },
  async act(ctx, s) {
    const id = String(s.proposal?.params?.requestId);
    const value = { requestId: id, approvedBy: s.approval?.by ?? null, at: s.approval?.at ?? null, drill: s.proposal?.params?.drill === true };
    await ctx.db.insert(kv).values({ key: `vault.release.approved.${id}`, value }).onConflictDoUpdate({ target: kv.key, set: { value } });
    await ctx.db.insert(kv).values({ key: REQUEST_KEY, value: { id, status: "approved" } satisfies ReleaseRequest }).onConflictDoUpdate({ target: kv.key, set: { value: { id, status: "approved" } } });
    return { result: value, log: ["act: release authorised, handed to the ceremony"] };
  },
  approval: {
    required: (p) => p.action === "vault_release",
    verify: (payload, p) => verifier(payload, p.params?.requestId as string | undefined),
  },
};
