"use client";

// /ceremony: the laptop half of an offline approval (P6.2, P6.5). Request QR out, animated signature QR in, server verifies and submits.
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, ExternalLink } from "lucide-react";
import { makeScanDecoder, type ScanState } from "@/lib/ur";
import "./ceremony.css";
import { PageHeader } from "@/components/kit";

type ReadBarcodes = typeof import("zxing-wasm/reader").readBarcodes;
type Req = { id: string; qr: string; bytes: number; exp: number; summary: string; request_hash: string; kind: string };
type Sigs = { ok: boolean; ecdsa: boolean; mldsa: boolean; slh: boolean; keyId: boolean; sizes: { ecdsa: number; mldsa: number; slh: number }; reasons: string[] };
type Result =
  | { ok: true; scheduleId: string; blox?: { status: string; op: string }; txId: string; links: { schedule: string; tx: string; hcs?: string }; pending: boolean; verified: Sigs }
  | { ok: false; status: string; error: string; verified?: Sigs };
type Fired = { executed: boolean; executedAt?: string; links: { schedule: string; fireTx: string } };

const SCAN_MS = 1000 / 15;
const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const clock = () => new Date().toLocaleTimeString("en-GB", { hour12: false });
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const hashBlocks = (h: string) => h.slice(0, 24).replace(/(.{8})/g, "$1 ").trim();

export default function Ceremony() {
  const [token, setToken] = useState("");
  const [kind, setKind] = useState<"exit.commit" | "proposal" | "blox.review">("exit.commit");
  const [op, setOp] = useState<"approve" | "cancel">("cancel");
  const [amount, setAmount] = useState("1");
  const [target, setTarget] = useState<"new" | "pending">("new");
  const [pending, setPending] = useState<Array<{ tx_id: string; to?: string; amount_usdc?: number }> | null>(null);
  const [txId, setTxId] = useState("");
  const [profile, setProfile] = useState<"real" | "test">("real");
  const [req, setReq] = useState<Req | null>(null);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState<"" | "request" | "submit" | "fire">("");
  const [error, setError] = useState<string | null>(null);
  const [scan, setScan] = useState<ScanState | null>(null);
  const [scanning, setScanning] = useState(false);
  const [stalled, setStalled] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [fired, setFired] = useState<Fired | null>(null);
  const [log, setLog] = useState<Array<{ t: string; m: string }>>([]);
  const [paste, setPaste] = useState("");
  const [copied, setCopied] = useState(false);

  const qrRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const grabRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const decRef = useRef(makeScanDecoder());
  const readRef = useRef<ReadBarcodes | null>(null);
  const busyRef = useRef(false);
  const startRef = useRef(0);
  const lastProgress = useRef(0);
  const reqRef = useRef<Req | null>(null);
  reqRef.current = req;

  const say = useCallback((m: string) => setLog((l) => [{ t: clock(), m }, ...l].slice(0, 40)), []);

  useEffect(() => { setToken(sessionStorage.getItem("bunker.op") ?? ""); }, []);
  useEffect(() => { setNow(Date.now()); const id = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(id); }, []);

  const expired = !!req && now > req.exp;
  const step: 0 | 1 | 2 | 3 = result ? 3 : busy === "submit" ? 2 : req ? 1 : 0;

  // Draw the request QR once per request.
  useEffect(() => {
    if (!req || !qrRef.current) return;
    void QRCode.toCanvas(qrRef.current, req.qr, { errorCorrectionLevel: "L", margin: 4, width: 720, color: { dark: "#000000", light: "#ffffff" } });
  }, [req]);

  const stop = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);
  useEffect(() => stop, [stop]);

  const api = useCallback(async (path: string, body: unknown) => {
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, j };
  }, [token]);

  const loadPending = useCallback(async () => {
    setError(null); setPending(null); setTxId("");
    const res = await fetch("/api/ceremony/pending?vault=bunker", { headers: { authorization: `Bearer ${token}` } }).catch(() => null);
    const j = await res?.json().catch(() => null);
    if (!res?.ok) { setError(res?.status === 401 ? "The operator token was not accepted." : `Could not read the vault${j?.error?.detail ? `: ${j.error.detail}` : "."}`); return; }
    setPending(j.pending);
    if (j.pending[0]) setTxId(j.pending[0].tx_id);
    say(`${j.pending.length} pending request(s) on the Bunker Vault`);
  }, [say, token]);

  const newRequest = useCallback(async () => {
    setError(null); setResult(null); setFired(null); setScan(null); setElapsed(null); setStalled(false);
    stop();
    sessionStorage.setItem("bunker.op", token);
    setBusy("request");
    const r = await api("/api/ceremony/request", { kind, op, ...(kind === "blox.review" && target === "pending" ? { vault: "bunker", tx_id: txId } : {}), amount_hbar: kind === "blox.review" ? undefined : Number(amount) || 1, profile, memo: kind === "exit.commit" ? (profile === "test" ? "EXIT-1-TEST" : "EXIT-1") : "PROPOSAL" }).catch(() => null);
    setBusy("");
    if (!r?.ok) { setError(r?.status === 401 ? "The operator token was not accepted." : `Could not build the request${r?.j?.error?.detail ? `: ${r.j.error.detail}` : "."}`); return; }
    setReq(r.j as Req);
    decRef.current = makeScanDecoder();
    say(`Request ${String(r.j.id).slice(-6)} shown, ${r.j.bytes} B in one code`);
  }, [api, amount, kind, op, profile, say, stop, token, target, txId]);

  const submit = useCallback(async (bytes: Uint8Array) => {
    const cur = reqRef.current;
    if (!cur) return;
    stop();
    setBusy("submit");
    say(`Response read: ${bytes.length.toLocaleString("en-US")} B. Verifying`);
    const r = await api("/api/ceremony/submit", { id: cur.id, frame_b64: b64(bytes) }).catch(() => null);
    setBusy("");
    if (!r) { setResult({ ok: false, status: "failed", error: "Network error while submitting." }); return; }
    const j = r.j as Result;
    setResult(j);
    if (j.ok) say(`Schedule ${j.scheduleId} pending: phone signed`);
    else say(`Stopped: ${j.error}`);
  }, [api, say, stop]);

  const feed = useCallback((text: string) => {
    const st = decRef.current.receive(text);
    setScan(st);
    lastProgress.current = performance.now();
    setStalled(false);
    if (st.complete) {
      const bytes = decRef.current.result();
      if (bytes) { setElapsed(Math.round(performance.now() - startRef.current)); void submit(bytes); }
    }
  }, [submit]);

  const tick = useCallback(async () => {
    const v = videoRef.current, c = grabRef.current, read = readRef.current;
    if (performance.now() - lastProgress.current > 5000) setStalled(true);
    if (busyRef.current || !v || !c || !read || v.videoWidth === 0) return;
    busyRef.current = true;
    try {
      c.width = v.videoWidth; c.height = v.videoHeight;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(v, 0, 0);
      const out = await read(ctx.getImageData(0, 0, c.width, c.height), { formats: ["QRCode"], tryHarder: false, maxNumberOfSymbols: 1 });
      for (const r of out) if (r.isValid && r.text) feed(r.text);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { busyRef.current = false; }
  }, [feed]);

  const begin = useCallback(async (source: "camera" | "window") => {
    setError(null); setScan(null); setElapsed(null); setStalled(false);
    decRef.current = makeScanDecoder();
    try {
      if (!readRef.current) {
        const z = await import("zxing-wasm/reader");
        z.prepareZXingModule({ overrides: { locateFile: (p: string, prefix: string) => (p.endsWith(".wasm") ? `/zxing/${p}` : prefix + p) }, fireImmediately: true });
        readRef.current = z.readBarcodes;
      }
      const stream = source === "camera"
        ? await navigator.mediaDevices.getUserMedia({ video: { width: 1280 }, audio: false })
        : await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      streamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", stop);
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      startRef.current = performance.now();
      lastProgress.current = performance.now();
      setScanning(true);
      say(source === "camera" ? "Camera on, waiting for the phone" : "Window capture on, waiting for the phone");
      timerRef.current = window.setInterval(() => void tick(), SCAN_MS);
    } catch (e) {
      stop();
      setError(e instanceof DOMException && e.name === "NotAllowedError"
        ? "Camera or screen access was denied. Allow it in the browser, capture the phone window, or paste the response text below."
        : e instanceof DOMException && e.name === "NotFoundError" ? "No camera on this laptop. Use Capture a window with the phone mirrored, or paste the text below."
        : e instanceof Error ? e.message : String(e));
    }
  }, [say, stop, tick]);

  const fire = useCallback(async () => {
    if (!result?.ok) return;
    setBusy("fire");
    const r = await api("/api/ceremony/fire", { which: result.scheduleId }).catch(() => null);
    setBusy("");
    if (!r?.ok) { setError(`Could not fire: ${r?.j?.error?.detail ?? "network error"}`); return; }
    setFired(r.j as Fired);
    say(r.j.executed ? "Guard signed. Schedule executed" : "Guard signed. Waiting for execution");
  }, [api, result, say]);

  const pct = Math.round((scan?.progress ?? 0) * 100);
  const left = req ? req.exp - now : 0;
  const total = req ? 190_000 : 1;
  const stepState = (i: number) => (result && !result.ok && i >= 2 ? (i === 2 ? "failed" : "upcoming") : (i < step || (i === 3 && !!fired?.executed)) ? "done" : i === step ? "current" : "upcoming");
  const sizeMax = 7856;

  return (
    <>
    <PageHeader eyebrow="Ceremony" title="Approve with the Bunker Key">The laptop shows one QR. The phone, offline, approves it. The laptop verifies three kinds of signature before anything touches a chain.</PageHeader>
    <div className="cer">
      <div className="cer-wrap">

        <div className="cer-grid">
          <section className="cer-left" aria-label="Ceremony steps">
            <ol className="cer-steps" aria-label="Progress">
              {["Request", "Scan the phone", "Verify", "Result"].map((n, i) => (
                <li key={n} data-s={stepState(i)} aria-current={stepState(i) === "current" ? "step" : undefined}>
                  <i style={stepState(i) === "current" && i === 1 && scanning ? { width: `${pct}%` } : stepState(i) === "current" ? { width: i === 3 ? "60%" : "35%" } : undefined} />
                  <span className="n">{i + 1}</span>{n}
                </li>
              ))}
            </ol>

            <div className="cer-frame cer-pad" style={{ marginTop: 20 }}>
              {/* 1. Request */}
              {!req || step === 0 ? (
                <div>
                  <h2 className="cer-h2">1. Show the request</h2>
                  <p className="cer-small" style={{ marginTop: 6 }}>Builds a transaction the phone can read in plain words. It stays valid for about three minutes.</p>
                  <div className="cer-row" style={{ marginTop: 20 }}>
                    <div className="cer-seg" role="group" aria-label="Request type">
                      <button aria-pressed={kind === "exit.commit"} onClick={() => setKind("exit.commit")}>Exit to sealed-1</button>
                      <button aria-pressed={kind === "proposal"} onClick={() => setKind("proposal")}>Treasury proposal</button>
                      <button aria-pressed={kind === "blox.review"} onClick={() => setKind("blox.review")}>Review a withdrawal</button>
                    </div>
                    {kind === "blox.review" ? (
                      <div className="cer-seg" role="group" aria-label="Decision to ask for">
                        <button aria-pressed={op === "cancel"} onClick={() => setOp("cancel")}>Ask to cancel</button>
                        <button aria-pressed={op === "approve"} onClick={() => setOp("approve")}>Ask to approve</button>
                      </div>
                    ) : (
                    <label className="cer-field" style={{ width: 120 }}>Amount (HBAR)
                      <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
                    </label>)}
                    {kind === "blox.review" && (
                      <div className="cer-seg" role="group" aria-label="Which request">
                        <button aria-pressed={target === "new"} onClick={() => setTarget("new")}>Open a new test one</button>
                        <button aria-pressed={target === "pending"} onClick={() => setTarget("pending")}>Review a pending Bloxchain request</button>
                      </div>
                    )}
                    <label className="cer-field" style={{ width: 240 }}>Operator token
                      <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} aria-label="Operator token" />
                    </label>
                    <label className="cer-field">Phone
                      <select value={profile} onChange={(e) => setProfile(e.target.value as "real" | "test")}>
                        <option value="real">Owner phone</option>
                        <option value="test">Simulated phone (test)</option>
                      </select>
                    </label>
                  </div>
                  {kind === "blox.review" && target === "pending" && (
                    <div style={{ marginTop: 20 }} data-testid="pending-picker">
                      <button className="cer-btn cer-secondary" disabled={!token} onClick={loadPending}>Load pending requests (Bunker Vault)</button>
                      {pending && pending.length === 0 && <p className="cer-small" style={{ marginTop: 8 }}>Nothing is pending on the Bunker Vault.</p>}
                      {pending && pending.length > 0 && (
                        <div role="radiogroup" aria-label="Pending requests" style={{ marginTop: 12, display: "grid", gap: 6 }}>
                          {pending.map((p) => (
                            <label key={p.tx_id} className="cer-small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                              <input type="radio" name="pending-tx" checked={txId === p.tx_id} onChange={() => setTxId(p.tx_id)} />
                              <span className="cer-mono">#{p.tx_id}</span> {p.amount_usdc ?? "?"} USDC to <span className="cer-mono">{p.to ? `${p.to.slice(0, 8)}...${p.to.slice(-4)}` : "unknown"}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <div style={{ marginTop: 20 }}>
                    <button className="cer-btn cer-primary" disabled={!token || busy === "request" || (kind === "blox.review" && target === "pending" && !txId)} onClick={newRequest} data-testid="show-request">{busy === "request" ? "Building" : "Show request"}</button>
                  </div>
                  {error && <p className="cer-err" role="alert">{error}</p>}
                </div>
              ) : null}

              {/* QR + scan */}
              {req && step >= 1 && step < 3 && (
                <div>
                  <h2 className="cer-h2">{step === 1 ? "1. Hold the phone to this code" : "2. Reading the phone"}</h2>
                  <p className="cer-small" style={{ marginTop: 6 }} data-testid="req-summary">{req.summary}</p>
                  <div className="cer-qr" data-expired={expired ? 1 : 0}>
                    <canvas ref={qrRef} role="img" aria-label="Request code" data-testid="req-qr" />
                    {expired && <div className="over"><div>This request expired.<br /><button className="cer-btn cer-primary" style={{ marginTop: 12 }} onClick={newRequest}>Make a new one</button></div></div>}
                  </div>
                  <div className="cer-timer" data-low={left < 30_000 ? 1 : 0} role="timer"><span className="cer-dot" aria-hidden />{expired ? "Expired" : `Window closes in ${mmss(left)}`}</div>
                  <div className="cer-bar" aria-hidden><i style={{ width: `${Math.max(0, Math.min(100, (left / total) * 100))}%` }} /></div>

                  <h2 className="cer-h2" style={{ marginTop: 32 }}>2. Scan the phone</h2>
                  <p className="cer-small" style={{ marginTop: 6 }}>After the phone signs it shows an animated code. No webcam? Mirror the phone first (<span className="cer-mono">scrcpy</span> over USB), then press <b>Capture a window</b> and pick the scrcpy window.</p>
                  <div className="cer-scan">
                    <video ref={videoRef} muted playsInline aria-label="Scanner preview" />
                    {!scanning && <div className="ph">{busy === "submit" ? "Code read." : "The preview appears here."}</div>}
                    <i className="b tl" /><i className="b tr" /><i className="b bl" /><i className="b brr" />
                    {scanning && (
                      <div className="cer-ring" aria-hidden>
                        <svg viewBox="0 0 72 72"><circle className="t" cx="36" cy="36" r="32" /><circle className="a" cx="36" cy="36" r="32" style={{ strokeDashoffset: 201 - (201 * pct) / 100 }} /></svg>
                        {pct}%
                      </div>
                    )}
                  </div>
                  <canvas ref={grabRef} style={{ display: "none" }} />
                  <div className="cer-meter" role="status" aria-live="polite">
                    <div className="cer-small" style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>{scan ? `${scan.received} of ${scan.expected} fragments` : scanning ? "Looking for a code" : "Not scanning"}</span>
                      <span className="cer-mono">{pct}%{elapsed != null ? ` in ${(elapsed / 1000).toFixed(1)} s` : ""}</span>
                    </div>
                    <div className="bar" aria-hidden><i style={{ width: `${pct}%` }} /></div>
                    {scanning && stalled && <p className="cer-small" style={{ marginTop: 8, color: "var(--warn)" }}>{scan ? "Nothing new for 5 s. Keep the phone code in view and raise its brightness." : "No code found in this picture. Pick the scrcpy window that mirrors the phone, not this browser tab."}</p>}
                  </div>
                  <div className="cer-row" style={{ marginTop: 16 }}>
                    {!scanning ? (
                      <>
                        <button className="cer-btn cer-primary" onClick={() => begin("window")} disabled={expired || busy === "submit"} data-testid="scan-window">Capture a window</button>
                        <button className="cer-btn cer-secondary" onClick={() => begin("camera")} disabled={expired || busy === "submit"}>Use the camera</button>
                      </>
                    ) : <button className="cer-btn cer-secondary" onClick={stop}>Stop</button>}
                  </div>
                  <details style={{ marginTop: 16 }}>
                    <summary className="cer-small" style={{ cursor: "pointer" }}>Paste the response text instead</summary>
                    <label className="cer-field" style={{ marginTop: 8 }}>One ur:bytes line per fragment
                      <textarea value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} />
                    </label>
                    <button className="cer-btn cer-secondary" style={{ marginTop: 8 }} onClick={() => paste.split(/\s+/).filter(Boolean).forEach(feed)} disabled={!paste.trim()}>Read text</button>
                  </details>
                  {error && <p className="cer-err" role="alert">{error}</p>}
                </div>
              )}

              {/* 3. Verify + 4. Result */}
              {(step === 2 || step === 3) && (
                <div style={{ marginTop: step === 3 ? 0 : 32 }}>
                  <h2 className="cer-h2">3. Verify</h2>
                  <p className="cer-small" style={{ marginTop: 6 }}>Three signature families, checked against the keys paired with this phone.</p>
                  <ul className="cer-sigs" data-testid="sigs">
                    {([
                      ["ECDSA secp256k1", "classical, what Hedera accepts", "ecdsa", 64],
                      ["ML-DSA-65", "post-quantum, lattice based", "mldsa", 3309],
                      ["SLH-DSA-128s", "post-quantum, hash based", "slh", 7856],
                    ] as const).map(([name, sub, key, size]) => {
                      const v = result?.verified;
                      const st = !result ? "run" : v ? (v[key] ? "ok" : "bad") : "bad";
                      return (
                        <li key={key}>
                          <i className="cer-mark" data-s={st} aria-hidden />
                          <span><span className="name">{name}</span><br /><span className="meta">{sub}, {size.toLocaleString("en-US")} B</span></span>
                          <span className="v" style={{ color: st === "ok" ? "var(--good)" : st === "bad" ? "var(--risk)" : "var(--ink-muted)" }}>{st === "ok" ? "verified" : st === "bad" ? "mismatch" : "checking"}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="cer-sizes" aria-label="Signature sizes">
                    {([["ECDSA", 64], ["ML-DSA-65", 3309], ["SLH-DSA-128s", 7856]] as const).map(([n, s]) => (
                      <div className="row" key={n}><span>{n}</span><span className="track"><i style={{ width: `${Math.max(1.5, (s / sizeMax) * 100)}%` }} /></span><span className="cer-mono">{s.toLocaleString("en-US")} B</span></div>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && result && (
                <div style={{ marginTop: 32 }}>
                  <h2 className="cer-h2">4. Result</h2>
                  {result.ok ? (
                    <div className="cer-result" data-tone={fired?.executed ? "good" : undefined} style={{ marginTop: 16 }} data-testid="result" role="status">
                      <h3 className="cer-h3">{result.blox ? (result.blox.status === "CANCELLED" ? "Cancelled by the phone" : "Approved by the phone: " + result.blox.status) : fired?.executed ? "Executed: the funds moved to sealed-1" : "Signed. Waiting for the guard"}</h3>
                      <p className="cer-small" style={{ marginTop: 6, color: "var(--ink)" }}>
                        {result.blox
                          ? `The vault checked the phone's signature on-chain and the pending request ended ${result.blox.status}. The agent that asked for it could not review its own request.`
                          : fired?.executed
                          ? "The guard added its signature and the network ran the transfer the phone approved."
                          : `Schedule ${result.scheduleId} is pending. The phone has signed, the guard has not. 1 of 2 required signatures; the guard fires it only on a threat level 3.`}
                      </p>
                      <div className="cer-links">
                        <a href={result.links.schedule} target="_blank" rel="noreferrer">{result.blox ? "Review transaction on BaseScan" : "Schedule on HashScan"} <ExternalLink size={14} aria-hidden style={{ verticalAlign: "-2px" }} /></a>
                        {!result.blox && <a href={result.links.tx} target="_blank" rel="noreferrer">Create transaction</a>}
                        {result.links.hcs && <a href={result.links.hcs} target="_blank" rel="noreferrer">Ceremony record on HCS</a>}
                        {fired && <a href={fired.links.fireTx} target="_blank" rel="noreferrer">ScheduleSign by guard</a>}
                      </div>
                      {!fired && !result.blox && (
                        <div style={{ marginTop: 20 }}>
                          <button className="cer-btn cer-secondary" onClick={fire} disabled={busy === "fire"} data-testid="fire">{busy === "fire" ? "Firing" : "Fire the exit (test)"}</button>
                          <p className="cer-cap" style={{ marginTop: 8 }}>For testing. In the drill the guard fires this itself.</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="cer-result" data-tone="risk" style={{ marginTop: 16 }} role="alert" data-testid="result-error">
                      <h3 className="cer-h3" style={{ color: "var(--risk)" }}>{result.status === "denied" ? "The phone denied this request" : "Stopped. Nothing was sent to the chain."}</h3>
                      <p className="cer-small" style={{ marginTop: 6, color: "var(--ink)" }}>{result.error}</p>
                    </div>
                  )}
                  <div style={{ marginTop: 20 }}><button className="cer-btn cer-secondary" onClick={() => { setReq(null); setResult(null); setFired(null); setScan(null); }}>Start another</button></div>
                  {error && <p className="cer-err" role="alert">{error}</p>}
                </div>
              )}
            </div>
          </section>

          <aside className="cer-right" aria-label="Details and log">
            <div className="cer-frame cer-pad">
              <h2 className="cer-h3">Request details</h2>
              {req ? (
                <dl className="cer-dl">
                  <div><dt>Type</dt><dd>{req.kind === "exit.commit" ? "Exit commit" : req.kind === "blox.review" ? "Bloxchain review" : "Treasury proposal"}</dd></div>
                  <div><dt>Request</dt><dd className="cer-mono" title={req.request_hash}>{hashBlocks(req.request_hash)}</dd></div>
                  <div><dt>Size</dt><dd className="cer-mono">{req.bytes} B in one code</dd></div>
                  <div><dt>{req.kind === "blox.review" ? "Chain" : "Paid by"}</dt><dd>{req.kind === "blox.review" ? "Base Sepolia, broadcast by the requester role" : "desk, never the guard or a vault key (D35)"}</dd></div>
                  <div><dt>Destination</dt><dd>{req.kind === "exit.commit" ? "A sealed account the phone derived. The laptop never sees its key." : "An account outside the exit list. The phone asks for typed confirmation."}</dd></div>
                  <div><dt>Copy</dt><dd><button className="cer-btn cer-secondary" style={{ minHeight: 32, padding: "0 10px", fontSize: 13 }} onClick={() => navigator.clipboard.writeText(req.qr).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>{copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}{copied ? "Copied" : "Request text"}</button></dd></div>
                </dl>
              ) : <p className="cer-small" style={{ marginTop: 8 }}>No request yet. Show one to see its hash, size and who pays.</p>}
            </div>
            <div className="cer-frame cer-pad" style={{ marginTop: 24 }}>
              <h2 className="cer-h3">Ceremony log</h2>
              {log.length ? (
                <ul className="cer-log" aria-live="polite" data-testid="log">{log.map((l, i) => <li key={i}><time>{l.t}</time><span>{l.m}</span></li>)}</ul>
              ) : <p className="cer-small" style={{ marginTop: 8 }}>Events appear here as the ceremony runs.</p>}
            </div>
          </aside>
        </div>
        <p className="cer-proof cer-small">Every step ends in a link that opens: the schedule and the guard&apos;s signature on HashScan, the ceremony record on HCS.</p>
      </div>
    </div>
    </>
  );
}
