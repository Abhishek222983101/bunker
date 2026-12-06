// RFC 8785 (JCS) canonical JSON + SHA-384/SHA-256 helpers. Every signed payload hashes this form.
import canonicalizeLib from "canonicalize";
import { sha384, sha256 } from "@noble/hashes/sha2.js";
import { utf8, toHex } from "../bytes.ts";

const jcs = canonicalizeLib as unknown as (v: unknown) => string | undefined;

export function canonical(value: unknown): string {
  const s = jcs(JSON.parse(JSON.stringify(value, (_k, v) => (typeof v === "bigint" ? v.toString() : v))));
  if (s === undefined) throw new Error("value is not JSON-serialisable");
  return s;
}
export const sha384Bytes = (value: unknown): Uint8Array => sha384(utf8(canonical(value)));
export const sha384Hex = (value: unknown): string => toHex(sha384Bytes(value));
export const sha256Hex = (data: Uint8Array | string): string =>
  toHex(sha256(typeof data === "string" ? utf8(data) : data));
