"use client";

import { useState } from "react";
import { ArrowRight, Check, Lock, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CodeBlock, DataTag, EmptyState, Hash, Panel, ProofChip, Skeleton, btn } from "@/components/kit";
import { useLive } from "@/lib/ui/live";

const ORIGIN = "https://bunker-delta-two.vercel.app";
const SAMPLE_ID = "01M94XY9TR5AK7R45051D61J0T";
const EXAMPLES = [
  { label: "A famous token (USDC testnet)", value: "0.0.429274" },
  { label: "Our desk agent", value: "0.0.11757048" },
  { label: "An agent ENS name", value: "check.bunkerdesk.eth" },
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
const GRADE_TONE: Record<string, string> = { A: "text-good", B: "text-good", C: "text-warn", D: "text-risk", F: "text-risk" };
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
      else setRes(j);
    } catch { setErr("Network problem. Your input is kept; try again."); } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10">
      <div className="grid content-start gap-6">
        <form onSubmit={(e) => { e.preventDefault(); run(); }} className="grid gap-3">
          <label htmlFor="target" className="text-[15px] font-medium">Account, token, EVM address or ENS name</label>
          <input id="target" value={raw} onChange={(e) => { setRaw(e.target.value); setErr(null); }} placeholder="0.0.429274" autoComplete="off" spellCheck={false}
            className="h-14 w-full rounded-[4px] border border-hairline-strong bg-surface px-4 font-mono text-[16px] outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-signal" />
          <div className="flex min-h-6 items-center gap-2 text-[13px]" aria-live="polite">
            {raw && <span className={cn("inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[12px]", p.ok ? "border-good/40 text-good" : "border-hairline-strong text-muted-foreground")}>{p.ok ? <Check className="size-3" /> : <X className="size-3" />}{p.kind}</span>}
          </div>
          <button type="submit" disabled={busy || !raw} className={btn.primary + " h-12 w-full sm:w-fit"}>
            {busy ? "Reading the chain…" : "Get free grade"} {!busy && <ArrowRight className="size-4" />}
          </button>
          {err && <p role="alert" className="text-[14px] text-risk">{err}</p>}
        </form>

        {!res && !busy && (
          <div>
            <p className="mb-2 text-[13px] text-muted-foreground">Try one</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((e) => (
                <button key={e.value} onClick={() => { setRaw(e.value); run(e.value); }} className="rounded-sm border border-hairline-strong bg-surface px-3 py-2 text-left text-[13px] transition-colors hover:border-ink/40">
                  {e.label} <span className="ml-1 font-mono text-[12px] text-muted-foreground">{e.value}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {busy && <div className="grid gap-3"><Skeleton className="h-28" /><Skeleton className="h-16" /></div>}

        {res && !busy && (
          <div className="fade-up grid gap-4">
            <Panel tone="tint" pad={false}>
              <div className="flex items-center gap-5 p-5">
                <span className={cn("stamp-in flex size-20 shrink-0 items-center justify-center rounded-lg border-2 border-current bg-surface font-display text-[56px] leading-none", GRADE_TONE[res.grade])} aria-label={`Grade ${res.grade}`}>{res.grade}</span>
                <div className="min-w-0">
                  <p className="text-[13px] text-muted-foreground">{res.kind} · <span className="font-mono">{res.target}</span></p>
                  <p className={cn("text-[15px] font-medium", GRADE_TONE[res.grade])}>Grade {res.grade}, {GRADE_WORD[res.grade]}</p>
                  <p className="mt-1 text-[17px] leading-6">{res.headline}</p>
                  <div className="mt-2 flex items-center gap-3 text-[13px] text-muted-foreground"><span>{res.findings} findings</span><DataTag at={res.as_of} /></div>
                </div>
              </div>
            </Panel>
            <Panel title={<span className="inline-flex items-center gap-2"><Lock className="size-4" strokeWidth={1.75} /> Signed report, ${res.price_usdc}</span>} right={<span className="font-mono text-[12px] text-muted-foreground">x402 · USDC</span>}>
              <p className="text-[14px] leading-6 text-muted-foreground">Findings with evidence links, fixes, a plain-words summary and two post-quantum signatures, anchored on HCS. Your agent pays; there is no card form.</p>
              <div className="mt-4"><CodeBlock lang="402, then pay with any x402 client" code={`curl -i "${ORIGIN}/api/x402/check?target=${res.target}"`} /></div>
            </Panel>
          </div>
        )}
      </div>
      <div className="grid content-start gap-6"><SampleReport /></div>
    </div>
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

function SizeBars() {
  const rows = [["ECDSA (the chain)", 64, "64 B"], ["ML-DSA-65", 3309, "3,309 B"], ["SLH-DSA-128s", 7856, "7,856 B"]] as const;
  return (
    <div className="grid gap-2.5" role="img" aria-label="Signature sizes: ECDSA 64 bytes, ML-DSA-65 3,309 bytes, SLH-DSA-128s 7,856 bytes">
      {rows.map(([n, v, l], i) => (
        <div key={n} className="grid grid-cols-[110px_1fr_56px] items-center gap-3 text-[12.5px] sm:grid-cols-[130px_1fr_60px]">
          <span className="text-muted-foreground">{n}</span>
          <span className="h-2.5 bg-surface-2"><span className="block h-full origin-left bg-signal" style={{ width: `${Math.max(2, (v / 7856) * 100)}%`, animation: `fade-up 400ms var(--ease) ${i * 120}ms both` }} /></span>
          <span className="tabular text-right font-mono">{l}</span>
        </div>
      ))}
    </div>
  );
}

function SampleReport() {
  const { data, error } = useLive<Report>(`/api/r/reports/${SAMPLE_ID}`, 0);
  return (
    <Panel title="A real signed report" right={<span className="font-mono text-[11.5px] text-muted-foreground">paid on production, 6 Dec</span>}>
      {!data && !error && <div className="grid gap-3"><Skeleton className="h-10" /><Skeleton className="h-32" /></div>}
      {error && <EmptyState title="Sample report unavailable">The report route did not answer. The proofs page links the transaction.</EmptyState>}
      {data && (
        <div className="grid gap-5">
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-lg border-2 border-risk font-display text-[40px] leading-none text-risk">{data.grade}</span>
            <div><p className="text-[15px] font-medium">{data.payload.facts.name} ({data.payload.facts.symbol}) <span className="font-mono text-[12px] text-muted-foreground">{data.target}</span></p><p className="text-[14px] text-muted-foreground">{data.payload.headline}</p></div>
          </div>
          <ul className="grid gap-2">
            {data.payload.findings.map((f, i) => (
              <li key={i} className="rounded-md border border-hairline bg-surface-2/50 px-3 py-2.5 text-[13.5px] leading-5"><span className="font-medium">{f.title}</span> <span className="font-mono text-[12px] text-risk">{f.points}</span></li>
            ))}
          </ul>
          <div>
            <p className="mb-2 text-[13px] font-medium">Fix first</p>
            <p className="text-[14px] leading-6 text-muted-foreground">{data.payload.actions[0]}</p>
          </div>
          <div className="rounded-md border border-stamp/30 bg-brand-soft p-4">
            <div className="mb-3 flex items-center justify-between gap-2"><p className="inline-flex items-center gap-2 text-[13.5px] font-medium text-stamp"><ShieldCheck className="size-4" strokeWidth={1.75} /> Post-quantum signatures</p>
              <span className="font-mono text-[11.5px] text-good">{data.verification.mldsa && data.verification.slh ? "2 of 2 verify" : "check failed"}</span></div>
            <SizeBars />
            <dl className="mt-4 grid gap-1.5 text-[12.5px]">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Signer</dt><dd className="font-mono">{data.envelope.signer}.bunkerdesk.eth, key gen {data.signer_key.generation}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Payload sha384</dt><dd><Hash value={data.envelope.payload_sha384} a={8} b={6} /></dd></div>
            </dl>
          </div>
          <div className="flex flex-wrap gap-2">
            <ProofChip href={data.hcs.url} label={`HCS reports #${data.hcs.seq}`} />
            <ProofChip href={`/api/r/reports/${data.id}`} label="Report JSON" />
            <ProofChip href="https://hashscan.io/testnet/transaction/0.0.7162784%401796535681.266251122" label="The paid call" />
          </div>
        </div>
      )}
    </Panel>
  );
}
