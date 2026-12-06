"use client";

// B0.4 spike: laptop webcam (or a captured window, e.g. scrcpy) -> zxing-wasm -> bc-ur fountain decode -> pairing JSON.
import { useCallback, useEffect, useRef, useState } from "react";
import { makeScanDecoder, bytesToJson, type ScanState } from "@/lib/ur";
import { pairingSchema } from "@/lib/ur/pairing-schema";
import { Check, Copy } from "lucide-react";

type ReadBarcodes = typeof import("zxing-wasm/reader").readBarcodes;
const SCAN_MS = 1000 / 15;

export default function ScanSpike() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const decoderRef = useRef(makeScanDecoder());
  const startRef = useRef(0);
  const busyRef = useRef(false);
  const readRef = useRef<ReadBarcodes | null>(null);

  const [scan, setScan] = useState<ScanState | null>(null);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [json, setJson] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const stop = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setRunning(false);
  }, []);
  useEffect(() => stop, [stop]);

  const tick = useCallback(async () => {
    const v = videoRef.current, c = canvasRef.current, read = readRef.current;
    if (busyRef.current || !v || !c || !read || v.videoWidth === 0) return;
    busyRef.current = true;
    try {
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(v, 0, 0);
      const results = await read(ctx.getImageData(0, 0, c.width, c.height), { formats: ["QRCode"], tryHarder: false, maxNumberOfSymbols: 1 });
      for (const r of results) {
        if (!r.isValid || !r.text) continue;
        const st = decoderRef.current.receive(r.text);
        setScan(st);
        if (st.complete) {
          const bytes = decoderRef.current.result();
          if (bytes) {
            setElapsed(Math.round(performance.now() - startRef.current));
            try {
              const parsed = bytesToJson(bytes);
              const ok = pairingSchema.safeParse(parsed);
              if (!ok.success) setError("Decoded, but it is not a valid pairing: " + ok.error.issues[0]?.message);
              setJson(parsed);
            } catch {
              setError("Decoded bytes are not JSON.");
            }
            stop();
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      busyRef.current = false;
    }
  }, [stop]);

  const begin = useCallback(
    async (source: "camera" | "window") => {
      setError(null); setJson(null); setSaved(null); setElapsed(null); setScan(null);
      decoderRef.current = makeScanDecoder();
      try {
        if (!readRef.current) {
          const z = await import("zxing-wasm/reader");
          // Serve the wasm from our own origin (copied to public/zxing/); no CDN.
          z.prepareZXingModule({
            overrides: { locateFile: (p: string, prefix: string) => (p.endsWith(".wasm") ? `/zxing/${p}` : prefix + p) },
            fireImmediately: true,
          });
          readRef.current = z.readBarcodes;
        }
        const stream =
          source === "camera"
            ? await navigator.mediaDevices.getUserMedia({ video: { width: 1280, facingMode: "environment" }, audio: false })
            : await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        streamRef.current = stream;
        stream.getVideoTracks()[0]?.addEventListener("ended", stop);
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play();
        startRef.current = performance.now();
        setRunning(true);
        timerRef.current = window.setInterval(() => void tick(), SCAN_MS);
      } catch (e) {
        stop();
        setError(
          e instanceof DOMException && e.name === "NotAllowedError"
            ? "Camera or screen access was denied. Allow it in the browser, or capture the scrcpy window instead."
            : e instanceof Error ? e.message : String(e),
        );
      }
    },
    [stop, tick],
  );

  const save = useCallback(async () => {
    setSaved(null);
    try {
      const res = await fetch("/api/ceremony/pair", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify(json),
      });
      const body = await res.json().catch(() => ({}));
      setSaved(res.ok ? `Saved. key_id ${body.key_id}, reviewer ${body.evm_reviewer}` : `Not saved (${res.status}): ${body.error ?? "error"}`);
    } catch {
      setSaved("Not saved: network error.");
    }
  }, [json, token]);

  const pct = Math.round((scan?.progress ?? 0) * 100);
  const btn = "h-11 rounded-[10px] px-4 text-[15px] font-medium";

  return (
    <main className="mx-auto max-w-[720px] px-5 py-8 text-[#09090b]">
      <h1 className="text-3xl font-medium tracking-tight">Scan the phone</h1>
      <p className="mt-2 text-[#5f6068]">
        Open the Bunker Key on the phone, tap Show pairing code, and hold it to this camera. Spike for build step B0.4.
      </p>

      <div className="mt-6 overflow-hidden rounded-[10px] border border-black/10 bg-[#f4f4f5]">
        <video ref={videoRef} muted playsInline className="block aspect-video w-full object-contain" />
      </div>
      <canvas ref={canvasRef} className="hidden" />

      <div className="mt-4 flex flex-wrap gap-3">
        {!running ? (
          <>
            <button className={`${btn} bg-[#1d3cff] text-white hover:bg-[#1630d6]`} onClick={() => begin("camera")}>Start camera</button>
            <button className={`${btn} border border-black/15 bg-white`} onClick={() => begin("window")}>Capture a window</button>
          </>
        ) : (
          <button className={`${btn} border border-black/15 bg-white`} onClick={stop}>Stop</button>
        )}
      </div>

      <div className="mt-6" role="status" aria-live="polite">
        <div className="flex justify-between text-sm text-[#5f6068]">
          <span>{scan ? `${scan.received} of ${scan.expected} fragments seen` : running ? "Looking for a code" : "Idle"}</span>
          <span className="font-mono">{pct}%{elapsed != null ? ` in ${(elapsed / 1000).toFixed(1)} s` : ""}</span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-black/10" aria-hidden>
          <div className="h-2 rounded-full bg-[#1d3cff]" style={{ width: `${pct}%` }} />
        </div>
        {running && !scan && <p className="mt-2 text-sm text-[#5f6068]">Move the phone closer and raise its brightness.</p>}
      </div>

      {error && <p role="alert" className="mt-4 text-[15px] text-[#c2261b]">{error}</p>}

      {json != null && (
        <section className="mt-8">
          <h2 className="text-xl font-medium">Decoded pairing</h2>
          <pre className="mt-3 max-h-80 overflow-auto rounded-[10px] border border-black/10 bg-[#fafafa] p-4 font-mono text-xs leading-relaxed">{JSON.stringify(json, null, 2)}</pre>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              aria-live="polite"
              className={`${btn} inline-flex items-center gap-2 border shadow-sm transition-colors duration-150 active:scale-[0.98] ${copied ? "border-[#0f7b4b] bg-[#0f7b4b]/10 text-[#0f7b4b]" : "border-black/20 bg-white text-[#09090b] hover:border-[#1d3cff] hover:bg-[#1d3cff]/5"}`}
              onClick={() =>
                navigator.clipboard.writeText(JSON.stringify(json)).then(
                  () => { setCopied(true); setSaved("Copied. Now run on the laptop: pnpm pair:save"); setTimeout(() => setCopied(false), 2500); },
                  () => setSaved("Copy blocked by the browser"),
                )
              }
            >
              {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
              {copied ? "Copied" : "Copy pairing"}
            </button>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Operator token"
              autoComplete="off"
              aria-label="Operator token"
              className="h-11 flex-1 rounded-[10px] border border-black/15 px-3 text-[15px]"
            />
            <button className={`${btn} bg-[#1d3cff] text-white hover:bg-[#1630d6] disabled:opacity-45`} disabled={!token || !!error} onClick={save}>
              Save pairing
            </button>
          </div>
          {saved && <p className="mt-3 text-sm" role="status">{saved}</p>}
        </section>
      )}
    </main>
  );
}
