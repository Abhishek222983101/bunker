// Runs key derivation and the signing benchmark off the main thread (CSP: worker-src 'self').
import { buildPairing, benchSigning } from "./pairing";

export type WorkerIn = { id: number; op: "pairing" | "bench"; seed: Uint8Array };

self.onmessage = (e: MessageEvent<WorkerIn>) => {
  const { id, op, seed } = e.data;
  try {
    const result = op === "pairing" ? buildPairing(seed) : benchSigning(seed);
    (self as unknown as Worker).postMessage({ id, ok: true, result });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
