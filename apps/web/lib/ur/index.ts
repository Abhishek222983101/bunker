// Shared bc-ur helpers: the phone (UREncoder) and the laptop (URDecoder) both use these.
// UR type `bytes`, payload = CBOR byte string. Parts are shown uppercase in QR (alphanumeric mode).
import { UR, UREncoder, URDecoder } from "@ngraveio/bc-ur";

export const FRAGMENT_DEFAULT = 400;
export const FRAGMENT_FALLBACK = 250;
export const QR_FPS = 8;

const enc = new TextEncoder();
const dec = new TextDecoder();

const toBuf = (b: Uint8Array) => Buffer.from(b.buffer, b.byteOffset, b.byteLength);

export function makeEncoder(payload: Uint8Array, maxFragmentLength = FRAGMENT_DEFAULT): UREncoder {
  return new UREncoder(UR.fromBuffer(toBuf(payload)), maxFragmentLength);
}

/** Endless fountain: call nextPart() forever; the first `fragmentsLength` parts are the plain fragments. */
export function makePartSource(payload: Uint8Array, maxFragmentLength = FRAGMENT_DEFAULT) {
  const e = makeEncoder(payload, maxFragmentLength);
  return { fragments: e.fragmentsLength, next: () => e.nextPart() };
}

export type ScanState = { progress: number; complete: boolean; error?: string; received: number; expected: number };

/** Feed scanned QR strings; case-insensitive. result() is non-null once complete. */
export function makeScanDecoder() {
  const d = new URDecoder();
  const state = (): ScanState => ({
    progress: d.isComplete() ? 1 : d.estimatedPercentComplete(),
    complete: d.isComplete() && d.isSuccess(),
    error: d.isError() ? d.resultError() : undefined,
    received: d.receivedPartIndexes().length,
    expected: d.expectedPartCount(),
  });
  return {
    receive(part: string): ScanState {
      const p = part.trim().toLowerCase();
      if (p.startsWith("ur:")) {
        try {
          d.receivePart(p);
        } catch (e) {
          return { ...state(), error: e instanceof Error ? e.message : String(e) };
        }
      }
      return state();
    },
    result(): Uint8Array | null {
      if (!d.isComplete() || !d.isSuccess()) return null;
      const b = d.resultUR().decodeCBOR();
      return new Uint8Array(b.buffer, b.byteOffset, b.byteLength).slice();
    },
  };
}

export const jsonToBytes = (v: unknown): Uint8Array => enc.encode(JSON.stringify(v));
export const bytesToJson = <T = unknown>(b: Uint8Array): T => JSON.parse(dec.decode(b)) as T;
