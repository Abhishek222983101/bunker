"use client";
import { useState } from "react";
import { Check, X } from "lucide-react";
import {DataTag, EmptyState, Hash, ProofChip, Skeleton, Tabs } from "@/components/kit";
import { Card, Head, VisStyles } from "@/components/check/vis";
import { ago, useLive } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Ens = {
  parent: string; user_registry: string; as_of: string;
  names: { name: string; label: string; resolver: string; threat_level?: string; pq_status: string; links: { ens_app: string; create_tx: string } }[];
  eac: { agent: string; resource: string; allowed: boolean; account: string }[];
  erc8004: Record<string, { agentId: string; chainId: number; hashscan: string }>;
  txs: Record<string, string>;
};
type Blox = {
  official: { factory: string; link: string };
  roles: { owner: string; broadcaster: string; recovery: string; agent_requester: string; reviewer: string };
  vaults: { key: string; name: string; address: string; links: { basescan: string; mint: string } }[];
  events: { id: number; vault: string; kind: string; status: string; inner_status: string | null; at: string; drill: boolean; tx: string; link: string }[];
};
type Fleet = { accounts: { agent: string; id: string; hbar_tinybars: string; usdc_micro: string; links: { hashscan: string } }[]; topics: { name: string; id: string; poster: string; last_seq: number; links: { hashscan: string } }[]; as_of: string };

export function FleetClient() {
  const ens = useLive<Ens>("/api/data/ens", 30000);
  const blox = useLive<Blox>("/api/data/blox", 30000);
  const fleet = useLive<Fleet>("/api/data/fleet", 30000);
  const [tab, setTab] = useState("ens");
  return (
    <div className="grid gap-16 md:gap-24"><VisStyles />
      <div className="lg:hidden"><Tabs value={tab} onChange={setTab} tabs={[{ id: "ens", label: "ENS agents" }, { id: "blox", label: "Vaults" }, { id: "hedera", label: "Hedera" }]} /></div>
      <div className="grid gap-16 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className={cn("grid content-start gap-16", tab !== "ens" && "hidden lg:grid")}><EnsSection q={ens} /></div>
        <div className={cn("grid content-start gap-16", tab === "ens" && "hidden lg:grid")}>
          <div className={cn(tab === "hedera" && "hidden lg:block")}><VaultSection q={blox} /></div>
          <div className={cn(tab === "blox" && "hidden lg:block")}><HederaSection q={fleet} /></div>
        </div>
      </div>
      {ens.data && <RoleMatrix ens={ens.data} />}
    </div>
  );
}

function EnsSection({ q }: { q: ReturnType<typeof useLive<Ens>> }) {
  const d = q.data;
  return (
    <section>
      <Head sub={`Each agent has its own name and its own resolver on ENS Sepolia, under ${d?.parent ?? "bunkerdesk.eth"}.`}>Agent names</Head>
      {!d && !q.error && <Skeleton className="h-64" />}
      {q.error && !d && <EmptyState title="ENS did not answer">The Sepolia RPC may be slow. Try again in a moment.</EmptyState>}
      <div className="grid gap-3 sm:grid-cols-2">
        {d?.names.map((n) => {
          const reg = d.erc8004[n.label];
          const test = n.label.includes("testcustomer");
          return (
            <Card key={n.name} className="fade-up" title={<a href={n.links.ens_app} target="_blank" rel="noreferrer" className="font-mono text-[15px] hover:text-signal">{n.name}</a>} right={test ? <DataTag kind="demo" /> : <DataTag at={d.as_of} />}>
              <dl className="grid gap-2 text-[15px]">
                <Row k="pq.status" v={<span className={cn("font-mono", n.pq_status === "ok" ? "text-good" : "text-warn")}>{n.pq_status}</span>} />
                {n.threat_level != null && <Row k="threat.level" v={<span className="font-mono">{n.threat_level}</span>} />}
                <Row k="resolver" v={<Hash value={n.resolver} a={6} b={4} href={`https://sepolia.etherscan.io/address/${n.resolver}`} />} />
                {reg && <Row k="ERC-8004" v={<a href={reg.hashscan} target="_blank" rel="noreferrer" className="font-mono text-signal underline-offset-4 hover:underline">agent #{reg.agentId}</a>} />}
              </dl>
              <div className="mt-3 flex gap-2"><ProofChip href={n.links.ens_app} /><ProofChip href={n.links.create_tx} label="created" /></div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>;

function RoleMatrix({ ens }: { ens: Ens }) {
  const agents = [...new Set(ens.eac.map((e) => e.agent))];
  const res = [...new Set(ens.eac.map((e) => e.resource))];
  const ok = (a: string, r: string) => ens.eac.find((e) => e.agent === a && e.resource === r);
  return (
    <section>
      <Head sub="Enhanced Access Control: which agent may write which record. A forbidden write reverts on-chain.">Who may edit what</Head>
      <div className="overflow-x-auto rounded-[2px] border border-hairline-strong bg-surface">
        <table className="w-full min-w-[480px] text-[16px]">
          <thead><tr className="border-b border-hairline bg-surface-2/60 text-left"><th className="px-4 py-2.5 font-medium">Agent</th>{res.map((r) => <th key={r} className="px-4 py-2.5 font-mono text-[14px] font-medium">{r}</th>)}</tr></thead>
          <tbody>{agents.map((a) => (
            <tr key={a} className="border-b border-hairline last:border-b-0"><td className="px-4 py-3 font-medium">{a}</td>
              {res.map((r) => { const c = ok(a, r); return <td key={r} className="px-4 py-3">{!c ? <span className="text-muted-foreground">·</span> : c.allowed ? <span className="inline-flex items-center gap-1 text-good"><Check className="size-4" strokeWidth={2.5} /> may</span> : <span className="inline-flex items-center gap-1 text-risk"><X className="size-4" strokeWidth={2.5} /> reverts</span>}</td>; })}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <ProofChip href={ens.txs["eac-revert:pq.next"]} label="watch to pq.next: reverted" />
        <ProofChip href={ens.txs["eac-revert:addr(60)"]} label="watch to addr(60): reverted" />
        <ProofChip href={ens.txs["threat.level"]} label="watch sets threat.level: allowed" />
        <ProofChip href={ens.txs["h5:backup-write"]} label="shared right: watch-backup writes" />
      </div>
      <p className="mt-3 text-[14px] text-muted-foreground">The revert reason is EACUnauthorizedAccountRoles. Open the first chip to see it.</p>
    </section>
  );
}

const KIND_LABEL = (k: string) => k.replace(/\./g, " ").replace(/-/g, " ");
function VaultSection({ q }: { q: ReturnType<typeof useLive<Blox>> }) {
  const d = q.data;
  const [which, setWhich] = useState<string | null>(null);
  return (
    <section>
      <Head sub="Two Bloxchain vaults on Base Sepolia with split roles. No single key holds both a sign and an execute half.">Vaults</Head>
      {!d && !q.error && <Skeleton className="h-64" />}
      {q.error && !d && <EmptyState title="Vault data did not load" />}
      <div className="grid gap-3">
        {d?.vaults.map((v) => {
          const ev = d.events.filter((e) => e.vault.toLowerCase() === v.address.toLowerCase());
          const pending = ev.filter((e) => e.inner_status === "PENDING").length;
          const open = which === v.key;
          return (
            <Card key={v.key} title={v.name} right={<span className="font-mono text-[13.5px] text-muted-foreground">{ev.length} events · {pending} pending-type</span>}>
              <p className="flex flex-wrap items-center gap-2 text-[15px]"><Hash value={v.address} a={8} b={6} href={v.links.basescan} /></p>
              <ul className="mt-3 grid gap-1.5">
                {ev.slice(0, open ? 30 : 5).map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 text-[15px]">
                    <span className="flex min-w-0 items-center gap-2"><span className={cn("inline-block size-1.5 shrink-0 rounded-full", e.status === "reverted" ? "bg-risk" : "bg-good")} /><span className="truncate">{KIND_LABEL(e.kind)}</span>{e.drill && <DataTag kind="drill" />}</span>
                    <span className="flex shrink-0 items-center gap-2"><span className={cn("font-mono text-[13px]", e.status === "reverted" ? "text-risk" : "text-muted-foreground")}>{e.inner_status ?? e.status}</span><a href={e.link} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-signal" aria-label="open tx">↗</a></span>
                  </li>
                ))}
              </ul>
              {ev.length > 5 && <button onClick={() => setWhich(open ? null : v.key)} className="mt-3 text-[15px] text-signal underline underline-offset-4">{open ? "Show less" : `Show all ${ev.length}`}</button>}
              {ev.length === 0 && <p className="text-[15px] text-muted-foreground">None pending.</p>}
            </Card>
          );
        })}
      </div>
      {d && (
        <Card className="mt-3" title="Roles on both vaults">
          <dl className="grid gap-2 text-[15px]">
            {([["OWNER", d.roles.owner, "setup scripts only"], ["BROADCASTER", d.roles.broadcaster, "relays signed meta-transactions"], ["RECOVERY", d.roles.recovery, "paper key"], ["AGENT_REQUESTER", d.roles.agent_requester, "request only"], ["REVIEWER", d.roles.reviewer, "the Bunker Key phone: approve or cancel"]] as const).map(([k, a, w]) => (
              <div key={k} className="grid grid-cols-[120px_1fr] items-baseline gap-3"><dt className="font-mono text-[13.5px] text-muted-foreground">{k}</dt><dd className="flex flex-wrap items-center gap-2"><Hash value={a} a={6} b={4} href={`https://sepolia.basescan.org/address/${a}`} /><span className="text-muted-foreground">{w}</span></dd></div>
            ))}
          </dl>
          <div className="mt-3"><ProofChip href={d.official.link} label="Official BasicFactory" /></div>
        </Card>
      )}
    </section>
  );
}

function HederaSection({ q }: { q: ReturnType<typeof useLive<Fleet>> }) {
  const d = q.data;
  return (
    <section>
      <Head sub="Four agent accounts, five HCS topics, and the vault and sealed accounts.">Hedera</Head>
      {!d && !q.error && <Skeleton className="h-48" />}
      {d && (
        <div className="grid gap-3">
          <Card title="HCS topics" right={<DataTag at={d.as_of} />} pad={false}>
            <ul>{d.topics.map((t) => <li key={t.id} className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-2.5 text-[15px] last:border-b-0"><span><b className="font-medium">{t.name}</b> <span className="text-muted-foreground">posted by {t.poster}</span></span><span className="flex items-center gap-2"><span className="tabular font-mono text-[14px]">#{t.last_seq}</span><ProofChip href={t.links.hashscan} label={t.id} /></span></li>)}</ul>
          </Card>
          <Card title="Vault and sealed accounts">
            <ul className="grid gap-2 text-[15px]">
              <li className="flex items-center justify-between gap-3"><span>Vault <span className="text-muted-foreground">2 of 2: guard and phone</span></span><ProofChip href="https://hashscan.io/testnet/account/0.0.11758134" label="0.0.11758134" /></li>
              <li className="flex items-center justify-between gap-3"><span>sealed-1 <span className="text-muted-foreground">never signed</span></span><ProofChip href="https://hashscan.io/testnet/account/0.0.11758135" label="0.0.11758135" /></li>
              <li className="flex items-center justify-between gap-3"><span>sealed-2 <span className="text-muted-foreground">never signed</span></span><ProofChip href="https://hashscan.io/testnet/account/0.0.11758139" label="0.0.11758139" /></li>
            </ul>
          </Card>
          <p className="text-[14px] text-muted-foreground">Agent accounts: {d.accounts.map((a) => `${a.agent} ${a.id}`).join(" · ")}. Updated {ago(d.as_of)}.</p>
        </div>
      )}
    </section>
  );
}
