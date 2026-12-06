"use client";
// Path (a): a recording if /ceremony/recording.mp4 exists, otherwise a looping, step-by-step replay of the real run with its real log lines.
import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { CornerPanel, HASH } from "./Frame";
import "./ceremony-ui.css";

const LINES: Array<{ t: string; m: string; link?: [string, string] }> = [
  { t: "00:00", m: "Request shown, 539 B in one QR. Window closes in 3:00." },
  { t: "00:09", m: "Phone (airplane mode): Scan a request. It reads: 1 HBAR to your sealed account 1." },
  { t: "00:14", m: "Hold to approve. Signing: ECDSA, ML-DSA-65, SLH-DSA-128s." },
  { t: "00:21", m: "Phone shows the animated QR, about 29 frames. Laptop: window capture on." },
  { t: "00:29", m: "Response read: 11,3xx B. Verifying. ECDSA verified, ML-DSA-65 verified, SLH-DSA-128s verified." },
  { t: "00:31", m: `Schedule ${HASH.schedule} pending: phone signed. 1 of 2 signatures.`, link: ["HashScan", HASH.scheduleUrl] },
  { t: "00:32", m: "Ceremony record anchored on HCS.", link: ["HCS message 8", HASH.hcsUrl] },
  { t: "00:40", m: "Guard signed. Schedule executed: the funds moved to sealed-1.", link: ["guard ScheduleSign", HASH.fireUrl] },
];

export function WatchIt() {
  const [hasVideo, setHasVideo] = useState<boolean | null>(null);
  const [n, setN] = useState(0);
  const [playing, setPlaying] = useState(true);
  const t = useRef<number | null>(null);
  useEffect(() => { fetch("/ceremony/recording.mp4", { method: "HEAD" }).then((r) => setHasVideo(r.ok && (r.headers.get("content-type") ?? "").includes("video"))).catch(() => setHasVideo(false)); }, []);
  useEffect(() => {
    if (hasVideo !== false || !playing) return;
    t.current = window.setInterval(() => setN((v) => (v >= LINES.length + 2 ? 0 : v + 1)), 1700);
    return () => { if (t.current) window.clearInterval(t.current); };
  }, [hasVideo, playing]);
  return (
    <CornerPanel className="cx-watch" data-testid="watch-it">
      {hasVideo ? (
        <video src="/ceremony/recording.mp4" controls loop muted playsInline preload="metadata" aria-label="Recording of the real ceremony" />
      ) : (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
            <div><p className="cx-eyebrow">The real run, step by step</p><p className="cer-small" style={{ marginTop: 4, fontSize: 14 }}>The owner&apos;s own phone, offline. These are the lines the page printed.</p></div>
            <button className="cx-chip-btn" onClick={() => { setN(0); setPlaying(true); }}>{playing ? <Play size={14} aria-hidden /> : <RotateCcw size={14} aria-hidden />}{playing ? "Looping" : "Replay"}</button>
          </div>
          <div className="cx-replay-bar" aria-hidden><i style={{ width: `${Math.min(100, (n / LINES.length) * 100)}%` }} /></div>
          <ol className="cx-replay" style={{ margin: 0, padding: 0 }}>
            {LINES.map((l, i) => (
              <li key={l.t} data-on={i < n ? 1 : 0}><time>{l.t}</time><span>{l.m}{l.link && <a href={l.link[1]} target="_blank" rel="noreferrer">{l.link[0]} ↗</a>}</span></li>
            ))}
          </ol>
        </>
      )}
    </CornerPanel>
  );
}
