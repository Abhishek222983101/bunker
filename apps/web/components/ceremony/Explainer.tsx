"use client";
// Animated explainer: laptop -> phone (offline) -> three signatures -> animated QR back -> verify -> Hedera schedule -> guard -> funds.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Laptop, Play, RotateCcw, Smartphone } from "lucide-react";
import { Airplane, CornerPanel, HASH, QrGlyph } from "./Frame";
import "./ceremony-ui.css";

const STEPS = [
  { t: "The laptop shows a request", d: "One QR code: what to sign, in plain bytes." },
  { t: "The phone scans it. Offline.", d: "Airplane mode. The key never leaves the phone." },
  { t: "The phone signs three ways", d: "ECDSA for Hedera, ML-DSA-65 and SLH-DSA for the quantum era." },
  { t: "It shows an animated QR back", d: "About 29 frames of code, read by the laptop camera." },
  { t: "The laptop verifies all three", d: "Nothing touches a chain until every check is green." },
  { t: "Hedera holds a schedule: 1 of 2", d: "The phone has signed. The guard has not." },
  { t: "The guard signs only at threat level 3", d: "Not before. A human approved, the guard only fires." },
  { t: "Funds move vault to sealed-1", d: "Pre-approved exit. The attacker with the old key gets nothing." },
] as const;

const SIGS = [["ECDSA", 64, 2], ["ML-DSA-65", 3309, 18], ["SLH-DSA-128s", 7856, 40]] as const;
const GLYPHS = "0123456789abcdef";
const stream = (n: number, seed: number) => { let x = seed, s = ""; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) >>> 0; s += GLYPHS[(x >> 16) & 15]; } return s; };

export function Explainer() {
  const [s, setS] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const timer = useRef<number | null>(null);
  const reduced = useRef(false);
  useEffect(() => { reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches; if (reduced.current) { setPlaying(false); setS(7); } }, []);
  useEffect(() => {
    if (!playing) return;
    timer.current = window.setInterval(() => setS((v) => { if (v >= STEPS.length - 1) { setPlaying(false); return v; } return v + 1; }), 2600);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [playing]);
  useEffect(() => { const id = window.setInterval(() => setTick((v) => v + 1), 140); return () => window.clearInterval(id); }, []);
  const rows = useMemo(() => SIGS.map(([n, b, len], i) => ({ n, b, len, str: stream(len * 3, 31 + i * 17) })), []);
  const replay = () => { setS(0); setPlaying(true); };
  const on = (a: number, b = 99) => s >= a && s <= b;
  const level = s >= 6 ? 3 : 2;

  return (
    <CornerPanel className="cx-explain" data-testid="explainer">
      <div className="cx-explain-head">
        <p className="cx-eyebrow">How a Bunker approval works</p>
        <div className="cx-explain-ctl">
          <button className="cx-chip-btn" onClick={replay} aria-label="Replay the explainer">{playing ? <Play size={14} aria-hidden /> : <RotateCcw size={14} aria-hidden />}{playing ? "Playing" : "Replay"}</button>
        </div>
      </div>

      <div className="cx-stage">
        {/* LAPTOP */}
        <div className="cx-st" data-hot={s === 0 || s === 4 ? 1 : 0}>
          <div className="cx-st-label"><Laptop size={16} aria-hidden /> Laptop <span>online</span></div>
          <div className="cx-st-body cx-laptop">
            <div className="cx-screen">
              {s < 4 && <QrGlyph seed={9} size={86} />}
              {s >= 4 && (
                <ul className="cx-checks">
                  {["ECDSA", "ML-DSA-65", "SLH-DSA"].map((n, i) => (
                    <li key={n} data-on={s > 4 || tick % 20 > i * 4 ? 1 : 0}><Check size={14} aria-hidden /> {n}</li>
                  ))}
                </ul>
              )}
            </div>
            <p className="cx-st-note">{s < 4 ? "request QR" : "verifying"}</p>
          </div>
        </div>

        <div className="cx-link" data-dir="r" data-on={s === 1 ? 1 : 0}><i /><i /><i /><b>request</b></div>

        {/* PHONE */}
        <div className="cx-st cx-phone-st" data-hot={s >= 1 && s <= 3 ? 1 : 0}>
          <div className="cx-st-label"><Smartphone size={16} aria-hidden /> Phone <span className="cx-air"><Airplane size={13} /> offline</span></div>
          <div className="cx-st-body">
            {s <= 1 && <div className="cx-phone-idle"><div className="cx-scanbox"><QrGlyph seed={9} size={56} /><em /></div><p className="cx-st-note">{s === 1 ? "scanning..." : "waiting"}</p></div>}
            {(s === 2) && (
              <div className="cx-sigs" data-testid="explainer-sigs">
                {rows.map((r, i) => (
                  <div key={r.n} className="cx-sigrow">
                    <span className="cx-signame">{r.n}</span>
                    <span className="cx-sigbar" style={{ ["--w" as string]: `${r.len}ch`, ["--d" as string]: `${i * 0.5}s` }}><code>{r.str.slice(tick % 20, tick % 20 + r.len * 2)}</code></span>
                    <span className="cx-sigsize">{r.b.toLocaleString("en-US")} B</span>
                  </div>
                ))}
              </div>
            )}
            {s >= 3 && s <= 4 && <div className="cx-phone-idle"><QrGlyph seed={4} size={86} live tick={tick} /><p className="cx-st-note">animated QR, ~29 frames</p></div>}
            {s >= 5 && <div className="cx-phone-idle"><div className="cx-done"><Check size={22} aria-hidden /></div><p className="cx-st-note">signed. Done.</p></div>}
          </div>
        </div>

        <div className="cx-link" data-dir="l" data-on={s === 3 ? 1 : 0}><i /><i /><i /><b>signatures</b></div>

        {/* CHAIN */}
        <div className="cx-st cx-chain" data-hot={s >= 5 ? 1 : 0}>
          <div className="cx-st-label"><span className="cx-hbar">ℏ</span> Hedera testnet</div>
          <div className="cx-st-body">
            <div className="cx-sched" data-on={on(5) ? 1 : 0}>
              <p className="cx-mono cx-sid">schedule {HASH.schedule}</p>
              <div className="cx-slots">
                <span data-on={on(5) ? 1 : 0}>phone {on(5) ? <Check size={12} aria-hidden /> : null}</span>
                <span data-on={on(7) ? 1 : 0}>guard {on(7) ? <Check size={12} aria-hidden /> : null}</span>
              </div>
              <p className="cx-st-note">{s >= 7 ? "2 of 2: executed" : s >= 5 ? "1 of 2 signatures" : "none yet"}</p>
            </div>
            <div className="cx-gauge" aria-label={`Threat level ${level}`}>
              {[0, 1, 2, 3].map((l) => <span key={l} data-on={l <= level && s >= 5 ? 1 : 0} data-hot={l === 3 && s >= 6 ? 1 : 0}>L{l}</span>)}
            </div>
            <div className="cx-flow">
              <span className="cx-acct">vault</span>
              <span className="cx-track"><i data-go={s >= 7 ? 1 : 0} /></span>
              <span className="cx-acct" data-on={s >= 7 ? 1 : 0}>sealed-1</span>
            </div>
          </div>
        </div>
      </div>

      <div className="cx-caption" aria-live="polite">
        <span className="cx-capn">{s + 1}/{STEPS.length}</span>
        <div><p className="cx-cap-t" data-testid="explainer-step">{STEPS[s]!.t}</p><p className="cx-cap-d">{STEPS[s]!.d}</p></div>
      </div>
      <div className="cx-dotsnav" role="tablist" aria-label="Explainer steps">
        {STEPS.map((x, i) => <button key={x.t} role="tab" aria-selected={i === s} aria-label={`Step ${i + 1}: ${x.t}`} data-on={i <= s ? 1 : 0} onClick={() => { setPlaying(false); setS(i); }} />)}
      </div>
    </CornerPanel>
  );
}
