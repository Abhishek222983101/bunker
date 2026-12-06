// Calls the derive worker; falls back to the main thread if workers are unavailable.
import { buildPairing, benchSigning, type BenchResult } from "./pairing";
import type { Pairing } from "@/lib/ur/pairing";

let worker: Worker | null | undefined;
let seq = 0;
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    const w = new Worker(new URL("./derive.worker.ts", import.meta.url));
    w.onmessage = (e: MessageEvent<{ id: number; ok: boolean; result?: unknown; error?: string }>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.ok) p.resolve(e.data.result);
      else p.reject(new Error(e.data.error));
    };
    w.onerror = () => {
      worker = null; // fall back from now on
      for (const [, p] of pending) p.reject(new Error("worker failed"));
      pending.clear();
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

async function call<T>(op: "pairing" | "bench", seed: Uint8Array, fallback: () => T): Promise<T> {
  const w = getWorker();
  if (w) {
    try {
      return await new Promise<T>((resolve, reject) => {
        const id = ++seq;
        pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
        w.postMessage({ id, op, seed: seed.slice() });
      });
    } catch {
      /* fall through to the main thread */
    }
  }
  await new Promise((r) => setTimeout(r, 30)); // let the spinner paint
  return fallback();
}

export const derivePairing = (seed: Uint8Array) => call<Pairing>("pairing", seed, () => buildPairing(seed));
export const runBenchmark = (seed: Uint8Array) => call<BenchResult>("bench", seed, () => benchSigning(seed));
