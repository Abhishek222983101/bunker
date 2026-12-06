"use client";

// The ceremony on the phone (P6.3 - P6.4): scan -> plain words -> hold to approve -> sign -> animated QR.
// No network: the request comes in through the camera (or pasted text), the response leaves through a QR.
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { fromHex, toHex } from "@bunker/core";
import { sha256 } from "@noble/hashes/sha2.js";
import { makePartSource, FRAGMENT_DEFAULT } from "@/lib/ur";
import { decodeRequest, RequestError, type CeremonyRequest } from "@/lib/ceremony/payload";
import { describeSchedule, formatHbar, type ScheduleView } from "@/lib/ceremony/decode";
import { judge, type Verdict } from "@/lib/ceremony/policy";
import type { Pairing } from "@/lib/ur/pairing";
import { startScan, type Scanner } from "./lib/scan";
import { signOffMainThread, type StageEvent } from "./lib/signing";
import "./ceremony.css";

type Phase =
  | { t: "scan"; error?: string }
  | { t: "review"; req: CeremonyRequest; view: ScheduleView; verdict: Verdict }
  | { t: "blox"; req: CeremonyRequest }
  | { t: "refused"; title: string; why: string }
  | { t: "signing"; req: CeremonyRequest }
  | { t: "show"; req: CeremonyRequest; frame: Uint8Array }
  | { t: "denied" }
  | { t: "failed"; msg: string };

const blocks = (s: string) => s.replace(/(.{4})/g, "$1 ").trim();
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function Timer({ until, onEnd }: { until: number; onEnd: () => void }) {
  const [left, setLeft] = useState(until - Date.now());
  useEffect(() => {
    const id = window.setInterval(() => {
      const l = until - Date.now();
      setLeft(l);
      if (l <= 0) { window.clearInterval(id); onEnd(); }
    }, 250);
    return () => window.clearInterval(id);
  }, [until, onEnd]);
  return (
    <p className="kc-timer" data-low={left < 30_000 ? 1 : 0} role="timer">
      <i aria-hidden /> Window closes in {mmss(left)}
    </p>
  );
}

/** Press and hold (0.8 s): the fill is the progress. Keyboard: hold Space or Enter. */
function HoldButton({ label, disabled, onDone, ms = 800 }: { label: string; disabled?: boolean; onDone: () => void; ms?: number }) {
  const fill = useRef<HTMLSpanElement>(null);
  const raf = useRef(0);
  const t0 = useRef(0);
  const cancel = useCallback(() => {
    cancelAnimationFrame(raf.current);
    t0.current = 0;
    if (fill.current) fill.current.style.width = "0";
  }, []);
  const tick = useCallback(() => {
    const p = Math.min(1, (performance.now() - t0.current) / ms);
    if (fill.current) fill.current.style.width = `${p * 100}%`;
    if (p >= 1) { t0.current = 0; onDone(); return; }
    raf.current = requestAnimationFrame(tick);
  }, [ms, onDone]);
  const start = useCallback(() => {
    if (disabled || t0.current) return;
    t0.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }, [disabled, tick]);
  useEffect(() => cancel, [cancel]);
  return (
    <button
      className="kc-btn kc-approve"
      disabled={disabled}
      data-testid="hold-approve"
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }}
      onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") cancel(); }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <i className="fill" ref={fill} aria-hidden />
      <span>{label}</span>
    </button>
  );
}

function Scan({ onText, error, onPaste }: { onText: (t: string) => void; error?: string; onPaste: (t: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [paste, setPaste] = useState(false);
  const [text, setText] = useState("");
  const done = useRef(false);
  useEffect(() => {
    let sc: Scanner | null = null;
    let live = true;
    if (video.current) {
      startScan(video.current, (t) => { if (!done.current && t.includes('"kind"')) { done.current = true; onText(t); } }, (m) => { setMsg(m); setPaste(true); }).then((s) => {
        if (live) sc = s; else s.stop();
      });
    }
    return () => { live = false; sc?.stop(); };
  }, [onText]);
  return (
    <main className="kc">
      <h1 className="kc-h">Point at the laptop</h1>
      <p className="kc-p">Hold the camera to the code on the laptop screen. Do not scan another phone.</p>
      <div className="kc-cam">
        <video ref={video} muted playsInline aria-label="Camera preview" />
        <i className="br tl" /><i className="br tr" /><i className="br bl" /><i className="br brr" />
      </div>
      {(error || msg) && <p className="kc-p kc-risk" role="alert">{error ?? msg}</p>}
      {paste && (
        <>
          <textarea className="kc-text" aria-label="Request text" placeholder="Paste the request text" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
          <button className="kc-quiet" style={{ marginTop: 12 }} onClick={() => onPaste(text)} disabled={!text.trim()}>Read request</button>
        </>
      )}
      <div className="kc-actions">
        {!paste && <button className="kc-quiet" onClick={() => setPaste(true)}>Paste the text instead</button>}
      </div>
    </main>
  );
}

function Review(props: { req: CeremonyRequest; view: ScheduleView; verdict: Verdict; sealed: string[]; onApprove: () => void; onDeny: () => void; onExpire: () => void }) {
  const { req, view, verdict } = props;
  const [typed, setTyped] = useState("");
  const [more, setMore] = useState(false);
  const s = view.simple!;
  const idx = props.sealed.findIndex((x) => x.toLowerCase() === s.to.toLowerCase());
  const needsTyping = verdict.t === "confirm";
  const unlocked = verdict.t === "ok" || (verdict.t === "confirm" && typed.trim().toLowerCase() === verdict.expect.toLowerCase());
  const bodyHash = toHex(sha256(view.bodyBytes)).slice(0, 16);
  return (
    <main className="kc">
      <Timer until={view.validUntil.getTime()} onEnd={props.onExpire} />
      <h1 className="kc-h">{req.kind === "exit.commit" ? "Approve this exit?" : "Approve this move?"}</h1>
      <p className="kc-amount" data-testid="amount">{formatHbar(s.tinybar)}<small>HBAR</small></p>
      <p className="kc-to" data-testid="dest-words">
        {idx >= 0 ? `to your sealed account ${idx + 1}` : `to account ${s.to}`}
      </p>
      <p className="kc-mono kc-hash" data-testid="dest-full">{s.to.startsWith("0x") ? blocks(s.to.slice(2)) : s.to}</p>
      <dl className="kc-rows">
        <div><dt>From</dt><dd className="kc-mono" style={{ fontSize: 18 }}>{s.from}</dd></div>
        <div><dt>Note</dt><dd>{view.memo || "none"}</dd></div>
        <div><dt>Asked by</dt><dd>the laptop</dd></div>
        <div><dt>Request</dt><dd className="kc-mono" style={{ fontSize: 18 }}>{blocks(req.request_hash.slice(0, 12))}</dd></div>
      </dl>
      {idx >= 0 && <p className="kc-p kc-ok" data-testid="policy-ok">This is exit {idx + 1}, an account you created. It has never been used.</p>}
      {needsTyping && (
        <div className="kc-confirm">
          <p><strong>This is not one of your exits.</strong> To approve, type the last 4 characters of the destination, shown above.</p>
          <input className="kc-input" aria-label="Last 4 characters of the destination" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={4} autoComplete="off" autoCapitalize="off" spellCheck={false} data-testid="confirm-input" />
        </div>
      )}
      {more && (
        <dl className="kc-rows" data-testid="details">
          <div><dt>Paid by</dt><dd className="kc-mono" style={{ fontSize: 18 }}>{view.payer}</dd></div>
          <div><dt>Valid until</dt><dd>{view.validUntil.toLocaleTimeString()}</dd></div>
          <div><dt>Signs bytes</dt><dd className="kc-mono" style={{ fontSize: 18 }}>{blocks(bodyHash)}</dd></div>
          <div><dt>Laptop says</dt><dd style={{ fontWeight: 400 }}>{req.summary} (not checked)</dd></div>
        </dl>
      )}
      <div className="kc-actions">
        <HoldButton label={unlocked ? "Hold to approve" : needsTyping ? "Type to unlock" : "Hold to approve"} disabled={!unlocked} onDone={props.onApprove} />
        <button className="kc-btn kc-deny" onClick={props.onDeny} data-testid="deny">Deny</button>
        <button className="kc-quiet" onClick={() => setMore((m) => !m)} aria-expanded={more}>{more ? "Hide details" : "Show details"}</button>
      </div>
    </main>
  );
}

function ReviewBlox({ req, onApprove, onDeny, onExpire }: { req: CeremonyRequest; onApprove: () => void; onDeny: () => void; onExpire: () => void }) {
  const r = req.review!;
  const [typed, setTyped] = useState("");
  const [more, setMore] = useState(false);
  const tail = req.body_hex.slice(-4);
  const cancel = r.op === "cancel";
  const unlocked = cancel || typed.trim().toLowerCase() === tail;
  return (
    <main className="kc">
      <Timer until={req.exp} onEnd={onExpire} />
      <h1 className="kc-h" data-testid="blox-title">{cancel ? "Cancel this withdrawal?" : "Approve this withdrawal?"}</h1>
      <p className="kc-amount" data-testid="amount">{r.amount?.replace(" USDC", "") ?? "?"}<small>USDC</small></p>
      <p className="kc-to">{cancel ? "Pending request #" : "Pending request #"}{r.tx_id}, waiting in the vault&apos;s time lock</p>
      <div className="kc-confirm" data-testid="unverifiable" style={{ borderColor: "#c2261b" }}>
        <p><strong>Unverifiable.</strong> This phone cannot check that the code below matches the details above: they come from the laptop. {cancel ? "Cancelling only blocks a payment, but check the laptop screen." : "Approve only in person, after reading the laptop screen."}</p>
      </div>
      <dl className="kc-rows">
        <div><dt>Vault</dt><dd className="kc-mono" style={{ fontSize: 18 }}>{r.vault.slice(0, 8)}…{r.vault.slice(-6)}</dd></div>
        <div><dt>Network</dt><dd>Base Sepolia</dd></div>
        <div><dt>Signs</dt><dd className="kc-mono" style={{ fontSize: 18 }} data-testid="digest-tail">{blocks(req.body_hex.slice(0, 16))} … {tail}</dd></div>
      </dl>
      {!cancel && (
        <div className="kc-confirm">
          <p>To approve, type the last 4 characters of the code you signed: <strong className="kc-mono">{tail}</strong></p>
          <input className="kc-input" aria-label="Last 4 characters of the code" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={4} autoComplete="off" autoCapitalize="off" spellCheck={false} data-testid="confirm-input" />
        </div>
      )}
      {more && <dl className="kc-rows" data-testid="details"><div><dt>Full code</dt><dd className="kc-mono" style={{ fontSize: 18 }}>{blocks(req.body_hex)}</dd></div><div><dt>Laptop says</dt><dd style={{ fontWeight: 400 }}>{req.summary} (not checked)</dd></div></dl>}
      <div className="kc-actions">
        <HoldButton label={cancel ? "Hold to cancel it" : unlocked ? "Hold to approve" : "Type to unlock"} disabled={!unlocked} onDone={onApprove} />
        <button className="kc-btn kc-deny" onClick={onDeny} data-testid="deny">Deny</button>
        <button className="kc-quiet" onClick={() => setMore((m) => !m)} aria-expanded={more}>{more ? "Hide details" : "Show details"}</button>
      </div>
    </main>
  );
}

const STAGE_ORDER = ["ecdsa", "mldsa", "slh", "done"] as const;
const SLH_ESTIMATE_MS = 6000;

function Signing({ events, started }: { events: StageEvent[]; started: number }) {
  const [now, setNow] = useState(performance.now());
  useEffect(() => { const id = window.setInterval(() => setNow(performance.now()), 100); return () => window.clearInterval(id); }, []);
  const at = (s: string) => events.find((e) => e.stage === s)?.at;
  const rows = [
    { key: "ecdsa", name: "ECDSA secp256k1", size: "64 B", from: at("ecdsa"), to: at("mldsa") },
    { key: "mldsa", name: "ML-DSA-65", size: "3,309 B", from: at("mldsa"), to: at("slh") },
    { key: "slh", name: "SLH-DSA-128s", size: "7,856 B", from: at("slh"), to: at("done") },
  ];
  return (
    <main className="kc" role="status" aria-live="polite">
      <h1 className="kc-h">Signing</h1>
      <p className="kc-p">Three signature families, two kinds of mathematics. The slow one is hash-based.</p>
      <ol className="kc-steps">
        {rows.map((r) => {
          const state = r.to ? "done" : r.from ? "run" : "wait";
          const ms = r.from ? Math.round((r.to ?? now) - r.from) : null;
          return (
            <li key={r.key}>
              <i className="kc-mark" data-s={state} aria-hidden />
              <span>
                {r.name}
                <span className="sub">{r.size}{state === "done" ? ", done" : state === "run" ? ", signing" : ", waiting"}</span>
                {r.key === "slh" && state === "run" && <span className="kc-bar" aria-hidden><i style={{ width: `${Math.min(95, ((now - (r.from ?? now)) / SLH_ESTIMATE_MS) * 100)}%` }} /></span>}
              </span>
              <span className="ms kc-mono">{ms != null ? `${ms} ms` : ""}</span>
            </li>
          );
        })}
      </ol>
      <p className="kc-p" style={{ marginTop: 20 }}>Elapsed {((now - started) / 1000).toFixed(1)} s. Keep this screen open.</p>
    </main>
  );
}

function QrStream({ frame, onDone }: { frame: Uint8Array; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const src = useRef<ReturnType<typeof makePartSource> | null>(null);
  const [fps, setFps] = useState(8);
  const [manual, setManual] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [n, setN] = useState(0);
  const [total, setTotal] = useState(0);
  const [frag, setFrag] = useState(FRAGMENT_DEFAULT);
  const draw = useCallback(async () => {
    const s = src.current, c = canvas.current;
    if (!s || !c) return;
    const part = s.next().toUpperCase();
    const css = Math.max(340, Math.min(window.innerWidth - 48, 430));
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    await QRCode.toCanvas(c, part, { errorCorrectionLevel: "L", margin: 4, width: Math.round(css * dpr), color: { dark: "#000000", light: "#ffffff" } });
    c.style.width = `${css}px`; c.style.height = `${css}px`;
    setN((x) => x + 1);
  }, []);
  useEffect(() => {
    src.current = makePartSource(frame, frag);
    setTotal(src.current.fragments);
    setN(0);
    void draw();
  }, [frame, frag, draw]);
  useEffect(() => {
    if (manual) return;
    const id = window.setInterval(() => void draw(), 1000 / fps);
    return () => window.clearInterval(id);
  }, [manual, fps, draw]);
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => { void lock?.release(); };
  }, []);
  return (
    <main className="kc">
      <div className="kc-signed" data-testid="signed"><i className="kc-mark" data-s="done" aria-hidden />Signed</div>
      <p className="kc-sizes">ECDSA 64 B · ML-DSA-65 3,309 B · SLH-DSA-128s 7,856 B</p>
      <div className="kc-qrwrap"><canvas ref={canvas} aria-label="Signature code, animated" role="img" data-testid="qr-canvas" /></div>
      <p className="kc-frame" aria-live="off" data-testid="frame-counter">frame {((n - 1) % Math.max(1, total)) + 1} of ~{total}</p>
      <div className="kc-speed" role="group" aria-label="Playback">
        {[4, 8, 12].map((f) => <button key={f} aria-pressed={!manual && fps === f} onClick={() => { setManual(false); setFps(f); }}>{f} fps</button>)}
        <button aria-pressed={manual} onClick={() => setManual((m) => !m)}>{manual ? "Step" : "Pause"}</button>
      </div>
      {manual && <button className="kc-quiet" style={{ marginTop: 12, minHeight: 72 }} onClick={() => void draw()}>Next frame</button>}
      <div className="kc-actions">
        <div className="kc-speed" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 0 }}>
          <button aria-pressed={frag === 250} onClick={() => setFrag((f) => (f === 250 ? FRAGMENT_DEFAULT : 250))}>{frag === 250 ? "Larger codes" : "Smaller codes"}</button>
          <button onClick={onDone} style={{ background: "#fff", color: "#09090b" }}>Done</button>
        </div>
      </div>
    </main>
  );
}

export default function CeremonyFlow({ seed, pairing, onExit }: { seed: Uint8Array; pairing: Pairing; onExit: () => void }) {
  const [phase, setPhase] = useState<Phase>({ t: "scan" });
  const [events, setEvents] = useState<StageEvent[]>([]);
  const startedRef = useRef(0);

  const open = useCallback((text: string) => {
    try {
      const req = decodeRequest(text);
      if (req.kind === "blox.review") {
        if (req.chain !== "base-sepolia" || !req.review || req.body_hex.length !== 64) return setPhase({ t: "refused", title: "Not a valid review", why: "Nothing was signed." });
        if (Date.now() > req.exp) return setPhase({ t: "refused", title: "This request has expired", why: "Ask the laptop for a new one. Nothing was signed." });
        return setPhase({ t: "blox", req });
      }
      if (req.chain !== "hedera-testnet") {
        return setPhase({ t: "refused", title: "Not supported here", why: "This phone does not sign for that network." });
      }
      const view = describeSchedule(fromHex(req.body_hex));
      const verdict = judge(req, view, pairing.sealed);
      if (verdict.t === "refuse") return setPhase({ t: "refused", title: verdict.title, why: verdict.why });
      setPhase({ t: "review", req, view, verdict });
    } catch (e) {
      setPhase({ t: "scan", error: e instanceof RequestError ? e.message : "That code could not be read as a request." });
    }
  }, [pairing.sealed]);

  const approve = useCallback((req: CeremonyRequest, view: ScheduleView | null) => {
    setEvents([]);
    startedRef.current = performance.now();
    setPhase({ t: "signing", req });
    signOffMainThread(seed, req.request_hash, view ? view.bodyBytes : fromHex(req.body_hex), "approve", (e) => setEvents((x) => [...x, e]), !view)
      .then((frame) => setPhase({ t: "show", req, frame }))
      .catch((e: Error) => setPhase({ t: "failed", msg: e.message }));
  }, [seed]);

  switch (phase.t) {
    case "scan":
      return <Scan onText={open} onPaste={open} error={phase.error} />;
    case "review":
      return (
        <Review req={phase.req} view={phase.view} verdict={phase.verdict} sealed={pairing.sealed}
          onApprove={() => approve(phase.req, phase.view)}
          onDeny={() => setPhase({ t: "denied" })}
          onExpire={() => setPhase({ t: "refused", title: "This request has expired", why: "Its time window has passed. Nothing was signed. Ask the laptop for a new one." })} />
      );
    case "blox":
      return <ReviewBlox req={phase.req} onApprove={() => approve(phase.req, null)} onDeny={() => setPhase({ t: "denied" })}
        onExpire={() => setPhase({ t: "refused", title: "This request has expired", why: "Ask the laptop for a new one. Nothing was signed." })} />;
    case "signing":
      return <Signing events={events} started={startedRef.current} />;
    case "show":
      return <QrStream frame={phase.frame} onDone={onExit} />;
    case "refused":
      return (
        <main className="kc">
          <h1 className="kc-refuse-h" role="alert" data-testid="refused">{phase.title}</h1>
          <p className="kc-p" style={{ fontSize: 24, lineHeight: "32px", marginTop: 20 }}>{phase.why}</p>
          <div className="kc-actions"><button className="kc-btn kc-deny" onClick={() => setPhase({ t: "scan" })}>Back</button></div>
        </main>
      );
    case "denied":
      return (
        <main className="kc">
          <h1 className="kc-refuse-h" style={{ color: "#09090b" }} data-testid="denied">Denied</h1>
          <p className="kc-p" style={{ fontSize: 24, lineHeight: "32px", marginTop: 20 }}>Nothing was signed. The request will expire on its own.</p>
          <div className="kc-actions"><button className="kc-btn kc-deny" onClick={onExit}>Done</button></div>
        </main>
      );
    case "failed":
      return (
        <main className="kc">
          <h1 className="kc-refuse-h" role="alert">Signing failed</h1>
          <p className="kc-p">{phase.msg}</p>
          <div className="kc-actions"><button className="kc-btn kc-deny" onClick={onExit}>Back</button></div>
        </main>
      );
  }
}
