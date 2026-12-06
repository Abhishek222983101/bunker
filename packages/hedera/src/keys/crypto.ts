// AES-256-GCM envelope for private keys at rest: base64(iv(12) ‖ ct ‖ tag(16)). Master key = KEY_ENCRYPTION_KEY (32 B, base64).
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function masterKey(b64 = process.env.KEY_ENCRYPTION_KEY): Buffer {
  if (!b64) throw new Error("KEY_ENCRYPTION_KEY is not set");
  const k = Buffer.from(b64, "base64");
  if (k.length !== 32) throw new Error("KEY_ENCRYPTION_KEY must decode to 32 bytes");
  return k;
}

export function encryptSecret(plain: Uint8Array, aad: string, keyB64?: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", masterKey(keyB64), iv, { authTagLength: 16 });
  c.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, ct, c.getAuthTag()]).toString("base64");
}

export function decryptSecret(blob: string, aad: string, keyB64?: string): Uint8Array {
  const raw = Buffer.from(blob, "base64");
  if (raw.length < 29) throw new Error("ciphertext too short");
  const d = createDecipheriv("aes-256-gcm", masterKey(keyB64), raw.subarray(0, 12), { authTagLength: 16 });
  d.setAAD(Buffer.from(aad));
  d.setAuthTag(raw.subarray(raw.length - 16));
  return new Uint8Array(Buffer.concat([d.update(raw.subarray(12, raw.length - 16)), d.final()]));
}
