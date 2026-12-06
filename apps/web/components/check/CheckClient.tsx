"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Check, FileSignature, Link2, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CopyButton, DataTag, EmptyState, Hash, ProofChip, Skeleton, btn } from "@/components/kit";
import { useLive } from "@/lib/ui/live";
import { Flow, Frame, Head, Node, VisStyles } from "./vis";

const ORIGIN = "https://bunker-delta-two.vercel.app";
const SAMPLE_ID = "01M94XY9TR5AK7R45051D61J0T";
const EXAMPLES = [
  { label: "USDC testnet", value: "0.0.429274" },
  { label: "Our desk agent", value: "0.0.11757048" },
  { label: "check.bunkerdesk.eth", value: "check.bunkerdesk.eth" },
];

function parse(raw: string): { ok: boolean; kind: string; value: string } {
  const v = raw.trim().replace(/\s+/g, "");
  if (!v) return { ok: false, kind: "", value: "" };
  if (/^0\.0\.\d+$/.test(v)) return { ok: true, kind: "Hedera account or token", value: v };
  if (/^0x[0-9a-fA-F]{40}$/.test(v)) return { ok: true, kind: "EVM address", value: v };
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.eth$/i.test(v)) return { ok: true, kind: "ENS name", value: v.toLowerCase() };
  return { ok: false, kind: "Not recognised: use 0.0.N, 0x… or name.eth", value: v };
}

type Free = { target: string; kind: string; grade: string; score: number; headline: string; findings: number; price_usdc: string; as_of: string; error?: string; message?: string };
const GRADE_COLOR: Record<string, string> = { A: "var(--good)", B: "var(--good)", C: "var(--warn)", D: "var(--risk)", F: "var(--risk)" };
const GRADE_WORD: Record<string, string> = { A: "low exposure", B: "some exposure", C: "exposed", D: "badly exposed", F: "critical exposure" };

export function CheckClient() {
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Free | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const p = parse(raw);

  async function run(value?: string) {
    const t = parse(value ?? raw);
    if (!t.ok) { setErr(t.kind || "Enter an account, token, EVM address or ENS name."); return; }
    setBusy(true); setErr(null);
    try {
      const r = await fetch(`/api/free/check?target=${encodeURIComponent(t.value)}`);
      const j = await r.json();
      if (!r.ok) { setErr(r.status === 429 ? "Free limit reached (5 per hour). Try again later, or call the paid route." : j.message ?? j.error ?? "Check failed."); setRes(null); }
      else { setRes(j); window.dispatchEvent(new CustomEvent("bunker:step-done")); }
    } catch { setErr("Network problem. Your input is kept; try again."); } finally { setBusy(false); }
  }

  // A target handed over in the link (e.g. from the landing's final box) runs once on arrival.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("target");
    if (t && parse(t).ok) { setRaw(t); void run(t); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const target = res?.target ?? (p.ok ? p.value : "0.0.429274");

  return (
    <div className="grid gap-16 md:gap-24">
      <VisStyles />
      <section className="grid gap-5">
        <Frame label="target">
          <form onSubmit={(e) => { e.preventDefault(); run(); }} className="grid gap-4">
            <label htmlFor="target" className="sr-only">Account, token, EVM address or ENS name</label>
            <input id="target" value={raw} onChange={(e) => { setRaw(e.target.value); setErr(null); }} placeholder="0.0.429274 · 0x… · name.eth" autoComplete="off" spellCheck={false}
              className="h-16 w-full rounded-[3px] border-2 border-ink/80 bg-surface px-5 font-mono text-[18px] outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-signal md:h-20 md:text-[24px]" />
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={busy || !raw} className={btn.primary + " h-14 min-w-44 px-7 text-[16px]"}>
                {busy ? "Reading the chain…" : "Get free grade"} {!busy && <ArrowRight className="size-4" />}
              </button>
              {raw && <span aria-live="polite" className={cn("inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[13px]", p.ok ? "border-good/40 text-good" : "border-hairline-strong text-muted-foreground")}>{p.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}{p.kind}</span>}
            </div>
            {err && <p role="alert" className="text-[16px] text-risk">{err}</p>}
          </form>
        </Frame>
        {!res && !busy && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[15px] text-muted-foreground">Try one</span>
            {EXAMPLES.map((e) => (
              <button key={e.value} onClick={() => { setRaw(e.value); run(e.value); }} className="min-h-11 rounded-[3px] border border-hairline-strong bg-surface px-3.5 font-mono text-[14px] transition-colors hover:border-ink/50">{e.label}</button>
            ))}
          </div>
        )}
        {busy && <Skeleton className="h-56" />}
        {res && !busy && <GradeCard res={res} />}
      </section>

      <section>
        <Head sub="Two post-quantum signatures over one payload, anchored on Hedera. Anyone can check it, offline.">Anatomy of the signed report</Head>
        <Anatomy />
      </section>

      <section>
        <Head sub="An agent asks, gets a 402, pays 0.01 USDC, gets the report. No card form, no account.">The paid version</Head>
        <PaidPanel target={target} />
      </section>

      <section>
        <Head sub="Paid on production, 6 Dec. Everything below is read from the live report route.">A real report</Head>
        <SampleReport />
      </section>
    </div>
  );
}

function Ring({ value, color, letter }: { value: number; color: string; letter: string }) {
  const r = 78, c = 2 * Math.PI * r, frac = Math.max(0.02, Math.min(1, value / 100));
  return (
    <div className="relative size-48 shrink-0 md:size-56" role="img" aria-label={`Grade ${letter}, score ${value} of 100`}>
      <svg viewBox="0 0 200 200" className="size-full -rotate-90">
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--hairline-strong)" strokeWidth="10" strokeDasharray="2 5" />
        <circle cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="butt" strokeDasharray={`${c * frac} ${c}`} style={{ transition: "stroke-dasharray 900ms var(--ease)" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="stamp-in font-display text-[96px] leading-none md:text-[112px]" style={{ color }}>{letter}</span>
        <span className="tabular font-mono text-[13px] text-muted-foreground">{value} / 100</span>
      </div>
    </div>
  );
}

function GradeCard({ res }: { res: Free }) {
  const color = GRADE_COLOR[res.grade] ?? "var(--ink)";
  return (
    <Frame label="free grade" className="fade-up" right={<DataTag at={res.as_of} />}>
      <div className="flex flex-col items-center gap-8 md:flex-row md:gap-12">
        <Ring value={res.score} color={color} letter={res.grade} />
        <div className="min-w-0 text-center md:text-left">
          <p className="font-mono text-[14px] text-muted-foreground">{res.kind} · <span className="break-all">{res.target}</span></p>
          <p className="mt-2 font-display text-[34px] leading-[1.05] md:text-[48px]" style={{ color }}>{GRADE_WORD[res.grade]}</p>
          <p className="mt-3 text-[19px] leading-7">{res.headline}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start" aria-label={`${res.findings} findings`}>
            {Array.from({ length: Math.min(res.findings, 8) }).map((_, i) => (
              <span key={i} className="flex size-11 items-center justify-center rounded-[3px] border border-current bg-surface" style={{ color }}><AlertTriangle className="size-5" strokeWidth={1.8} /></span>
            ))}
            <span className="ml-1 self-center text-[17px] font-medium">{res.findings} finding{res.findings === 1 ? "" : "s"}</span>
          </div>
        </div>
      </div>
    </Frame>
  );
}

function SizeBar({ name, v, label, i, tone }: { name: string; v: number; label: string; i: number; tone: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5">
      <span className="text-[15px] font-medium">{name}</span>
      <span className="tabular font-mono text-[15px]">{label}</span>
      <span className="col-span-2 h-3 bg-surface-2"><span className="bk-grow block h-full" style={{ width: `${Math.max(1.5, (v / 7856) * 100)}%`, background: tone, animationDelay: `${i * 150}ms` }} /></span>
    </div>
  );
}

function Anatomy() {
  const { data } = useLive<Report>(`/api/r/reports/${SAMPLE_ID}`, 0);
  return (
    <Frame label="example">
      <Flow>
        <Node title="1 · envelope" className="md:w-[27%]">
          <FileSignature className="mt-3 size-8 text-signal" strokeWidth={1.5} />
          <p className="mt-3 text-[17px] font-medium">Report payload</p>
          <p className="mt-1 text-[14px] leading-5 text-muted-foreground">findings, fixes, summary, hashed with sha384</p>
          {data && <p className="mt-3"><Hash value={data.envelope.payload_sha384} a={8} b={6} /></p>}
        </Node>
        <Node title="2 · two signatures" className="md:flex-1">
          <div className="mt-4 grid gap-4" role="img" aria-label="Signature sizes: ECDSA 64 bytes, ML-DSA-65 3,309 bytes, SLH-DSA-128s 7,856 bytes">
            <SizeBar name="ECDSA (the chain)" v={64} label="64 B" i={0} tone="var(--ink-muted)" />
            <SizeBar name="ML-DSA-65" v={3309} label="3,309 B" i={1} tone="var(--signal)" />
            <SizeBar name="SLH-DSA-128s" v={7856} label="7,856 B" i={2} tone="var(--stamp)" />
          </div>
          <p className="mt-4 inline-flex items-center gap-1.5 font-mono text-[13px] text-good"><ShieldCheck className="size-4" /> {data ? (data.verification.mldsa && data.verification.slh ? "2 of 2 verify" : "check failed") : "post-quantum"}</p>
        </Node>
        <Node title="3 · anchor" className="md:w-[27%]">
          <Link2 className="mt-3 size-8 text-signal" strokeWidth={1.5} />
          <p className="mt-3 text-[17px] font-medium">Hedera HCS</p>
          <p className="mt-1 text-[14px] leading-5 text-muted-foreground">hash posted to a public topic. Time and order, forever.</p>
          <div className="mt-3">{data ? <ProofChip href={data.hcs.url} label={`HCS reports #${data.hcs.seq}`} /> : <Skeleton className="h-6 w-32" />}</div>
        </Node>
      </Flow>
    </Frame>
  );
}

const LINES: { t: string; c?: string; d: number }[] = [
  { t: "$ curl -i /api/x402/check?target=", d: 0 },
  { t: "HTTP/1.1 402 Payment Required", c: "text-[#ffb454]", d: 1 },
  { t: "payment-required: 0.01 USDC · hedera-testnet", c: "text-white/55", d: 2 },
  { t: "$ agent pays 0.01 USDC, retries with PAYMENT-SIGNATURE", d: 3 },
  { t: "HTTP/1.1 200 OK", c: "text-[#5fe3a1]", d: 4 },
  { t: "signed report · ML-DSA-65 + SLH-DSA · HCS anchor", c: "text-white/55", d: 5 },
];

function PaidPanel({ target }: { target: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setStep(LINES.length); return; }
    const id = setInterval(() => setStep((s) => (s >= LINES.length + 3 ? 0 : s + 1)), 900);
    return () => clearInterval(id);
  }, []);
  const cmd = `curl -i "${ORIGIN}/api/x402/check?target=${target}"`;
  return (
    <Frame dark label="terminal · 402 → pay → 200" right={<CopyButton text={cmd} label="Copy curl" className="h-8 border-white/20 bg-transparent text-white/80 hover:text-white" />}>
      <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center">
        <pre className="min-h-[200px] overflow-x-auto font-mono text-[14px] leading-8 md:text-[15px]" aria-live="off">
          {LINES.map((l, i) => i < step && (
            <span key={i} className={cn("block whitespace-pre-wrap break-words", l.c)} style={{ animation: "bk-type 300ms var(--ease) both" }}>{l.t}{i === 0 ? target : ""}</span>
          ))}
          {step < LINES.length && <span className="bk-pulse inline-block h-5 w-2 translate-y-1 bg-white/70" />}
        </pre>
        <div>
          <p className="font-display text-[56px] leading-none md:text-[72px]">$0.01</p>
          <p className="mt-3 text-[17px] leading-7 text-white/65">per signed report, paid by your agent over x402.</p>
          <p className="mt-4 break-all font-mono text-[13px] leading-6 text-white/45">{cmd}</p>
        </div>
      </div>
    </Frame>
  );
}

type Report = {
  id: string; target: string; grade: string; created_at: string;
  payload: { headline: string; facts: { name: string; symbol: string }; actions: string[]; summary: { text: string; cost_tx: string }; findings: { id: string; title: string; detail: string; points: number }[] };
  envelope: { signer: string; key_id: string; payload_sha384: string; anchors: { hcs: { seq: number; topic: string } } };
  verification: { ok: boolean; mldsa: boolean; slh: boolean };
  signer_key: { generation: number; status: string };
  hcs: { url: string; seq: number };
};

function SampleReport() {
  const { data, error } = useLive<Report>(`/api/r/reports/${SAMPLE_ID}`, 0);
  if (!data && !error) return <Skeleton className="h-72" />;
  if (error || !data) return <EmptyState title="Sample report unavailable">The report route did not answer. The proofs page links the transaction.</EmptyState>;
  const color = GRADE_COLOR[data.grade] ?? "var(--risk)";
  return (
    <Frame label="example">
      <div className="grid gap-8 md:grid-cols-[auto_1fr] md:gap-10">
        <div className="flex items-center gap-5 md:flex-col md:items-start">
          <span className="flex size-24 items-center justify-center rounded-[3px] border-2 bg-surface font-display text-[72px] leading-none" style={{ color, borderColor: color }}>{data.grade}</span>
          <p className="font-mono text-[13px] text-muted-foreground">{data.target}<br />key gen {data.signer_key.generation}</p>
        </div>
        <div className="min-w-0">
          <p className="text-[20px] font-medium leading-7">{data.payload.facts.name} ({data.payload.facts.symbol}): {data.payload.headline}</p>
          <ul className="mt-5 grid gap-2.5 md:grid-cols-2">
            {data.payload.findings.map((f, i) => (
              <li key={i} className="flex items-start gap-3 rounded-[3px] border border-hairline-strong bg-surface p-3.5 text-[16px] leading-6"><AlertTriangle className="mt-0.5 size-5 shrink-0 text-risk" strokeWidth={1.8} /><span><span className="font-medium">{f.title}</span> <span className="font-mono text-[13px] text-risk">{f.points}</span></span></li>
            ))}
          </ul>
          <div className="mt-5 rounded-[3px] border border-good/40 bg-good-soft p-4">
            <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-good">fix first</p>
            <p className="mt-1 text-[16px] leading-7">{data.payload.actions[0]}</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <ProofChip href={data.hcs.url} label={`HCS reports #${data.hcs.seq}`} />
            <ProofChip href={`/api/r/reports/${data.id}`} label="Report JSON" />
            <ProofChip href="https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.266251122" label="The paid call" />
          </div>
        </div>
      </div>
    </Frame>
  );
}
