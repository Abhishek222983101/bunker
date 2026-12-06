// pq.alg / pq.key / pq.next value formats (DRAFT-ENSIP-PQ-SUCCESSION §Records) and the succession check (§Verification, steps 6-10).
// The commitment function is the repo's `pqCommitment` (sha256 over ML-DSA-65 pk || SLH-DSA-128s pk), the same hash the phone
// committed in `pq_next`. The draft's node-bound preimage is a follow-up (see lane notes).
import { fromB64, pqCommitment } from "@bunker/core";

export const PQ_ALG = "ml-dsa-65+slh-dsa-sha2-128s";

const HASH = /^sha256:([0-9a-f]{64})$/;

export const formatCommitment = (hex: string): string => `sha256:${hex.toLowerCase()}`;

export function parseCommitment(value: string): string | null {
  const m = HASH.exec(value);
  return m ? m[1]! : null;
}

/** `pq.key` = `sha256:<hex>` optionally followed by `;url=<https url>`. */
export function parsePqKey(value: string): { hash: string; url?: string } | null {
  const [h, ...rest] = value.split(";");
  const hash = parseCommitment(h ?? "");
  if (!hash) return null;
  const u = rest.find((p) => p.startsWith("url="))?.slice(4);
  return { hash, ...(u?.startsWith("https://") ? { url: u } : {}) };
}

export const formatPqKey = (hex: string, url?: string): string => `${formatCommitment(hex)}${url ? `;url=${url}` : ""}`;

export const keySetCommitment = (mldsaPkB64: string, slhPkB64: string): string => pqCommitment(fromB64(mldsaPkB64), fromB64(slhPkB64));

export type TextEvent = { key: string; value: string };

export type SuccessionVerdict =
  | { ok: true; kind: "genesis"; note: string }
  | { ok: true; kind: "anchored"; note: string }
  | { ok: false; reason: string };

/**
 * Walks the ordered text-change history of one resolver (oldest first) and checks that every `pq.key` that replaced an earlier
 * one hashes to the `pq.next` in effect just before it. A `pq.key` with no earlier non-empty `pq.next` is the genesis set.
 */
export function verifySuccession(events: TextEvent[]): SuccessionVerdict {
  let next: string | null = null;
  let current: string | null = null;
  let anchored = 0;
  for (const e of events) {
    if (e.key === "pq.next") next = parseCommitment(e.value);
    if (e.key !== "pq.key") continue;
    const hash = parsePqKey(e.value)?.hash;
    if (!hash) return { ok: false, reason: `malformed pq.key ${e.value}` };
    if (hash === current) continue;
    if (next === null) { if (current !== null) return { ok: false, reason: "pq.key changed with no earlier pq.next commitment" }; }
    else if (hash !== next) return { ok: false, reason: `succession broken: pq.key ${hash.slice(0, 12)} is not the committed pq.next ${next.slice(0, 12)}` };
    else anchored += 1;
    current = hash;
  }
  if (current === null) return { ok: false, reason: "no pq.key history" };
  return anchored > 0
    ? { ok: true, kind: "anchored", note: `${anchored} succession step(s) match the earlier pq.next` }
    : { ok: true, kind: "genesis", note: "genesis key set (trust on first use)" };
}
