// The two ceremony wire formats (ARCH §3.5, §12.4). Pure functions, no Node APIs: the phone and the server share this file.
//  1. Request  (laptop -> phone): one QR, JSON, <= 1 KB.
//  2. Response (phone -> laptop): compact binary frame carried in a bc-ur `bytes` fountain (about 11.3 KB).
import { fromB64, fromHex, toB64, toHex, concat, sha256Hex, equalBytes } from "@bunker/core";

export const REQUEST_KINDS = ["exit.commit", "proposal", "blox.review"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

export type CeremonyRequest = {
  v: 1;
  id: string;
  kind: RequestKind;
  chain: "hedera-testnet" | "base-sepolia";
  /** hedera: the frozen unsigned Transaction bytes (hex). blox.review: the 32-byte EIP-712 digest (hex). */
  body_hex: string;
  /** Untrusted text from the laptop. The phone never shows it as fact; it shows what it decoded itself. */
  summary: string;
  request_hash: string;
  /** Unix ms after which the request is dead (the transaction's validity window). */
  exp: number;
  /** blox.review only: what the digest is for, shown as unverifiable context. */
  review?: { op: "approve" | "cancel"; vault: string; tx_id: string; to?: string; amount?: string; bound: boolean };
};

export const MAX_REQUEST_QR_BYTES = 1024;

export const requestHashOf = (r: Pick<CeremonyRequest, "v" | "id" | "kind" | "chain" | "body_hex" | "exp">): string =>
  sha256Hex(`${r.v}|${r.id}|${r.kind}|${r.chain}|${r.body_hex}|${r.exp}`);

export function encodeRequest(r: CeremonyRequest): string {
  const s = JSON.stringify(r);
  if (new TextEncoder().encode(s).length > MAX_REQUEST_QR_BYTES) throw new Error("request exceeds the single-QR budget");
  return s;
}

export class RequestError extends Error {}

export function decodeRequest(text: string): CeremonyRequest {
  let o: Partial<CeremonyRequest>;
  try { o = JSON.parse(text.trim()); } catch { throw new RequestError("This is not a Bunker request."); }
  if (!o || o.v !== 1 || typeof o.id !== "string" || !REQUEST_KINDS.includes(o.kind as RequestKind) || typeof o.body_hex !== "string"
    || typeof o.exp !== "number" || typeof o.request_hash !== "string" || typeof o.summary !== "string" || !/^[0-9a-f]*$/i.test(o.body_hex)) {
    throw new RequestError("This is not a valid Bunker request.");
  }
  const r = o as CeremonyRequest;
  if (requestHashOf(r) !== r.request_hash) throw new RequestError("The request hash does not match its contents. Refused.");
  return r;
}

export type Decision = "approve" | "deny";

/** What the phone sends back. Frame: "BKR1" | decision(1) | created_at ms (8, BE) | request_hash (32) | sig (n<=255 bytes, len-prefixed) | mldsa (u16 len) | slh (u16 len). */
export type CeremonyResponse = {
  decision: Decision;
  createdAt: number;
  requestHash: string;
  /** secp256k1: 64 B r||s over keccak256(body) for hedera; 65 B r||s||v over the digest for blox.review. */
  secpSig: Uint8Array;
  mldsaSig: Uint8Array;
  slhSig: Uint8Array;
};

const MAGIC = new TextEncoder().encode("BKR1");
const u16 = (n: number) => new Uint8Array([n >> 8, n & 255]);

export function encodeResponse(r: CeremonyResponse): Uint8Array {
  const t = new Uint8Array(8);
  new DataView(t.buffer).setBigUint64(0, BigInt(r.createdAt));
  return concat(MAGIC, new Uint8Array([r.decision === "approve" ? 1 : 0]), t, fromHex(r.requestHash),
    new Uint8Array([r.secpSig.length]), r.secpSig, u16(r.mldsaSig.length), r.mldsaSig, u16(r.slhSig.length), r.slhSig);
}

export function decodeResponse(b: Uint8Array): CeremonyResponse {
  if (b.length < 4 + 1 + 8 + 32 + 1 || !equalBytes(b.subarray(0, 4), MAGIC)) throw new RequestError("not a Bunker response");
  let p = 4;
  const decision: Decision = b[p++] === 1 ? "approve" : "deny";
  const createdAt = Number(new DataView(b.buffer, b.byteOffset + p, 8).getBigUint64(0)); p += 8;
  const requestHash = toHex(b.subarray(p, p + 32)); p += 32;
  const take = (len: number) => { if (p + len > b.length) throw new RequestError("truncated response"); const s = b.slice(p, p + len); p += len; return s; };
  const secpSig = take(b[p++]!);
  const ml = (b[p]! << 8) | b[p + 1]!; p += 2; const mldsaSig = take(ml);
  const sl = (b[p]! << 8) | b[p + 1]!; p += 2; const slhSig = take(sl);
  return { decision, createdAt, requestHash, secpSig, mldsaSig, slhSig };
}

/** The attested payload (ARCH §9.8): what both PQ signatures cover. The server recomputes body_sha384 itself. */
export type CeremonyAttestation = { request_hash: string; decision: Decision; body_sha384: string };

export const b64 = { enc: toB64, dec: fromB64 };
