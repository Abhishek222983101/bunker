// Runs the sign worker, falling back to the main thread. Reports each stage with a timestamp.
import { signBody, signReview, type Stage } from "@/lib/ceremony/sign";

export type StageEvent = { stage: Stage; at: number };

export function signOffMainThread(seed: Uint8Array, requestHash: string, body: Uint8Array, decision: "approve" | "deny", onStage: (e: StageEvent) => void, evm = false): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    let w: Worker | null = null;
    try { w = new Worker(new URL("./sign.worker.ts", import.meta.url)); } catch { w = null; }
    if (!w) {
      // Main-thread fallback: yield once so the UI paints before the slow SLH-DSA call.
      setTimeout(() => {
        const on = (stage: Stage) => onStage({ stage, at: performance.now() });
        try { resolve(evm ? signReview(seed, { request_hash: requestHash, body_hex: Array.from(body, (b) => b.toString(16).padStart(2, "0")).join("") }, decision, on) : signBody(seed, { request_hash: requestHash }, body, decision, on)); } catch (e) { reject(e as Error); }
      }, 50);
      return;
    }
    const worker = w;
    worker.onmessage = (e: MessageEvent<{ id: number; stage?: Stage; at?: number; ok?: boolean; frame?: Uint8Array; error?: string }>) => {
      const m = e.data;
      if (m.stage) return onStage({ stage: m.stage, at: performance.now() });
      worker.terminate();
      if (m.ok && m.frame) resolve(m.frame); else reject(new Error(m.error ?? "signing failed"));
    };
    worker.onerror = () => { worker.terminate(); reject(new Error("signing worker failed")); };
    worker.postMessage({ id: 1, seed: seed.slice(), request_hash: requestHash, body: body.slice(), decision, evm });
  });
}
