"use client";

import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { CodeBlock, DataTag, ErrorState, ProofChip, Skeleton } from "@/components/kit";
import { useLive, ago } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

const Box = ({ title, tag, children }: { title: string; tag?: React.ReactNode; children: React.ReactNode }) => (
  <div className="rounded-sm border border-hairline bg-surface">
    <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3"><p className="text-[14px] font-medium">{title}</p>{tag}</div>
    <div className="p-4">{children}</div>
  </div>
);
const TOPICS = [["threat", "0.0.11757064"], ["reports", "0.0.11757068"], ["decisions", "0.0.11757070"], ["books", "0.0.11757073"], ["ceremony", "0.0.11757074"]] as const;

type Books = { totals: { outside_revenue: number; jobs: { paid: number; outside: number }; costs: { inference: number; data: number } }; as_of: string };
type Decision = { id: string; at: string; agent: string; kind: string; trigger: string; choice?: { action?: string }; reasons?: string[]; hcs?: { topic: string; seq: number; url: string }; txs?: { url: string; label?: string }[]; drill?: boolean };

export function HederaLive() {
  const books = useLive<Books>("/api/data/books", 15000);
  const dec = useLive<{ decisions: Decision[] }>("/api/data/decisions", 15000);
  const t = books.data?.totals;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Box title="Most Profitable Agent: the books" tag={<DataTag kind="live" at={books.data?.as_of} stale={books.stale} />}>
        {books.error && !t ? <ErrorState what="the books" onRetry={() => books.refresh()} /> : !t ? <Skeleton className="h-24" /> : (
          <dl className="grid grid-cols-3 gap-3">
            <div><dt className="text-[12.5px] text-muted-foreground">Outside revenue</dt><dd className="tabular font-display text-[34px] leading-none text-good">${t.outside_revenue.toFixed(3)}</dd></div>
            <div><dt className="text-[12.5px] text-muted-foreground">Paid jobs</dt><dd className="tabular font-display text-[34px] leading-none">{t.jobs.paid}</dd></div>
            <div><dt className="text-[12.5px] text-muted-foreground">Outside jobs</dt><dd className="tabular font-display text-[34px] leading-none">{t.jobs.outside}</dd></div>
          </dl>
        )}
        <div className="mt-4 flex flex-wrap gap-2"><ProofChip href="/live" label="Watch it live" /><ProofChip href="/books" label="Full ledger" /><ProofChip href="/api/data/books" label="Books JSON" /></div>
        <p className="mt-4 text-[12.5px] text-muted-foreground">HCS topics (every message is a signed anchor):</p>
        <div className="mt-1.5 flex flex-wrap gap-2">{TOPICS.map(([n, id]) => <ProofChip key={id} href={`https://hashscan.io/testnet/topic/${id}`} label={n} />)}</div>
      </Box>
      <Box title="Smartest DeFi Agent: latest CFO decisions" tag={<DataTag kind="live" at={dec.data ? new Date().toISOString() : null} stale={dec.stale} />}>
        {dec.error && !dec.data ? <ErrorState what="decisions" onRetry={() => dec.refresh()} /> : !dec.data ? <Skeleton className="h-24" /> : (
          <ul className="divide-y divide-hairline">
            {dec.data.decisions.slice(0, 4).map((d) => (
              <li key={d.id} className="py-2.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]">
                  <span className="font-medium">{d.agent}</span><span className="font-mono text-[12px] text-muted-foreground">{d.kind}</span>
                  {d.choice?.action && <span className="rounded-sm bg-brand-soft px-1.5 font-mono text-[11.5px] text-stamp">{d.choice.action}</span>}
                  {d.drill && <DataTag kind="drill" />}
                  <span className="ml-auto font-mono text-[11.5px] text-muted-foreground">{ago(d.at)}</span>
                </div>
                {d.reasons?.[0] && <p className="mt-1 line-clamp-2 text-[12.5px] leading-5 text-muted-foreground">{d.reasons[0]}</p>}
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {d.hcs?.url && <ProofChip href={d.hcs.url} label={`HCS seq ${d.hcs.seq}`} />}
                  {d.txs?.[0]?.url && <ProofChip href={d.txs[0].url} label="action tx" />}
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3"><ProofChip href="/decisions" label="All decisions" /></div>
      </Box>
    </div>
  );
}

type EnsData = { parent: string; names: { name: string; label: string; resolver: string | null; threat_level?: string | number; pq_status?: string; links: { ens_app: string; create_tx: string | null } }[]; eac: { agent: string; resource: string; allowed: boolean }[]; as_of: string };
const COLD = ["Resolve check.bunkerdesk.eth through the Universal Resolver", "Read its text records: endpoint, payment preference, ERC-8004 link", "Verify the operated accounts and their signed consent", "Call the endpoint. Pay what the name says. Nothing hard-coded."];

export function EnsLive() {
  const { data, error, stale, refresh } = useLive<EnsData>("/api/data/ens", 20000);
  const [step, setStep] = useState(-1);
  const [profile, setProfile] = useState<string | null>(null);
  const play = async () => {
    setProfile(null); setStep(0);
    const prof = fetch("/api/data/ens?name=check.bunkerdesk.eth").then((r) => r.json()).then((j) => JSON.stringify(j, null, 2).slice(0, 1400)).catch(() => "could not resolve right now");
    for (let i = 1; i <= COLD.length; i++) { await new Promise((r) => setTimeout(r, 900)); setStep(i); }
    setProfile(await prof);
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Box title="The cold agent" tag={<button type="button" onClick={play} className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-brand px-3 text-[13px] font-medium text-brand-ink hover:bg-brand-hover"><Play className="size-3.5" aria-hidden /> Play the cold agent</button>}>
          <ol className="space-y-2">
            {COLD.map((c, i) => (
              <li key={c} className={cn("flex gap-3 rounded-sm border px-3 py-2 text-[13.5px] transition-colors duration-300", step > i ? "border-good/40 bg-good-soft" : step === i ? "border-brand bg-brand-soft" : "border-hairline text-muted-foreground")}>
                <span className="font-mono text-[12px]">{step > i ? "done" : i + 1}</span>{c}
              </li>
            ))}
          </ol>
          {profile && <pre className="fade-up mt-3 max-h-56 overflow-auto rounded-sm bg-[#0d0e12] p-3 font-mono text-[11.5px] leading-5 text-[#e7e8ee]">{profile}</pre>}
        </Box>
        <Box title="Names, read from Sepolia right now" tag={<DataTag kind="live" at={data?.as_of} stale={stale} />}>
          {error && !data ? <ErrorState what="ENS names" onRetry={() => refresh()} /> : !data ? <Skeleton className="h-40" /> : (
            <ul className="divide-y divide-hairline">
              {data.names.map((n) => (
                <li key={n.name} className="flex items-center justify-between gap-3 py-2">
                  <a href={n.links.ens_app} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[13px] text-signal hover:underline">{n.name}<ArrowUpRight className="size-3" aria-hidden /></a>
                  <span className="font-mono text-[11.5px] text-muted-foreground">{n.threat_level != null ? `threat.level ${n.threat_level} · ` : ""}pq {n.pq_status ?? "?"}</span>
                </li>
              ))}
            </ul>
          )}
        </Box>
      </div>
      {data && (
        <Box title="Who may write which record (checked on-chain)">
          <ul className="grid gap-1.5 sm:grid-cols-2">{data.eac.map((e, i) => <li key={i} className="flex items-center justify-between gap-2 rounded-sm bg-surface-2 px-3 py-1.5 text-[13px]"><span><span className="font-medium">{e.agent}</span> <span className="font-mono text-[12px] text-muted-foreground">{e.resource}</span></span><span className={e.allowed ? "text-good" : "text-risk"}>{e.allowed ? "may write" : "denied"}</span></li>)}</ul>
        </Box>
      )}
    </div>
  );
}

type Blox = { vaults: { key: string; label: string; address: string; links: { basescan: string } }[]; events: { id: number; vault: string; kind: string; status: string; inner_status: string | null; at: string; drill: boolean; link?: string }[]; as_of?: string };
export function BloxLive() {
  const { data, error, stale, refresh } = useLive<Blox>("/api/data/blox", 20000);
  const rej = data?.events.filter((e) => e.status === "reverted") ?? [];
  const lock = data?.events.filter((e) => /lockdown/.test(e.kind) && e.status === "success") ?? [];
  const row = (e: Blox["events"][number]) => (
    <li key={e.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 text-[13px]">
      <span className={cn("rounded-sm px-1.5 font-mono text-[11.5px]", e.status === "reverted" ? "bg-risk-soft text-risk" : "bg-good-soft text-good")}>{e.inner_status ?? e.status}</span>
      <span className="font-mono text-[12px]">{e.kind}</span>
      {e.drill && <DataTag kind="drill" />}
      <span className="ml-auto font-mono text-[11.5px] text-muted-foreground">{ago(e.at)}</span>
      {e.link && <ProofChip href={e.link} label="BaseScan" />}
    </li>
  );
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Box title="Rejected on-chain by the vault" tag={<DataTag kind="live" at={data?.as_of} stale={stale} />}>
        {error && !data ? <ErrorState what="vault events" onRetry={() => refresh()} /> : !data ? <Skeleton className="h-32" /> : (
          <><p className="mb-1 text-[12.5px] text-muted-foreground">NoPermission, TargetNotWhitelisted and a stale nonce. The first set are drill attempts and are labelled DRILL.</p><ul className="divide-y divide-hairline">{rej.slice(0, 8).map(row)}</ul></>
        )}
      </Box>
      <Box title="Lockdown and the vaults">
        {!data ? <Skeleton className="h-32" /> : (
          <>
            <ul className="divide-y divide-hairline">{lock.slice(0, 4).map(row)}</ul>
            <p className="mb-1 mt-4 text-[12.5px] text-muted-foreground">Vaults on Base Sepolia</p>
            <div className="flex flex-wrap gap-2">{data.vaults.map((v) => <ProofChip key={v.key} href={v.links.basescan} label={v.label} />)}</div>
          </>
        )}
      </Box>
    </div>
  );
}

export function Verify({ code }: { code: string }) { return <CodeBlock code={code} title="verify in 60 seconds" />; }
