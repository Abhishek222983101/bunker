"use client";

// /ceremony: the laptop half of an offline approval (P6.2, P6.5). Request QR out, animated signature QR in, server verifies and submits.
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Camera, Check, ClipboardPaste, Copy, ExternalLink, MonitorSmartphone, Smartphone, FlaskConical, Clapperboard, KeyRound } from "lucide-react";
import { makeScanDecoder, type ScanState } from "@/lib/ur";
import "./ceremony.css";
import { PageHeader } from "@/components/kit";
import { Explainer } from "@/components/ceremony/Explainer";
import { CornerPanel, HASH } from "@/components/ceremony/Frame";
import { PhoneMock, type Guide } from "@/components/ceremony/PhoneMock";
import { VirtualPhone } from "@/components/ceremony/VirtualPhone";
import { JudgeFlow } from "@/components/ceremony/JudgeFlow";
import { WatchIt } from "@/components/ceremony/WatchIt";
import "@/components/ceremony/ceremony-ui.css";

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
const looksLikePairing = (b: Uint8Array) => { try { const t = new TextDecoder().decode(b.subarray(0, 400)); return t.trimStart().startsWith("{") && (t.includes('"key_id"') || t.includes('"secp256k1_pub"')); } catch { return false; } };
const isResponse = (b: Uint8Array) => b.length > 4 && b[0] === 0x42 && b[1] === 0x4b && b[2] === 0x52 && b[3] === 0x31; // "BKR1"
const PAIR_HINT = "That is the phone's pairing code, not a response. On the phone tap Back, then Scan a request.";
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
  const [hint, setHint] = useState<string | null>(null);
  const [path, setPath] = useState<"watch" | "try" | "real">("watch");
  const [role, setRole] = useState<"judge" | "owner">("judge");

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
  useEffect(() => { const h = window.location.hash.replace("#", ""); if (h === "try" || h === "real" || h === "watch") setPath(h); }, []);
  useEffect(() => { if (result) window.dispatchEvent(new CustomEvent("bunker:step-done")); }, [result]);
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
    setError(null); setResult(null); setFired(null); setScan(null); setElapsed(null); setStalled(false); setHint(null);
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
    if (text.trim().startsWith("{")) { setHint(text.includes('"kind"') ? "That is the laptop's own request code. Point at the phone's screen, not this one." : "That code is not a Bunker response."); lastProgress.current = performance.now(); return; }
    const st = decRef.current.receive(text);
    setScan(st);
    lastProgress.current = performance.now();
    setStalled(false);
    if (st.complete) {
      const bytes = decRef.current.result();
      if (bytes && looksLikePairing(bytes)) { decRef.current = makeScanDecoder(); setScan(null); setHint(PAIR_HINT); return; }
      if (bytes && !isResponse(bytes)) { decRef.current = makeScanDecoder(); setScan(null); setHint("That code is not a Bunker response. On the phone tap Scan a request, approve, then show the animated code."); return; }
      if (bytes) { setHint(null); setElapsed(Math.round(performance.now() - startRef.current)); void submit(bytes); }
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

  const mode: "exit" | "cancel" | "approve" | "proposal" = kind === "exit.commit" ? "exit" : kind === "proposal" ? "proposal" : op === "cancel" ? "cancel" : "approve";
  const pickMode = (m: "exit" | "cancel" | "proposal") => {
    if (m === "exit") setKind("exit.commit");
    else if (m === "proposal") setKind("proposal");
    else { setKind("blox.review"); setOp("cancel"); setTarget("pending"); }
  };
  const guide: Guide = result ? 5 : busy === "submit" ? 4 : scan && scan.received > 0 ? 3 : req ? (scanning ? 2 : 1) : 0;
  const GSTEPS: Array<[string, string, string]> = [
    ["Laptop", "Pick what to approve, press Show request", "A code appears on this screen. It is valid for about three minutes."],
    ["Phone", "Tap Scan a request", "Open Bunker Key, enter the PIN, tap the big blue button, point at the code."],
    ["Phone", "Hold to approve", "Read the amount and where it goes. Hold the button for one second."],
    ["Laptop", "Read the phone's animated code", "Choose how: camera, mirror the phone, or paste. See below."],
    ["Laptop", "Verifying three signatures", "ECDSA, ML-DSA-65 and SLH-DSA are checked against the paired keys."],
    ["Chain", "Result, with links that open", "Schedule on HashScan, or the cancel on BaseScan."],
  ];
  const gState = (i: number) => (i < guide ? "done" : i === guide ? "current" : "upcoming");
  const paths: Array<["watch" | "try" | "real", string, string, string, string, React.ReactNode]> = [
    ["watch", "A", "Watch it", "The real run, from the owner's own phone, in under a minute. No setup.", "Nothing to install", <Clapperboard key="i" size={18} aria-hidden />],
    ["try", "B", "Try it without a phone", "A virtual phone in this tab approves a request. The laptop verifies all three signatures.", "Simulation", <FlaskConical key="i" size={18} aria-hidden />],
    ["real", "C", "Run it for real", "Judges get their own sandbox vault on Hedera testnet with the judge code. The owner uses the operator token.", "Judge or owner", <KeyRound key="i" size={18} aria-hidden />],
  ];

  return (
    <>
    <PageHeader eyebrow="Ceremony" title="Your phone approves. Offline.">The laptop shows a code. The phone, in airplane mode, signs it three ways. The laptop checks all three before anything touches a chain.</PageHeader>
    <div className="cer">
      <div className="cer-wrap">

        <Explainer />

        <CornerPanel className="cx-proof" data-testid="proof-strip">
          <div><p className="k">Proof it works</p><p className="v">Executed</p><p style={{ margin: "6px 0 0" }}><span className="st"><Check size={14} aria-hidden /> real phone, real testnet</span></p></div>
          <div><p className="k">Schedule</p><p className="v cx-mono" style={{ fontSize: 20, fontFamily: "var(--f-mono)" }}>{HASH.schedule}</p><a href={HASH.scheduleUrl} target="_blank" rel="noreferrer">HashScan, executed ↗</a></div>
          <div><p className="k">Ceremony record</p><p className="v">HCS<small>message 8</small></p><a href={HASH.hcsUrl} target="_blank" rel="noreferrer">Topic 0.0.11757074 ↗</a></div>
          <div><p className="k">Signature sizes</p><p className="v" style={{ fontSize: 20 }}>64 + 3,309 + 7,856<small>B</small></p><span className="cer-small">ECDSA, ML-DSA-65, SLH-DSA</span><p style={{ margin: "6px 0 0" }}><a href={HASH.pendingUrl} target="_blank" rel="noreferrer">Second phone-signed schedule {HASH.pending} ↗</a></p></div>
        </CornerPanel>

        <section className="cx-sec" aria-label="Choose a path">
          <p className="cx-eyebrow">Pick one</p>
          <h2 className="cx-h" style={{ marginTop: 8 }}>Three ways in.</h2>
          <div className="cx-paths" role="group" aria-label="Paths">
            {paths.map(([id, n, t, d, tag, icon]) => (
              <button key={id} className="cx-panel cx-dots cx-path" aria-pressed={path === id} onClick={() => setPath(id)} data-testid={`path-${id}`}>
                <i className="cx-c tl" /><i className="cx-c tr" /><i className="cx-c bl" /><i className="cx-c br" />
                <span className="n">{n}</span><span className="t">{t}</span><span className="d">{d}</span>
                <span className="tag" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{icon}{tag}</span>
                <span className="go">{path === id ? "Showing below" : "Open"} ↓</span>
              </button>
            ))}
          </div>
        </section>

        {path === "watch" && <WatchIt />}
        {path === "try" && <VirtualPhone />}

        {path === "real" && (
        <div className="cx-modes" role="group" aria-label="Who is running this" style={{ marginTop: 24 }}>
          <button className="cx-mode" aria-pressed={role === "judge"} onClick={() => setRole("judge")} data-testid="role-judge"><span className="t">I&apos;m a judge</span><span className="d">Enter the judge code and run a real ceremony in your own sandbox vault. Judges: the code is in our ETHGlobal submission.</span></button>
          <button className="cx-mode" aria-pressed={role === "owner"} onClick={() => setRole("owner")} data-testid="role-owner"><span className="t">Owner</span><span className="d">Operator token. Controls the real vault with the owner&apos;s paired phone.</span></button>
        </div>)}
        {path === "real" && role === "judge" && <JudgeFlow />}
        {path === "real" && role === "owner" && (
        <CornerPanel className="cx-realwrap" style={{ marginTop: 24, padding: 22 }} dots={false}>
          <p className="cx-eyebrow">Run it for real</p>
          <h2 className="cx-h" style={{ marginTop: 8 }}>What do you want the phone to approve?</h2>
          <div className="cx-modes" role="group" aria-label="What to approve">
            <button className="cx-mode" aria-pressed={mode === "exit"} onClick={() => pickMode("exit")}><span className="t">Approve an exit</span><span className="d">Move funds from the vault to sealed-1. The guard fires it later.</span></button>
            <button className="cx-mode" aria-pressed={mode === "cancel" || mode === "approve"} onClick={() => pickMode("cancel")}><span className="t">Cancel the attacker&apos;s request</span><span className="d">Review a pending Bloxchain withdrawal and cancel it from the phone.</span></button>
            <button className="cx-mode" aria-pressed={mode === "proposal"} onClick={() => pickMode("proposal")}><span className="t">Treasury proposal</span><span className="d">A vault to treasury transfer. Not an exit, so the phone asks you to type to confirm.</span></button>
            <button className="cx-mode" disabled title="Runs in the drill"><span className="t">Rotate to the next key</span><span className="d">Runs inside the drill, step &ldquo;regrow&rdquo;. No separate ceremony.</span></button>
          </div>

          <div className="cx-guide" style={{ marginTop: 26 }}>
            <div>
              <ol className="cx-gsteps" aria-label="Steps">
                {GSTEPS.map(([who, t, d], i) => (
                  <li key={t} data-s={gState(i)} aria-current={gState(i) === "current" ? "step" : undefined}>
                    <span className="b">{gState(i) === "done" ? <Check size={16} aria-hidden /> : i + 1}</span>
                    <span><span className="who">{who}</span><br /><span className="t">{t}</span><br /><span className="d">{d}</span></span>
                  </li>
                ))}
              </ol>

              <div className="cer-frame cer-pad" style={{ marginTop: 20 }}>
              {/* 1. Request */}
              {!req || step === 0 ? (
                <div>
                  <h2 className="cer-h2">Show the request</h2>
                  <p className="cer-small" style={{ marginTop: 6 }}>Builds a transaction the phone can read in plain words. It stays valid for about three minutes.</p>
                  <div className="cer-row" style={{ marginTop: 20 }}>
                    {kind === "blox.review" && (
                      <div className="cer-seg" role="group" aria-label="Decision to ask for">
                        <button aria-pressed={op === "cancel"} onClick={() => setOp("cancel")}>Ask to cancel</button>
                        <button aria-pressed={op === "approve"} onClick={() => setOp("approve")}>Ask to approve</button>
                      </div>
                    )}
                    {kind !== "blox.review" && (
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
                    <button className="cer-btn cer-primary" style={{ minHeight: 56, fontSize: 17 }} disabled={!token || busy === "request" || (kind === "blox.review" && target === "pending" && !txId)} onClick={newRequest} data-testid="show-request">{busy === "request" ? "Building" : "Show request"}</button>
                  </div>
                  {error && <p className="cer-err" role="alert">{error}</p>}
                </div>
              ) : null}

              {/* QR + scan */}
              {req && step >= 1 && step < 3 && (
                <div>
                  <h2 className="cer-h2">{step === 1 ? "Hold the phone to this code" : "Reading the phone"}</h2>
                  <p className="cer-small" style={{ marginTop: 6 }} data-testid="req-summary">{req.summary}</p>
                  <div className="cer-qr" data-expired={expired ? 1 : 0}>
                    <canvas ref={qrRef} role="img" aria-label="Request code" data-testid="req-qr" />
                    {expired && <div className="over"><div>This request expired.<br /><button className="cer-btn cer-primary" style={{ marginTop: 12 }} onClick={newRequest}>Make a new one</button></div></div>}
                  </div>
                  <div className="cer-timer" data-low={left < 30_000 ? 1 : 0} role="timer"><span className="cer-dot" aria-hidden />{expired ? "Expired" : `Window closes in ${mmss(left)}`}</div>
                  <div className="cer-bar" aria-hidden><i style={{ width: `${Math.max(0, Math.min(100, (left / total) * 100))}%` }} /></div>

                  <h2 className="cer-h2" style={{ marginTop: 32 }}>How the laptop reads the phone</h2>
                  <p className="cer-small" style={{ marginTop: 6 }}>After the phone signs it shows an animated code. Pick one way to read it.</p>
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
                    {scanning && stalled && !hint && <p className="cer-small" style={{ marginTop: 8, color: "var(--warn)" }}>{scan ? "Nothing new for 5 s. Keep the phone code in view and raise its brightness." : "No code found in this picture. Pick the scrcpy window that mirrors the phone, not this browser tab."}</p>}
                  </div>
                  {hint && <p className="cx-hint" role="status" data-testid="scan-hint">{hint}</p>}

                  <div className="cx-howread">
                    <div className="cx-panel cx-opt"><i className="cx-c tl" /><i className="cx-c br" />
                      <h4><Camera size={20} aria-hidden /> Use the camera</h4>
                      <p>Point the laptop webcam at the phone screen. Raise the phone brightness.</p>
                      {!scanning ? <button className="cer-btn cer-secondary" onClick={() => begin("camera")} disabled={expired || busy === "submit"}>Use the camera</button> : <button className="cer-btn cer-secondary" onClick={stop}>Stop</button>}
                    </div>
                    <div className="cx-panel cx-opt"><i className="cx-c tl" /><i className="cx-c br" />
                      <h4><MonitorSmartphone size={20} aria-hidden /> Mirror the phone</h4>
                      <ol>
                        <li>Phone: Settings, Developer options, turn on <b>USB debugging</b>.</li>
                        <li>Plug the phone into the laptop by USB.</li>
                        <li>Run <code>adb devices</code>: the phone is listed.</li>
                        <li>Run <code>scrcpy</code>: the phone screen opens in a window.</li>
                      </ol>
                      <p>Then press the button and pick the <b>scrcpy window</b>.</p>
                      {!scanning ? <button className="cer-btn cer-primary" onClick={() => begin("window")} disabled={expired || busy === "submit"} data-testid="scan-window">Capture a window</button> : <button className="cer-btn cer-secondary" onClick={stop}>Stop</button>}
                    </div>
                    <div className="cx-panel cx-opt"><i className="cx-c tl" /><i className="cx-c br" />
                      <h4><ClipboardPaste size={20} aria-hidden /> Paste the text</h4>
                      <p>One <code>ur:bytes</code> line per fragment, copied from the phone.</p>
                      <label className="cer-field"><span className="cer-small">Response text</span>
                        <textarea value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} />
                      </label>
                      <button className="cer-btn cer-secondary" onClick={() => paste.split(/\s+/).filter(Boolean).forEach(feed)} disabled={!paste.trim()}>Read text</button>
                    </div>
                  </div>
                  {error && <p className="cer-err" role="alert">{error}</p>}
                </div>
              )}

              {/* 3. Verify + 4. Result */}
              {(step === 2 || step === 3) && (
                <div style={{ marginTop: step === 3 ? 0 : 32 }}>
                  <h2 className="cer-h2">Verify</h2>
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
                  <h2 className="cer-h2">Result</h2>
                  {result.ok ? (
                    <div className="cer-result" data-tone={fired?.executed ? "good" : undefined} style={{ marginTop: 16 }} data-testid="result" role="status">
                      <h3 className="cer-h3" style={{ fontSize: 24, lineHeight: "30px" }}>{result.blox ? (result.blox.status === "CANCELLED" ? "Cancelled by the phone" : "Approved by the phone: " + result.blox.status) : fired?.executed ? "Executed: the funds moved to sealed-1" : "Signed. Waiting for the guard"}</h3>
                      <p className="cer-small" style={{ marginTop: 6, color: "var(--ink)", fontSize: 16, lineHeight: "24px" }}>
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
                      <h3 className="cer-h3" style={{ color: "var(--risk)", fontSize: 24, lineHeight: "30px" }}>{result.status === "denied" ? "The phone denied this request" : "Stopped. Nothing was sent to the chain."}</h3>
                      <p className="cer-small" style={{ marginTop: 6, color: "var(--ink)", fontSize: 16, lineHeight: "24px" }}>{result.error}</p>
                    </div>
                  )}
                  <div style={{ marginTop: 20 }}><button className="cer-btn cer-secondary" onClick={() => { setReq(null); setResult(null); setFired(null); setScan(null); setHint(null); }}>Start another</button></div>
                  {error && <p className="cer-err" role="alert">{error}</p>}
                </div>
              )}
              </div>
            </div>

            <aside className="cx-sticky" aria-label="Phone, details and log">
              <p className="cx-eyebrow" style={{ textAlign: "center", marginBottom: 10 }}><Smartphone size={13} aria-hidden style={{ verticalAlign: "-2px" }} /> The phone should show</p>
              <PhoneMock g={guide} kind={mode} />
              <div className="cer-frame cer-pad" style={{ marginTop: 24 }}>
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
        </CornerPanel>
        )}
        <p className="cer-proof cer-small">Every step ends in a link that opens: the schedule and the guard&apos;s signature on HashScan, the ceremony record on HCS.</p>
      </div>
    </div>
    </>
  );
}
