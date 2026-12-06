"use client";

import { useState } from "react";
import { Check, Loader2, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { btn } from "@/components/kit";

const SAMPLE_ID = "01M94XY9TR5AK7R45051D61J0T";
const ULID = /^[0-9A-HJKMNP-TV-Z]{26}$/;

type Result = { ok: boolean; payload_matches?: boolean; key_id_matches?: boolean; ml_dsa_65?: boolean; slh_dsa_sha2_128s?: boolean | "pending"; reasons: string[]; error?: string };
type Wasm = { verify_envelope: (record: string, keys: string) => string };

let wasmP: Promise<Wasm> | null = null;
/** The WASM glue is a static file in /public, so it is loaded at runtime, not bundled. */
function loadWasm(): Promise<Wasm> {
  wasmP ??= (async () => {
    const glue = "/wasm/pqverify/pqverify.js";
    const m = (await import(/* webpackIgnore: true */ glue)) as Wasm & { default: (o: { module_or_path: string }) => Promise<unknown> };
    await m.default({ module_or_path: "/wasm/pqverify/pqverify_bg.wasm" });
    return m;
  })();
  return wasmP;
}

async function getJson(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} returned ${r.status}`);
  return r.json();
}

export function VerifyClient() {
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [meta, setMeta] = useState<{ signer: string; kind: string; keyId: string; ms: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function run(input?: string) {
    const text = (input ?? raw).trim();
    if (!text) { setErr("Paste a report id or the report JSON."); return; }
    setBusy(true); setErr(null); setRes(null); setMeta(null);
    try {
      let rec: { envelope?: { signer?: string; kind?: string; key_id?: string } };
      if (text.startsWith("{")) rec = JSON.parse(text);
      else {
        const id = text.match(/[0-9A-HJKMNP-TV-Z]{26}/)?.[0];
        if (!id || !ULID.test(id)) throw new Error("That is not a report id (26 characters) or JSON.");
        rec = await getJson(`/api/r/reports/${id}`);
      }
      const env = rec.envelope;
      if (!env?.signer) throw new Error("No envelope found in that input.");
      // Keys always come from the key endpoint, never from the record being checked.
      const keys = await getJson(`/api/r/keys/${env.signer}`);
      const wasm = await loadWasm();
      const t0 = performance.now();
      const out = JSON.parse(wasm.verify_envelope(JSON.stringify(rec), JSON.stringify(keys))) as Result;
      setMeta({ signer: env.signer, kind: env.kind ?? "?", keyId: env.key_id ?? "?", ms: Math.round(performance.now() - t0) });
      setRes(out);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Verification failed to run.");
    } finally { setBusy(false); }
  }

  const slh = res?.slh_dsa_sha2_128s;
  const ticks: { label: string; sub: string; state: "ok" | "bad" | "wait" }[] = res ? [
    { label: "Payload hash", sub: "SHA-384 of the RFC 8785 canonical payload", state: res.payload_matches && res.key_id_matches ? "ok" : "bad" },
    { label: "ML-DSA-65", sub: "FIPS 204 lattice signature", state: res.ml_dsa_65 ? "ok" : "bad" },
    { label: "SLH-DSA-128s", sub: "FIPS 205 hash-based signature", state: slh === true ? "ok" : slh === "pending" ? "wait" : "bad" },
  ] : [];

  return (
    <div className="grid gap-8">
      <CornerFrame label="report">
        <form onSubmit={(e) => { e.preventDefault(); run(); }} className="grid gap-4 p-6 md:p-10">
          <label htmlFor="report" className="sr-only">Report id or JSON</label>
          <textarea id="report" value={raw} onChange={(e) => { setRaw(e.target.value); setErr(null); }} rows={4} spellCheck={false}
            placeholder={`Report id, e.g. ${SAMPLE_ID}, or paste the JSON`}
            className="w-full resize-y rounded-[3px] border-2 border-ink/80 bg-surface px-5 py-4 font-mono text-[15px] outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-signal md:text-[17px]" />
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={busy} className={cn(btn.primary, "inline-flex items-center gap-2")}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />} Verify
            </button>
            <button type="button" disabled={busy} onClick={() => { setRaw(SAMPLE_ID); run(SAMPLE_ID); }} className={btn.ghost}>Try the sample report</button>
          </div>
          {err && <p role="alert" className="font-mono text-[14px] text-[var(--risk)]">{err}</p>}
        </form>
      </CornerFrame>

      {res && (
        <CornerFrame label={res.ok ? "verified" : "failed"}>
          <div className="grid gap-8 p-6 md:p-10" aria-live="polite">
            {res.error ? (
              <p className="font-mono text-[15px] text-[var(--risk)]">{res.error}</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {ticks.map((t) => (
                  <div key={t.label} className="grid justify-items-start gap-3 border border-hairline bg-surface p-5">
                    <span className={cn("grid size-16 place-items-center rounded-full border-2 md:size-20",
                      t.state === "ok" ? "border-[var(--good)] text-[var(--good)]" : t.state === "wait" ? "border-[var(--warn)] text-[var(--warn)]" : "border-[var(--risk)] text-[var(--risk)]")}>
                      {t.state === "bad" ? <X className="size-9 md:size-11" strokeWidth={2.5} /> : t.state === "wait" ? <Loader2 className="size-9 md:size-11" strokeWidth={2.5} /> : <Check className="size-9 md:size-11" strokeWidth={2.5} />}
                    </span>
                    <div>
                      <p className="font-display text-[22px] leading-tight">{t.label}</p>
                      <p className="font-mono text-[12px] text-muted-ink">{t.state === "wait" ? "countersignature not attached yet" : t.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {res.reasons.length > 0 && !res.error && (
              <ul className="grid gap-1 font-mono text-[13px] text-[var(--risk)]">{res.reasons.map((r) => <li key={r}>- {r}</li>)}</ul>
            )}
            <p className="font-mono text-[13px] text-muted-ink">
              Recomputed in your browser, no server trust.
              {meta && <> Signer <b>{meta.signer}</b>, kind <b>{meta.kind}</b>, key <b>{meta.keyId}</b>, {meta.ms} ms in WebAssembly.</>}
            </p>
          </div>
        </CornerFrame>
      )}
      <p className="max-w-[70ch] text-[14px] text-muted-ink">
        The same check runs from a terminal: <code className="font-mono">pqverify https://bunker-delta-two.vercel.app/api/r/reports/&lt;id&gt;</code>. The verifier is a separate Rust crate (<code className="font-mono">crates/pqverify</code>) that shares no code with the signer.
      </p>
    </div>
  );
}
