// Signs a ceremony request off the main thread (CSP: worker-src 'self'). Posts a stage message before each algorithm.
import { signBody, signReview, type Stage } from "@/lib/ceremony/sign";

export type SignIn = { id: number; seed: Uint8Array; request_hash: string; body: Uint8Array; decision: "approve" | "deny"; evm?: boolean };

self.onmessage = (e: MessageEvent<SignIn>) => {
  const { id, seed, request_hash, body, decision, evm } = e.data;
  const w = self as unknown as Worker;
  try {
    const on = (stage: Stage) => w.postMessage({ id, stage });
    const frame = evm ? signReview(seed, { request_hash, body_hex: Array.from(body, (b) => b.toString(16).padStart(2, "0")).join("") }, decision, on) : signBody(seed, { request_hash }, body, decision, on);
    w.postMessage({ id, ok: true, frame });
  } catch (err) {
    w.postMessage({ id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
