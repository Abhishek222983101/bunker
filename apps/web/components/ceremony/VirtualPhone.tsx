"use client";
// SIMULATION: a virtual Bunker Key in the browser. Throwaway keys, the same signing + verification code as the real phone and server,
// the same request -> sign -> animated QR -> verify flow. Nothing is ever sent to a chain or to any server.
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, FlaskConical, Loader2, X } from "lucide-react";
import { toHex } from "@bunker/core";
import { makePartSource, makeScanDecoder, FRAGMENT_DEFAULT } from "@/lib/ur";
import { decodeRequest, decodeResponse, encodeRequest, requestHashOf, type CeremonyRequest } from "@/lib/ceremony/payload";
import { signBody, type Stage } from "@/lib/ceremony/sign";
import { verifyResponse, type Verified } from "@/lib/ceremony/verify";
import { buildPairing } from "@/app/key/lib/pairing";
import type { Pairing } from "@/lib/ur/pairing";
import { CornerPanel } from "./Frame";
import "./ceremony-ui.css";

type Phase = "idle" | "keys" | "request" | "scanning" | "review" | "signing" | "show" | "verifying" | "done";
const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));

export function VirtualPhone() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [tamper, setTamper] = useState(false);
  const [stages, setStages] = useState<Record<string, number>>({});
  const [verified, setVerified] = useState<Verified | null>(null);
  const [progress, setProgress] = useState({ got: 0, total: 0, pct: 0 });
  const [err, setErr] = useState<string | null>(null);
  const [frameInfo, setFrameInfo] = useState({ n: 0, total: 0, bytes: 0 });
  const reqQr = useRef<HTMLCanvasElement>(null);
  const outQr = useRef<HTMLCanvasElement>(null);
  const st = useRef<{ seed: Uint8Array; pairing: Pairing; req: CeremonyRequest; body: Uint8Array; text: string } | null>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const raf = useRef(0);
  const t0 = useRef(0);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; cancelAnimationFrame(raf.current); }; }, []);

  const reset = () => { setPhase("idle"); setVerified(null); setStages({}); setErr(null); setProgress({ got: 0, total: 0, pct: 0 }); };

  const start = useCallback(async () => {
    setErr(null); setVerified(null); setStages({});
    setPhase("keys");
    await tick(60);
    try {
      const seed = crypto.getRandomValues(new Uint8Array(32)); // throwaway, never stored, never leaves this tab
      const pairing = buildPairing(seed);
      const body = new TextEncoder().encode(`SIMULATION: move 1 HBAR to sealed-1 ${toHex(crypto.getRandomValues(new Uint8Array(8)))}`);
      const base = { v: 1 as const, id: `sim-${Date.now().toString(36)}`, kind: "exit.commit" as const, chain: "hedera-testnet" as const, body_hex: toHex(body), exp: Date.now() + 180_000 };
      const req: CeremonyRequest = { ...base, summary: "SIMULATION. 1 HBAR to sealed-1. Nothing is sent to a chain.", request_hash: requestHashOf(base) };
      const text = encodeRequest(req);
      st.current = { seed, pairing, req, body, text };
      if (!alive.current) return;
      setPhase("request");
      await tick(60);
      if (reqQr.current) await QRCode.toCanvas(reqQr.current, text, { errorCorrectionLevel: "L", margin: 3, width: 560 });
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setPhase("idle"); }
  }, []);

  const scan = useCallback(async () => {
    setPhase("scanning");
    await tick(1100);
    try { if (st.current) decodeRequest(st.current.text); } catch (e) { setErr(String(e)); return; }
    if (alive.current) setPhase("review");
  }, []);

  const approve = useCallback(async () => {
    const s = st.current;
    if (!s) return;
    setPhase("signing"); setStages({});
    await tick(80);
    const t = performance.now();
    let frame: Uint8Array;
    try {
      frame = signBody(s.seed, s.req, s.body, "approve", (g: Stage) => setStages((x) => ({ ...x, [g]: Math.round(performance.now() - t) })));
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setPhase("idle"); return; }
    if (tamper) { frame = frame.slice(); frame[frame.length - 40] ^= 0x01; } // one flipped bit inside the SLH-DSA signature
    if (!alive.current) return;
    setPhase("show");
    await tick(60);
    // The phone shows the animated QR; the laptop reads it. Here the laptop "reads" the same fountain directly, no camera.
    const src = makePartSource(frame, FRAGMENT_DEFAULT);
    const dec = makeScanDecoder();
    setFrameInfo({ n: 0, total: src.fragments, bytes: frame.length });
    let n = 0;
    const loop = async () => {
      if (!alive.current) return;
      const part = src.next();
      n++;
      if (outQr.current) await QRCode.toCanvas(outQr.current, part.toUpperCase(), { errorCorrectionLevel: "L", margin: 3, width: 560 });
      const stt = dec.receive(part);
      setProgress({ got: stt.received, total: stt.expected, pct: Math.round(stt.progress * 100) });
      setFrameInfo({ n, total: src.fragments, bytes: frame.length });
      if (stt.complete) {
        setPhase("verifying");
        await tick(700);
        try {
          const bytes = dec.result()!;
          const r = decodeResponse(bytes);
          setVerified(verifyResponse(r, { requestHash: s.req.request_hash, bodyBytes: s.body, pairing: s.pairing }));
        } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
        setPhase("done");
        window.dispatchEvent(new CustomEvent("bunker:step-done"));
        return;
      }
      window.setTimeout(loop, 1000 / 8);
    };
    void loop();
  }, [tamper]);

  // press and hold (0.8 s), same as the real phone
  const holdStart = () => {
    if (t0.current) return;
    t0.current = performance.now();
    const f = () => { const p = Math.min(1, (performance.now() - t0.current) / 800); if (fill.current) fill.current.style.width = `${p * 100}%`; if (p >= 1) { t0.current = 0; void approve(); return; } raf.current = requestAnimationFrame(f); };
    raf.current = requestAnimationFrame(f);
  };
  const holdEnd = () => { cancelAnimationFrame(raf.current); t0.current = 0; if (fill.current) fill.current.style.width = "0"; };

  const sigRows = [["ECDSA secp256k1", "64 B", "ecdsa"], ["ML-DSA-65", "3,309 B", "mldsa"], ["SLH-DSA-128s", "7,856 B", "slh"]] as const;
  const sigDone = (k: string) => (k === "ecdsa" ? !!stages.mldsa : k === "mldsa" ? !!stages.slh : !!stages.done);
  const vstate = (k: "ecdsa" | "mldsa" | "slh") => (!verified ? (phase === "verifying" ? "run" : "idle") : verified[k] ? "ok" : "bad");

  return (
    <CornerPanel className="cx-sim" data-testid="virtual-phone">
      <div className="cx-sim-banner"><FlaskConical size={16} aria-hidden /><b>SIMULATION</b> A virtual phone in this tab, with throwaway keys made just now. It runs the real signing and verification code. It never talks to a chain.</div>

      <div className="cx-sim-grid">
        <div className="cx-sim-col">
          <h3>1. Laptop</h3>
          {phase === "idle" || phase === "keys" ? (
            <div style={{ display: "grid", gap: 14 }}>
              <p className="cer-small" style={{ fontSize: 16, lineHeight: "24px" }}>Press start. The laptop makes a request and shows it as a QR. The virtual phone will approve it.</p>
              <button className="cer-btn cer-primary" style={{ minHeight: 56, fontSize: 17 }} onClick={start} disabled={phase === "keys"} data-testid="sim-start">{phase === "keys" ? <><Loader2 size={18} className="cer-spin" aria-hidden /> Making throwaway keys</> : "Start the simulation"}</button>
              <label className="cer-small" style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={tamper} onChange={(e) => setTamper(e.target.checked)} data-testid="sim-tamper" /> Flip one bit in the signature (watch verification catch it)</label>
              {err && <p className="cer-err">{err}</p>}
            </div>
          ) : (
            <>
              <div className="cx-sim-qr"><canvas ref={reqQr} aria-label="Simulated request QR" /></div>
              <div className="cx-sim-fb"><span>Request QR, real format, {st.current ? new TextEncoder().encode(st.current.text).length : 0} B</span><span>{st.current?.req.request_hash.slice(0, 16)}…</span></div>
            </>
          )}
        </div>

        <div>
          <div className="cx-phone" data-testid="sim-phone">
            <div className="cx-phone-screen">
              <div className="bar"><span>Bunker Key</span><span>airplane mode</span></div>
              {(phase === "idle" || phase === "keys") && <><h4>Waiting</h4><p>Start the simulation on the laptop.</p></>}
              {phase === "request" && <><h4>Bunker Key</h4><p>Paired with this laptop ✓</p><button className="cx-pbtn" data-pulse="1" onClick={scan} data-testid="sim-scan" style={{ border: 0, cursor: "pointer", fontFamily: "inherit" }}>Scan a request</button><p>Tap it, then point at the laptop.</p></>}
              {phase === "scanning" && <><h4>Scanning</h4><div className="cx-pcam"><i className="a" /><i className="b" /><span style={{ color: "#fff", fontSize: 13 }}>reading the laptop code…</span></div></>}
              {phase === "review" && <><h4>Approve this exit?</h4><div className="cx-pamt">1<small>HBAR</small></div><p>to your sealed account 1</p><p className="cx-mono" style={{ fontSize: 11 }}>simulated, nothing real</p>
                <button className="cx-hold" onPointerDown={holdStart} onPointerUp={holdEnd} onPointerLeave={holdEnd} onPointerCancel={holdEnd} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); void approve(); } }} data-testid="sim-hold"><i className="fill" ref={fill} /><span>Hold to approve</span></button></>}
              {phase === "signing" && <><h4>Signing</h4>{sigRows.map(([n, sz, k]) => <p key={k} style={{ display: "flex", justifyContent: "space-between", color: "var(--ink)" }}><span>{sigDone(k) ? "✓" : stages[k] != null ? "…" : "·"} {n}</span><span className="cx-mono">{sz}</span></p>)}</>}
              {(phase === "show" || phase === "verifying" || phase === "done") && <><h4>Signed ✓</h4><div className="cx-sim-qr" style={{ padding: 6 }}><canvas ref={outQr} aria-label="Simulated signature QR, animated" style={{ maxWidth: 190 }} /></div><p className="cx-mono" style={{ fontSize: 11 }}>frame {frameInfo.n} of ~{frameInfo.total} · {frameInfo.bytes.toLocaleString("en-US")} B</p></>}
            </div>
          </div>
        </div>

        <div className="cx-sim-col">
          <h3>2. Laptop verifies</h3>
          {(phase === "show" || phase === "verifying") && <p className="cer-small" style={{ fontSize: 15, marginBottom: 10 }} data-testid="sim-progress">Reading the phone: {progress.got} of {progress.total} fragments ({progress.pct}%)</p>}
          <ul className="cx-vsig" data-testid="sim-sigs">
            {([["ECDSA secp256k1", "64 B, what Hedera accepts", "ecdsa"], ["ML-DSA-65", "3,309 B, post-quantum", "mldsa"], ["SLH-DSA-128s", "7,856 B, post-quantum", "slh"]] as const).map(([n, m, k]) => {
              const s = vstate(k);
              return <li key={k} data-s={s}><span>{s === "ok" ? <Check size={20} color="#0f7b4b" aria-hidden /> : s === "bad" ? <X size={20} color="#c2261b" aria-hidden /> : s === "run" ? <Loader2 size={18} className="cer-spin" aria-hidden /> : <span style={{ opacity: 0.3 }}>○</span>}</span><span className="nm">{n}<span className="sz">{m}</span></span><span className="r" style={{ color: s === "ok" ? "#0f7b4b" : s === "bad" ? "#c2261b" : "inherit" }}>{s === "ok" ? "VERIFIED" : s === "bad" ? "MISMATCH" : s === "run" ? "checking" : ""}</span></li>;
            })}
          </ul>
          {phase === "done" && verified && (
            <div className="cer-result" data-tone={verified.ok ? "good" : "risk"} style={{ marginTop: 14 }} role="status" data-testid="sim-result">
              <h3 className="cer-h3" style={{ color: verified.ok ? "var(--good)" : "var(--risk)" }}>{verified.ok ? "All three signatures verified" : "Rejected: a signature does not verify"}</h3>
              <p className="cer-small" style={{ marginTop: 6, color: "var(--ink)" }}>{verified.ok ? "On the real flow this is where the laptop creates the Hedera schedule (1 of 2 signatures). In the simulation, nothing is submitted." : "On the real flow the laptop stops here and sends nothing to the chain."}</p>
              <button className="cer-btn cer-secondary" style={{ marginTop: 14 }} onClick={reset}>Run it again</button>
            </div>
          )}
          {err && phase === "done" && <p className="cer-err">{err}</p>}
        </div>
      </div>
    </CornerPanel>
  );
}
