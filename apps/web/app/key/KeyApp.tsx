"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { CircleAlert, Pause, Play } from "lucide-react";
import { FRAGMENT_DEFAULT, FRAGMENT_FALLBACK, QR_FPS, jsonToBytes, makePartSource } from "@/lib/ur";
import type { Pairing } from "@/lib/ur/pairing";
import { createVault, hasVault, pinProblem, seedToWords, unlockVault } from "./lib/vault";
import { derivePairing, runBenchmark } from "./lib/run";
import type { BenchResult } from "./lib/pairing";
import CeremonyFlow from "./Ceremony";

type Screen =
  | { t: "boot" }
  | { t: "welcome" }
  | { t: "pin-new" }
  | { t: "pin-confirm"; pin: string }
  | { t: "saving" }
  | { t: "words"; words: string[] }
  | { t: "unlock" }
  | { t: "deriving" }
  | { t: "home" }
  | { t: "pair" }
  | { t: "ceremony" }
  | { t: "bench" };

const short = (s: string, head = 8, tail = 6) => (s.length > head + tail + 1 ? `${s.slice(0, head)}…${s.slice(-tail)}` : s);

function Err({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <p className="k-err" role="alert">
      <CircleAlert size={18} strokeWidth={1.5} aria-hidden />
      <span>{msg}</span>
    </p>
  );
}

function Busy({ title, note }: { title: string; note: string }) {
  return (
    <main className="key-main k-center" style={{ justifyContent: "center" }} role="status" aria-live="polite">
      <svg className="k-spin" viewBox="0 0 56 56" aria-hidden>
        <circle className="t" cx="28" cy="28" r="24" />
        <circle className="a" cx="28" cy="28" r="24" />
      </svg>
      <h1 className="k-h1">{title}</h1>
      <p className="k-lead">{note}</p>
    </main>
  );
}

function PinScreen(props: {
  title: string;
  lead: string;
  cta: string;
  error: string | null;
  busy?: boolean;
  onSubmit: (pin: string) => void;
}) {
  const [pin, setPin] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <main className="key-main">
      <h1 className="k-h1">{props.title}</h1>
      <p className="k-lead">{props.lead}</p>
      <form
        style={{ display: "contents" }}
        onSubmit={(e) => {
          e.preventDefault();
          props.onSubmit(pin);
        }}
      >
        <input
          ref={ref}
          className="k-input"
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="PIN"
          placeholder="••••••"
          value={pin}
          maxLength={32}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
        />
        <Err msg={props.error} />
        <div className="k-actions">
          <button className="k-btn k-btn-primary" type="submit" disabled={props.busy || pin.length === 0}>
            {props.cta}
          </button>
        </div>
      </form>
    </main>
  );
}

function PairQr({ pairing, onDone }: { pairing: Pairing; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frag, setFrag] = useState(FRAGMENT_DEFAULT);
  const [playing, setPlaying] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [frame, setFrame] = useState(0);
  const [fragments, setFragments] = useState(0);
  const srcRef = useRef<ReturnType<typeof makePartSource> | null>(null);
  const frameRef = useRef(0);

  const draw = useCallback(async () => {
    const src = srcRef.current;
    const canvas = canvasRef.current;
    if (!src || !canvas) return;
    const part = src.next().toUpperCase(); // uppercase keeps the QR in alphanumeric mode
    frameRef.current += 1;
    const css = Math.min(Math.floor(window.innerWidth * 0.9), 430);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    await QRCode.toCanvas(canvas, part, {
      errorCorrectionLevel: "L",
      margin: 2,
      width: Math.round(css * dpr),
      color: { dark: "#000000", light: "#ffffff" },
    });
    canvas.style.width = `${css - 18}px`;
    canvas.style.height = `${css - 18}px`;
    setFrame(frameRef.current);
  }, []);

  // Rebuild the encoder when the fragment size changes.
  useEffect(() => {
    srcRef.current = makePartSource(jsonToBytes(pairing), frag);
    frameRef.current = 0;
    setFragments(srcRef.current.fragments);
    void draw();
  }, [pairing, frag, draw]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => void draw(), 1000 / QR_FPS);
    return () => window.clearInterval(id);
  }, [playing, draw]);

  return (
    <main className="key-main">
      <div className="k-center">
        <h1 className="k-h1" style={{ fontSize: 28 }}>
          Hold to the laptop camera
        </h1>
        <div className="k-qr">
          <canvas ref={canvasRef} aria-label="Animated pairing code" role="img" />
        </div>
        <p className="k-meter key-mono" aria-live="off">
          Frame {frame} · {fragments} fragments · {frag} B
        </p>
        <div className="k-row" style={{ marginTop: 12 }}>
          <button className="k-btn k-btn-quiet" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause the code" : "Play the code"}>
            {playing ? <Pause size={18} strokeWidth={1.5} aria-hidden /> : <Play size={18} strokeWidth={1.5} aria-hidden />}
            {playing ? "Pause" : "Play"}
          </button>
          <div className="k-seg" style={{ marginTop: 0 }} role="group" aria-label="Fragment size">
            <button aria-pressed={frag === FRAGMENT_DEFAULT} onClick={() => setFrag(FRAGMENT_DEFAULT)}>
              400 B
            </button>
            <button aria-pressed={frag === FRAGMENT_FALLBACK} onClick={() => setFrag(FRAGMENT_FALLBACK)}>
              250 B
            </button>
          </div>
        </div>
        <p className="k-small" style={{ marginTop: 14 }}>
          Public keys and addresses only. Smaller fragments scan more easily but take longer.
        </p>
      </div>
      <div className="k-actions">
        <button className="k-btn k-btn-primary" onClick={onDone}>
          Done
        </button>
      </div>
    </main>
  );
}

export default function KeyApp() {
  const [screen, setScreen] = useState<Screen>({ t: "boot" });
  const [error, setError] = useState<string | null>(null);
  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [bench, setBench] = useState<BenchResult | null>(null);
  const seedRef = useRef<Uint8Array | null>(null);

  useEffect(() => {
    let live = true;
    hasVault()
      .then((has) => live && setScreen({ t: has ? "unlock" : "welcome" }))
      .catch(() => {
        if (!live) return;
        setError("This browser cannot store the key (IndexedDB is blocked).");
        setScreen({ t: "welcome" });
      });
    // Offline cache for the installed app. Production only: dev chunks change on every edit.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/key-sw.js", { scope: "/key" }).catch(() => {});
    }
    return () => {
      live = false;
    };
  }, []);

  const goDerive = useCallback(async (seed: Uint8Array) => {
    seedRef.current = seed;
    setScreen({ t: "deriving" });
    try {
      setPairing(await derivePairing(seed));
      setScreen({ t: "home" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Key derivation failed.");
      setScreen({ t: "unlock" });
    }
  }, []);

  const lock = useCallback(() => {
    seedRef.current?.fill(0);
    seedRef.current = null;
    setPairing(null);
    setBench(null);
    setError(null);
    setScreen({ t: "unlock" });
  }, []);

  const startBench = useCallback(async () => {
    const seed = seedRef.current;
    if (!seed) return;
    setBench(null);
    setScreen({ t: "bench" });
    try {
      setBench(await runBenchmark(seed));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Benchmark failed.");
    }
  }, []);

  switch (screen.t) {
    case "boot":
      return <Busy title="Opening" note="Checking for a stored key." />;

    case "welcome":
      return (
        <main className="key-main">
          <h1 className="k-h1">This phone will hold your approval key.</h1>
          <p className="k-lead">Nothing leaves this phone except a code you show to the laptop. It works in airplane mode.</p>
          <Err msg={error} />
          <div className="k-actions">
            <button
              className="k-btn k-btn-primary"
              onClick={() => {
                setError(null);
                setScreen({ t: "pin-new" });
              }}
            >
              Create a key
            </button>
          </div>
        </main>
      );

    case "pin-new":
      return (
        <PinScreen
          key="new"
          title="Choose a PIN"
          lead="Six or more digits. It opens this app. If you forget it, the 24 words on paper restore the key."
          cta="Continue"
          error={error}
          onSubmit={(pin) => {
            const bad = pinProblem(pin);
            if (bad) return setError(bad);
            setError(null);
            setScreen({ t: "pin-confirm", pin });
          }}
        />
      );

    case "pin-confirm":
      return (
        <PinScreen
          key="confirm"
          title="Enter it again"
          lead="To be sure you typed what you meant."
          cta="Create key"
          error={error}
          onSubmit={async (again) => {
            if (again !== screen.pin) return setError("The PINs differ. Try again.");
            setError(null);
            setScreen({ t: "saving" });
            try {
              const seed = await createVault(screen.pin);
              seedRef.current = seed;
              setScreen({ t: "words", words: seedToWords(seed) });
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not store the key.");
              setScreen({ t: "pin-new" });
            }
          }}
        />
      );

    case "saving":
      return <Busy title="Encrypting" note="Stretching your PIN 600,000 times. This takes a moment." />;

    case "words":
      return (
        <main className="key-main">
          <h1 className="k-h1">Write down these 24 words.</h1>
          <p className="k-lead">On paper, in order. They are shown once and never again.</p>
          <ol className="k-words key-mono" aria-label="Recovery words">
            {screen.words.map((w, i) => (
              <li key={i}>
                <span className="n">{i + 1}</span>
                <span className="w">{w}</span>
              </li>
            ))}
          </ol>
          <p className="k-panel">Anyone with these words controls this key. Do not photograph or screenshot them.</p>
          <CopyWords words={screen.words} />
          <div className="k-actions">
            <button
              className="k-btn k-btn-primary"
              onClick={() => {
                const seed = seedRef.current;
                if (seed) void goDerive(seed);
              }}
            >
              I wrote them down
            </button>
          </div>
        </main>
      );

    case "unlock":
      return (
        <PinScreen
          key="unlock"
          title="Enter your PIN"
          lead="The key stays encrypted until you do."
          cta="Open"
          error={error}
          onSubmit={async (pin) => {
            setError(null);
            setScreen({ t: "saving" });
            const seed = await unlockVault(pin);
            if (!seed) {
              setError("Wrong PIN. Try again.");
              return setScreen({ t: "unlock" });
            }
            void goDerive(seed);
          }}
        />
      );

    case "deriving":
      return <Busy title="Preparing keys" note="Deriving the approver key, two sealed accounts, and the ML-DSA-65 and SLH-DSA-128s keys." />;

    case "home":
      if (!pairing) return null;
      return (
        <main className="key-main">
          <p className="k-small" style={{ margin: 0 }}>
            Key ID
          </p>
          <p className="k-id key-mono" style={{ margin: "4px 0 0", wordBreak: "break-all" }} data-testid="key-id">
            {pairing.key_id.slice(0, 16)}
            <br />
            {pairing.key_id.slice(16)}
          </p>
          <dl className="k-dl">
            <div>
              <dt>Approver</dt>
              <dd className="key-mono">{short(pairing.evm_reviewer, 8, 6)}</dd>
            </div>
            <div>
              <dt>Sealed accounts</dt>
              <dd className="key-mono">2</dd>
            </div>
            <div>
              <dt>Recovery</dt>
              <dd className="key-mono">{short(pairing.recovery_addr, 8, 6)}</dd>
            </div>
            <div>
              <dt>Post-quantum, gen 0</dt>
              <dd className="key-mono">ML-DSA + SLH-DSA</dd>
            </div>
          </dl>
          <div className="k-actions">
            <button className="k-btn k-btn-primary" onClick={() => setScreen({ t: "ceremony" })} data-testid="scan-request">
              Scan a request
            </button>
            <button className="k-btn k-btn-quiet" onClick={() => setScreen({ t: "pair" })}>
              Show pairing code
            </button>
            <button className="k-btn k-btn-quiet" onClick={startBench}>
              Benchmark signing
            </button>
            <button className="k-btn k-btn-quiet" onClick={lock}>
              Lock
            </button>
          </div>
        </main>
      );

    case "ceremony":
      if (!pairing || !seedRef.current) return null;
      return <CeremonyFlow seed={seedRef.current} pairing={pairing} onExit={() => setScreen({ t: "home" })} />;

    case "pair":
      if (!pairing) return null;
      return <PairQr pairing={pairing} onDone={() => setScreen({ t: "home" })} />;

    case "bench":
      return (
        <main className="key-main">
          <h1 className="k-h1">Signing speed</h1>
          <p className="k-lead">One signature of each kind, measured on this phone.</p>
          {bench ? (
            <dl className="k-dl" data-testid="bench-result">
              <div>
                <dt>ML-DSA-65 sign</dt>
                <dd className="k-big key-mono" data-testid="bench-mldsa">
                  {bench.mldsa_sign_ms}
                  <small>ms</small>
                </dd>
              </div>
              <div>
                <dt>SLH-DSA-128s sign</dt>
                <dd className="k-big key-mono" data-testid="bench-slh">
                  {bench.slh_sign_ms}
                  <small>ms</small>
                </dd>
              </div>
              <div>
                <dt>Key generation, ML-DSA / SLH-DSA</dt>
                <dd className="key-mono">
                  {bench.mldsa_keygen_ms} / {bench.slh_keygen_ms} ms
                </dd>
              </div>
            </dl>
          ) : error ? (
            <Err msg={error} />
          ) : (
            <p className="k-panel" role="status">
              Signing. SLH-DSA is the slow one and can take several seconds on a phone.
            </p>
          )}
          <div className="k-actions">
            <button className="k-btn k-btn-primary" onClick={() => setScreen({ t: "home" })}>
              Back
            </button>
            <button className="k-btn k-btn-quiet" onClick={startBench} disabled={!bench && !error}>
              Run again
            </button>
          </div>
        </main>
      );
  }
}

/** Copies all 24 words in order (space separated), then wipes the clipboard after 60 s if the page still has focus. */
function CopyWords({ words }: { words: string[] }) {
  const [state, setState] = useState<"idle" | "copied" | "cleared" | "failed">("idle");
  useEffect(() => {
    if (state !== "copied") return;
    const t = setTimeout(() => {
      navigator.clipboard.writeText("").then(() => setState("cleared"), () => setState("idle"));
    }, 60_000);
    return () => clearTimeout(t);
  }, [state]);
  const copy = () => navigator.clipboard.writeText(words.join(" ")).then(() => setState("copied"), () => setState("failed"));
  return (
    <div className="k-actions">
      <button className="k-btn k-btn-quiet" onClick={copy} aria-live="polite">
        {state === "copied" ? "Copied all 24 words" : state === "cleared" ? "Clipboard cleared" : "Copy all 24 words"}
      </button>
      <p className="k-note-small">
        {state === "failed"
          ? "Copy was blocked by the browser. Write them down instead."
          : "Paste straight into a password manager. Other apps can read the clipboard, so it is wiped after 60 seconds."}
      </p>
    </div>
  );
}
