"use client";
// JUDGE SANDBOX: a judge runs the real ceremony on Hedera testnet in their own sandbox vault (2-of-2: guard + their phone).
// Real phone: /key on the judge's phone. Or the in-browser virtual phone (SIMULATION-KEY): throwaway keys, still a real chain run.
// The judge never picks the amount or the destination: the server fixes both (0.1 HBAR to the phone's own sealed-1).
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, ExternalLink, FlaskConical, Smartphone } from "lucide-react";
import { fromHex, toHex } from "@bunker/core";
import { makeScanDecoder } from "@/lib/ur";
import { buildPairing } from "@/app/key/lib/pairing";
import { signBody } from "@/lib/ceremony/sign";
import { PhoneMock, type Guide } from "./PhoneMock";
import { CornerPanel } from "./Frame";
import "./ceremony-ui.css";

type ReadBarcodes = typeof import("zxing-wasm/reader").readBarcodes;
type Req = { id: string; qr: string; bytes: number; exp: number; summary: string; request_hash: string; sim_body_hex: string };
type Sandbox = { vault: string; dest: string; links: { vault: string; dest: string } };
type Sigs = { ok: boolean; ecdsa: boolean; mldsa: boolean; slh: boolean };
type Submitted = { ok: true; scheduleId: string; links: { schedule: string; tx: string; hcs?: string }; verified: Sigs } | { ok: false; error: string; verified?: Sigs };
type Fired = { executed: boolean; links: { schedule: string; fireTx: string }; hcs?: string };
type Saved = { sid: string; phone: "real" | "virtual" | null; seed?: string; paired?: boolean };

const KEY = "bunker.judge";
const rand = () => toHex(crypto.getRandomValues(new Uint8Array(16)));
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const isResponse = (b: Uint8Array) => b.length > 4 && b[0] === 0x42 && b[1] === 0x4b && b[2] === 0x52 && b[3] === 0x31;
const pairingJson = (b: Uint8Array): unknown => { try { const j = JSON.parse(new TextDecoder().decode(b)); return j && j.secp256k1_pub && j.key_id ? j : null; } catch { return null; } };
const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export function JudgeFlow() {
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [sandbox, setSandbox] = useState<Sandbox | null>(null);
  const [req, setReq] = useState<Req | null>(null);
  const [sub, setSub] = useState<Submitted | null>(null);
  const [fired, setFired] = useState<Fired | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [pct, setPct] = useState(0);
  const [paste, setPaste] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [hold, setHold] = useState(false);
  const keyQr = useRef<HTMLCanvasElement>(null);
  const reqQr = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const grab = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);
  const dec = useRef(makeScanDecoder());
  const read = useRef<ReadBarcodes | null>(null);
  const wantRef = useRef<"pairing" | "response">("pairing");
  const reqRef = useRef<Req | null>(null);
  reqRef.current = req;

  const persist = (s: Saved) => { setSaved(s); sessionStorage.setItem(KEY, JSON.stringify(s)); };
  const headers = useCallback((c = code, sid = saved?.sid ?? "") => ({ "content-type": "application/json", authorization: `Bearer ${c}`, "x-judge-session": sid }), [code, saved?.sid]);
  const call = useCallback(async (path: string, body?: unknown, method = "POST") => {
    const res = await fetch(`/api/ceremony/judge/${path}`, { method, headers: headers(), body: body === undefined ? undefined : JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, j };
  }, [headers]);
  const err = (r: { status: number; j: { error?: { detail?: string }; } } | null, fallback: string) =>
    setError(r?.status === 401 ? "The judge code was not accepted." : r?.status === 429 ? (r.j.error?.detail ?? "Limit reached.") : (r?.j.error?.detail ?? fallback));

  // Resume after a reload.
  useEffect(() => {
    const raw = sessionStorage.getItem(KEY); const c = sessionStorage.getItem(`${KEY}.code`) ?? "";
    const s: Saved = raw ? JSON.parse(raw) : { sid: rand(), phone: null };
    setSaved(s); setCode(c); if (!raw) sessionStorage.setItem(KEY, JSON.stringify(s));
    if (!c) return;
    void fetch("/api/ceremony/judge/session", { headers: { authorization: `Bearer ${c}`, "x-judge-session": s.sid } }).then((r) => r.json().then((j) => ({ ok: r.ok, j }))).then(({ ok, j }) => {
      if (!ok) return;
      setUnlocked(true);
      if (j.sandbox) setSandbox({ vault: j.sandbox.vault, dest: j.sandbox.dest, links: j.sandbox.links });
    }).catch(() => {});
  }, []);
  useEffect(() => { setNow(Date.now()); const id = window.setInterval(() => setNow(Date.now()), 500); return () => window.clearInterval(id); }, []);
  useEffect(() => { if (fired?.executed) window.dispatchEvent(new CustomEvent("bunker:step-done")); }, [fired]);
  useEffect(() => { if (!unlocked || saved?.phone !== "real" || saved.paired || !keyQr.current) return; void QRCode.toCanvas(keyQr.current, `${location.origin}/key`, { margin: 3, width: 240 }); }, [unlocked, saved]);
  useEffect(() => { if (req && reqQr.current) void QRCode.toCanvas(reqQr.current, req.qr, { errorCorrectionLevel: "L", margin: 4, width: 720 }); }, [req]);

  const stop = useCallback(() => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null; stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setScanning(false);
  }, []);
  useEffect(() => stop, [stop]);

  const doPair = useCallback(async (pairing: unknown, s: Saved) => {
    setBusy("pair"); setError(null);
    const r = await fetch("/api/ceremony/judge/pair", { method: "POST", headers: headers(code, s.sid), body: JSON.stringify(pairing) }).then(async (x) => ({ ok: x.ok, status: x.status, j: await x.json().catch(() => ({})) })).catch(() => null);
    setBusy("");
    if (!r?.ok) { err(r, "Could not store the pairing."); return; }
    persist({ ...s, paired: true });
  }, [headers, code]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitFrame = useCallback(async (bytes: Uint8Array) => {
    const cur = reqRef.current; if (!cur) return;
    stop(); setBusy("submit"); setError(null);
    const r = await call("submit", { id: cur.id, frame_b64: b64(bytes) }).catch(() => null);
    setBusy("");
    if (!r) { setError("Network error while submitting."); return; }
    setSub(r.j as Submitted);
  }, [call, stop]);

  const feed = useCallback((text: string) => {
    if (text.trim().startsWith("{")) { setHint(wantRef.current === "pairing" ? null : "That is a request code, not the phone's answer."); }
    const st = dec.current.receive(text);
    setPct(Math.round(st.progress * 100));
    if (!st.complete) return;
    const bytes = dec.current.result(); dec.current = makeScanDecoder();
    if (!bytes) return;
    if (wantRef.current === "pairing") {
      const p = pairingJson(bytes);
      if (!p) { setHint("That code is not a pairing code. On the phone open Settings, Show pairing code."); return; }
      stop(); void doPair(p, JSON.parse(sessionStorage.getItem(KEY)!));
    } else {
      if (!isResponse(bytes)) { setHint("That is not the phone's answer. On the phone tap Scan a request, approve, then show the animated code."); return; }
      void submitFrame(bytes);
    }
  }, [doPair, stop, submitFrame]);

  const tick = useCallback(async () => {
    const v = video.current, c = grab.current, rd = read.current;
    if (!v || !c || !rd || v.videoWidth === 0) return;
    c.width = v.videoWidth; c.height = v.videoHeight;
    const ctx = c.getContext("2d", { willReadFrequently: true })!; ctx.drawImage(v, 0, 0);
    const out = await rd(ctx.getImageData(0, 0, c.width, c.height), { formats: ["QRCode"], tryHarder: false, maxNumberOfSymbols: 1 }).catch(() => []);
    for (const r of out) if (r.isValid && r.text) feed(r.text);
  }, [feed]);

  const begin = useCallback(async (want: "pairing" | "response", source: "camera" | "window") => {
    setError(null); setHint(null); setPct(0); wantRef.current = want; dec.current = makeScanDecoder();
    try {
      if (!read.current) {
        const z = await import("zxing-wasm/reader");
        z.prepareZXingModule({ overrides: { locateFile: (p: string, prefix: string) => (p.endsWith(".wasm") ? `/zxing/${p}` : prefix + p) }, fireImmediately: true });
        read.current = z.readBarcodes;
      }
      const s = source === "camera" ? await navigator.mediaDevices.getUserMedia({ video: { width: 1280 }, audio: false }) : await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      stream.current = s; const v = video.current!; v.srcObject = s; await v.play();
      setScanning(true);
      timer.current = window.setInterval(() => void tick(), 1000 / 15);
    } catch (e) { stop(); setError(e instanceof Error ? e.message : String(e)); }
  }, [stop, tick]);

  const readPaste = (want: "pairing" | "response") => { wantRef.current = want; dec.current = makeScanDecoder(); setHint(null); const t = paste.trim(); if (want === "pairing" && t.startsWith("{")) { try { void doPair(JSON.parse(t), saved!); } catch { setHint("That is not valid pairing JSON."); } return; } t.split(/\s+/).filter(Boolean).forEach(feed); };

  const unlock = async () => {
    setError(null); setBusy("code");
    sessionStorage.setItem(`${KEY}.code`, code);
    const r = await fetch("/api/ceremony/judge/session", { headers: { authorization: `Bearer ${code}`, "x-judge-session": saved!.sid } }).then(async (x) => ({ ok: x.ok, status: x.status, j: await x.json().catch(() => ({})) })).catch(() => null);
    setBusy("");
    if (!r?.ok) { err(r, "Could not check the code."); return; }
    setUnlocked(true);
    if (r.j.sandbox) setSandbox({ vault: r.j.sandbox.vault, dest: r.j.sandbox.dest, links: r.j.sandbox.links });
  };

  const pickPhone = (phone: "real" | "virtual") => {
    const s: Saved = { ...saved!, phone };
    if (phone === "virtual") {
      const seed = s.seed ?? toHex(crypto.getRandomValues(new Uint8Array(32)));
      s.seed = seed; persist(s);
      void doPair(buildPairing(fromHex(seed)), s);
    } else persist(s);
  };

  const makeSandbox = async () => {
    setBusy("sandbox"); setError(null);
    const r = await call("sandbox").catch(() => null);
    setBusy("");
    if (!r?.ok) { err(r, "Could not create the sandbox."); return; }
    setSandbox({ vault: r.j.vault, dest: r.j.dest, links: r.j.links });
  };
  const showRequest = async () => {
    setBusy("request"); setError(null); setSub(null); setFired(null);
    const r = await call("request").catch(() => null);
    setBusy("");
    if (!r?.ok) { err(r, "Could not build the request."); return; }
    setReq(r.j as Req); dec.current = makeScanDecoder();
  };
  const fire = async () => {
    setBusy("fire"); setError(null);
    const r = await call("fire").catch(() => null);
    setBusy("");
    if (!r?.ok) { err(r, "Could not fire."); return; }
    setFired(r.j as Fired);
  };
  const reset = () => { stop(); setReq(null); setSub(null); setFired(null); setHint(null); };

  // The virtual phone: real signing code, throwaway keys held in this tab (SIMULATION-KEY).
  const approveVirtual = useCallback(() => {
    const cur = reqRef.current, s = saved; if (!cur || !s?.seed || hold) return;
    setHold(true);
    setTimeout(() => {
      try {
        const frame = signBody(fromHex(s.seed!), { request_hash: cur.request_hash }, fromHex(cur.sim_body_hex), "approve");
        setHold(false); void submitFrame(frame);
      } catch (e) { setHold(false); setError(e instanceof Error ? e.message : String(e)); }
    }, 60);
  }, [saved, hold, submitFrame]);

  const real = saved?.phone === "real";
  const paired = !!saved?.paired;
  const left = req ? req.exp - now : 0;
  const expired = !!req && now > req.exp && !sub;
  const stage = fired ? 8 : sub?.ok ? 7 : busy === "submit" ? 6 : req ? 4 : sandbox ? 3 : paired ? 3 : saved?.phone ? 2 : 1;
  const guide: Guide = sub ? 5 : busy === "submit" ? 4 : req ? (scanning ? 2 : 1) : 0;
  const steps = ["Phone", "Pair", "Sandbox vault", "Show request", "Approve on phone", "Capture the answer", "Verified", "Fire as a drill"];
  const scanner = (want: "pairing" | "response") => (
    <div style={{ marginTop: 16 }}>
      <div className="cer-scan"><video ref={video} muted playsInline aria-label="Scanner preview" />{!scanning && <div className="ph">The preview appears here.</div>}<i className="b tl" /><i className="b tr" /><i className="b bl" /><i className="b brr" /></div>
      <canvas ref={grab} style={{ display: "none" }} />
      <p className="cer-small" style={{ marginTop: 8 }}>{scanning ? `Reading: ${pct}%` : "Pick one way to read the phone."}</p>
      <div className="cer-row" style={{ marginTop: 8 }}>
        {!scanning ? <>
          <button className="cer-btn cer-primary" onClick={() => begin(want, "camera")} data-testid="judge-cam">Use the camera</button>
          <button className="cer-btn cer-secondary" onClick={() => begin(want, "window")}>Capture a window (scrcpy)</button>
        </> : <button className="cer-btn cer-secondary" onClick={stop}>Stop</button>}
      </div>
      <label className="cer-field" style={{ marginTop: 12 }}><span className="cer-small">Or paste the text from the phone</span><textarea value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} /></label>
      <button className="cer-btn cer-secondary" style={{ marginTop: 8 }} disabled={!paste.trim()} onClick={() => readPaste(want)}>Read text</button>
      {hint && <p className="cx-hint" role="status">{hint}</p>}
    </div>
  );
  const big = { minHeight: 56, fontSize: 17 } as const;

  return (
    <CornerPanel className="cx-realwrap" style={{ marginTop: 24, padding: 22 }} dots={false} data-testid="judge-flow">
      <div className="cx-sim-banner"><FlaskConical size={16} aria-hidden /><b>JUDGE SANDBOX</b> A real Hedera testnet run in your own vault: 2-of-2, guard + your phone. 0.1 HBAR, fixed by the server. Nothing here touches the owner&apos;s vault.</div>
      <h2 className="cx-h" style={{ marginTop: 14 }}>Run the real ceremony yourself</h2>
      <ol className="cx-gsteps" aria-label="Steps" style={{ marginTop: 14 }}>
        {steps.map((t, i) => <li key={t} data-s={!unlocked ? "upcoming" : i + 1 < stage ? "done" : i + 1 === stage ? "current" : "upcoming"}><span className="b">{unlocked && i + 1 < stage ? <Check size={16} aria-hidden /> : i + 1}</span><span><span className="t">{t}</span></span></li>)}
      </ol>
      <div className="cx-guide" style={{ marginTop: 22 }}>
        <div className="cer-frame cer-pad">
          {!unlocked && (
            <div>
              <h2 className="cer-h2">Enter the judge code</h2>
              <p className="cer-small" style={{ marginTop: 6 }}>Judges: the code is in our ETHGlobal submission.</p>
              <div className="cer-row" style={{ marginTop: 16 }}>
                <label className="cer-field" style={{ width: 260 }}>Judge code<input type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && code) void unlock(); }} aria-label="Judge code" data-testid="judge-code" /></label>
                <button className="cer-btn cer-primary" style={big} disabled={!code || busy === "code"} onClick={unlock} data-testid="judge-unlock">{busy === "code" ? "Checking" : "Unlock judge mode"}</button>
              </div>
            </div>
          )}

          {unlocked && !saved?.phone && (
            <div>
              <h2 className="cer-h2">1. Open the Bunker Key on your phone</h2>
              <p className="cer-small" style={{ marginTop: 6 }}>On your phone open <b>{typeof location !== "undefined" ? `${location.host}/key` : "/key"}</b>. It works offline after the first load.</p>
              <div className="cer-row" style={{ marginTop: 16 }}>
                <button className="cer-btn cer-primary" style={big} onClick={() => pickPhone("real")} data-testid="judge-real">I have a phone open</button>
                <button className="cer-btn cer-secondary" style={big} onClick={() => pickPhone("virtual")} data-testid="judge-virtual">No phone? Use the virtual phone</button>
              </div>
              <p className="cer-cap" style={{ marginTop: 8 }}>The virtual phone is labelled SIMULATION-KEY: throwaway keys in this tab, but the chain run is still real.</p>
            </div>
          )}

          {unlocked && real && !paired && (
            <div>
              <h2 className="cer-h2">2. Pair: show the pairing code to this laptop</h2>
              <p className="cer-small" style={{ marginTop: 6 }}>Phone: unlock, Settings, <b>Show pairing code</b>. Then capture it here. Open the phone page from this code:</p>
              <canvas ref={keyQr} aria-label="Link to the key page" style={{ marginTop: 10, maxWidth: 160 }} />
              {scanner("pairing")}
              {busy === "pair" && <p className="cer-small">Storing the pairing</p>}
            </div>
          )}
          {unlocked && saved?.phone === "virtual" && !paired && <p className="cer-small">{busy === "pair" ? "Pairing the virtual phone" : "Pairing failed. Pick the phone again."}</p>}

          {unlocked && paired && !sandbox && (
            <div>
              <h2 className="cer-h2">3. We create your sandbox vault</h2>
              <p className="cer-small" style={{ marginTop: 6 }}>A new Hedera testnet account with a 2-of-2 key: our guard + your phone. Funded with 0.5 HBAR. Takes about 15 seconds.</p>
              <button className="cer-btn cer-primary" style={{ ...big, marginTop: 16 }} onClick={makeSandbox} disabled={busy === "sandbox"} data-testid="judge-sandbox">{busy === "sandbox" ? "Creating on Hedera" : "Create my sandbox vault"}</button>
            </div>
          )}

          {unlocked && sandbox && !req && !sub && (
            <div>
              <h2 className="cer-h2">Your sandbox vault</h2>
              <p className="cer-small" style={{ marginTop: 6 }} data-testid="judge-vault">Vault <b className="cer-mono">{sandbox.vault}</b>, 2-of-2: guard + your phone. <a href={sandbox.links.vault} target="_blank" rel="noreferrer">HashScan <ExternalLink size={13} aria-hidden /></a></p>
              <h2 className="cer-h2" style={{ marginTop: 22 }}>4. Show the request</h2>
              <p className="cer-small" style={{ marginTop: 6 }}>Move 0.1 HBAR to your phone&apos;s own exit account. The amount and the destination are fixed; you cannot change them. Valid for about three minutes.</p>
              <button className="cer-btn cer-primary" style={{ ...big, marginTop: 16 }} onClick={showRequest} disabled={busy === "request"} data-testid="judge-request">{busy === "request" ? "Building" : "Show request"}</button>
            </div>
          )}

          {unlocked && req && !sub && (
            <div>
              <h2 className="cer-h2">{real ? "5. Phone: Scan a request, hold to approve" : "5. Virtual phone: hold to approve"}</h2>
              <p className="cer-small" style={{ marginTop: 6 }} data-testid="judge-summary">{req.summary}</p>
              <div className="cer-qr" data-expired={expired ? 1 : 0}>
                <canvas ref={reqQr} role="img" aria-label="Request code" />
                {expired && <div className="over"><div>This request expired.<br /><button className="cer-btn cer-primary" style={{ marginTop: 12 }} onClick={showRequest}>Make a new one</button></div></div>}
              </div>
              <div className="cer-timer" role="timer"><span className="cer-dot" aria-hidden />{expired ? "Expired" : `Window closes in ${mmss(left)}`}</div>
              {real ? (<>
                <h2 className="cer-h2" style={{ marginTop: 24 }}>6. Capture the answer</h2>
                <p className="cer-small" style={{ marginTop: 6 }}>After the hold the phone shows an animated code. Read it here.</p>
                {scanner("response")}
              </>) : (
                <div style={{ marginTop: 20 }}>
                  <div className="cx-phone"><div className="cx-phone-screen">
                    <div className="bar"><span>Bunker Key</span><span>SIMULATION-KEY</span></div>
                    <h4>Approve this exit?</h4><div className="cx-pamt">0.1<small>HBAR</small></div><p>to your sealed account 1 (JUDGE SANDBOX)</p>
                    <button className="cx-hold" onClick={approveVirtual} disabled={hold || busy === "submit"} data-testid="judge-approve"><span>{hold || busy === "submit" ? "Signing three ways" : "Approve (click)"}</span></button>
                  </div></div>
                </div>
              )}
            </div>
          )}

          {busy === "submit" && <p className="cer-small" style={{ marginTop: 16 }} role="status">Verifying three signatures and creating the schedule on Hedera.</p>}

          {unlocked && sub && (
            <div>
              <h2 className="cer-h2">7. Verified</h2>
              <ul className="cer-sigs" data-testid="judge-sigs">
                {([["ECDSA secp256k1", "ecdsa"], ["ML-DSA-65", "mldsa"], ["SLH-DSA-128s", "slh"]] as const).map(([n, k]) => { const ok = !!sub.verified?.[k]; return <li key={k}><i className="cer-mark" data-s={ok ? "ok" : "bad"} aria-hidden /><span><span className="name">{n}</span></span><span className="v" style={{ color: ok ? "var(--good)" : "var(--risk)" }}>{ok ? "verified" : "mismatch"}</span></li>; })}
              </ul>
              {sub.ok ? (
                <div className="cer-result" data-tone={fired?.executed ? "good" : undefined} style={{ marginTop: 16 }} role="status" data-testid="judge-result">
                  <h3 className="cer-h3" style={{ fontSize: 24, lineHeight: "30px" }}>{fired?.executed ? "Executed: your sandbox exit moved 0.1 HBAR" : "Signed. Schedule pending: 1 of 2 signatures"}</h3>
                  <p className="cer-small" style={{ marginTop: 6, color: "var(--ink)", fontSize: 16, lineHeight: "24px" }}>{fired?.executed ? "The guard added its signature and the network ran the transfer your phone approved. Recorded as drill + judge sandbox." : `Schedule ${sub.scheduleId} is pending. Your phone has signed; the guard has not.`}</p>
                  <div className="cer-links">
                    <a href={sub.links.schedule} target="_blank" rel="noreferrer" data-testid="judge-schedule-link">Schedule on HashScan</a>
                    <a href={sub.links.tx} target="_blank" rel="noreferrer">Create transaction</a>
                    {sub.links.hcs && <a href={sub.links.hcs} target="_blank" rel="noreferrer">Ceremony record on HCS</a>}
                    {fired && <a href={fired.links.fireTx} target="_blank" rel="noreferrer" data-testid="judge-fire-link">ScheduleSign by guard</a>}
                  </div>
                  {!fired && (
                    <div style={{ marginTop: 20 }}>
                      <h2 className="cer-h2">8. Fire as a drill</h2>
                      <p className="cer-small" style={{ marginTop: 6 }}>You cannot wait for a real threat level 3. This button makes the guard sign now, as a drill.</p>
                      <button className="cer-btn cer-primary" style={{ ...big, marginTop: 12 }} onClick={fire} disabled={busy === "fire"} data-testid="judge-fire">{busy === "fire" ? "Firing" : "Fire as a drill"}</button>
                    </div>
                  )}
                  {fired && <p className="cer-small" style={{ marginTop: 12 }} data-testid="judge-executed">{fired.executed ? "executed" : "waiting for execution"}</p>}
                </div>
              ) : (
                <div className="cer-result" data-tone="risk" style={{ marginTop: 16 }} role="alert"><h3 className="cer-h3" style={{ color: "var(--risk)" }}>Stopped. Nothing was sent to the chain.</h3><p className="cer-small">{sub.error}</p></div>
              )}
              <div style={{ marginTop: 20 }}><button className="cer-btn cer-secondary" onClick={reset}>Start another request</button></div>
            </div>
          )}
          {error && <p className="cer-err" role="alert" data-testid="judge-error">{error}</p>}
        </div>

        <aside className="cx-sticky" aria-label="Phone">
          <p className="cx-eyebrow" style={{ textAlign: "center", marginBottom: 10 }}><Smartphone size={13} aria-hidden style={{ verticalAlign: "-2px" }} /> The phone should show</p>
          <PhoneMock g={guide} kind="exit" />
        </aside>
      </div>
    </CornerPanel>
  );
}
