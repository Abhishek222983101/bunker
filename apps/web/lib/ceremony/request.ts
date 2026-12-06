// Server: build a ceremony request (P6.2) and persist it. The ScheduleCreate is paid by desk (D35).
import { eq } from "drizzle-orm";
import { ulid } from "ulid";
import { ceremonies, db as makeDb, type Db } from "@bunker/db";
import { asAgent } from "@bunker/hedera";
import { loadCtx, type Ctx, type Profile } from "./profile";
import { toHex } from "@bunker/core";
import { buildTransferSchedule, type AcctRef } from "../../../../packages/hedera/src/schedule/index.ts";
import { encodeRequest, requestHashOf, type CeremonyRequest, type RequestKind } from "./payload";
import { formatHbar } from "./decode";

export type NewRequest = {
  kind: Exclude<RequestKind, "blox.review">;
  /** tinybars; default 1 HBAR for a test exit */
  amountTinybar?: bigint;
  memo?: string;
  /** proposals: destination account id (default: cfo) */
  to?: string;
  drill?: boolean;
  profile?: Profile;
  /** agent thread to resume after a verified submit (PE.5) */
  threadId?: string;
  /** Judge sandbox (lane J): an explicit vault/pairing context instead of the owner's; rows and the summary are labelled JUDGE SANDBOX. */
  judge?: { session: string; ctx: Ctx };
};

export type CreatedRequest = { id: string; qr: string; request: CeremonyRequest; bytes: number };

export async function createRequest(spec: NewRequest, database: Db = makeDb()): Promise<CreatedRequest> {
  const ctx = spec.judge?.ctx ?? await loadCtx(database, spec.profile ?? "real");
  const vault = ctx.vault;
  const desk = await asAgent("desk", database);
  try {
    const amount = spec.amountTinybar ?? 100_000_000n;
    let to: AcctRef;
    let toLabel: string;
    if (spec.kind === "exit.commit") {
      to = { evm: ctx.sealed1.evm };
      toLabel = "sealed-1";
    } else {
      const dest = spec.to ?? ctx.cfo;
      if (!dest) throw new Error("no proposal destination");
      to = { id: dest };
      toLabel = dest;
    }
    const memo = spec.memo ?? (spec.kind === "exit.commit" ? "EXIT-1" : "PROPOSAL");
    const frozen = buildTransferSchedule({ payer: desk.accountId, from: vault, to, hbarTinybar: amount, memo }, desk.client);
    const id = ulid();
    const base = { v: 1 as const, id, kind: spec.kind, chain: "hedera-testnet" as const, body_hex: toHex(frozen.bytes), exp: frozen.validUntil.getTime() };
    const request: CeremonyRequest = {
      ...base,
      summary: `${spec.judge ? "JUDGE SANDBOX: " : ""}Move ${formatHbar(amount)} HBAR from vault ${vault} to ${toLabel} (${memo})`.slice(0, 160),
      request_hash: requestHashOf(base),
    };
    const qr = encodeRequest(request);
    await database.insert(ceremonies).values({
      id, kind: spec.kind, request: { ...request, memo, vault, toLabel, amount: amount.toString(), drill: spec.drill ?? undefined, profile: ctx.label, threadId: spec.threadId, ...(spec.judge ? { judge: true, judgeSession: spec.judge.session } : {}) },
      requestHash: request.request_hash, status: "shown", expiresAt: frozen.validUntil,
    });
    return { id, qr, request, bytes: qr.length };
  } finally {
    desk.client.close();
  }
}

export async function getCeremony(id: string, database: Db = makeDb()) {
  const [row] = await database.select().from(ceremonies).where(eq(ceremonies.id, id));
  if (!row) return null;
  if ((row.status === "shown" || row.status === "requested") && row.expiresAt && row.expiresAt.getTime() < Date.now()) {
    await database.update(ceremonies).set({ status: "expired" }).where(eq(ceremonies.id, id));
    return { ...row, status: "expired" };
  }
  return row;
}
