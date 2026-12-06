// HCS anchoring. One chunk (≤ 1,024 B) per message: hashes + a URL to the full envelope, never the full PQ signatures.
import { TopicMessageSubmitTransaction, TopicId, type Client } from "@hiero-ledger/sdk";
import type { Envelope } from "@bunker/core";
import { sha256Hex } from "@bunker/core";

export type Anchor = {
  v: 1;
  t: string;          // envelope kind or message type, e.g. "threat"
  h: string;          // payload sha384 (hex)
  k: string;          // signer key_id
  s: string;          // sha256 of the ML-DSA-65 signature (binds this message to the exact signature)
  u?: string;         // URL of the full envelope + payload
  l?: number;         // threat level, when relevant
  d?: true;           // drill
  x?: Record<string, string | number | boolean>; // small extras (target, grade, tx ids)
};

export const MAX_HCS_BYTES = 1024;

export function anchorOf(env: Envelope, extra: { url?: string; level?: number; x?: Anchor["x"] } = {}): Anchor {
  const a: Anchor = {
    v: 1, t: env.kind, h: env.payload_sha384, k: env.key_id,
    s: sha256Hex(env.sigs.ml_dsa_65).slice(0, 32),
  };
  if (extra.url) a.u = extra.url;
  if (extra.level !== undefined) a.l = extra.level;
  if (env.drill) a.d = true;
  if (extra.x) a.x = extra.x;
  return a;
}

export function encodeAnchor(a: Anchor): Uint8Array {
  const bytes = new TextEncoder().encode(JSON.stringify(a));
  if (bytes.length > MAX_HCS_BYTES) throw new Error(`HCS message is ${bytes.length} B; the limit is ${MAX_HCS_BYTES} (one chunk)`);
  return bytes;
}

export type Published = { topicId: string; seq: number; txId: string; consensusAt?: string };

/** Submits one message signed by the poster's client (its key is the topic's submit key). */
export async function publish(client: Client, topicId: string, message: Uint8Array | Anchor): Promise<Published> {
  const bytes = message instanceof Uint8Array ? message : encodeAnchor(message);
  const resp = await new TopicMessageSubmitTransaction().setTopicId(TopicId.fromString(topicId)).setMessage(bytes).execute(client);
  const receipt = await resp.getReceipt(client);
  return { topicId, seq: Number(receipt.topicSequenceNumber ?? 0), txId: resp.transactionId.toString() };
}

export const publishEnvelope = (client: Client, topicId: string, env: Envelope, extra: Parameters<typeof anchorOf>[1] = {}) =>
  publish(client, topicId, anchorOf(env, extra));

/** Decodes a mirror message (base64) back into an anchor, if it is one. */
export function decodeAnchor(base64: string): Anchor | null {
  try {
    const j = JSON.parse(Buffer.from(base64, "base64").toString("utf8"));
    return j && j.v === 1 && typeof j.t === "string" ? (j as Anchor) : null;
  } catch { return null; }
}
