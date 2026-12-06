"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ProofChip, btn } from "@/components/kit";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { cn } from "@/lib/utils";

/* Each sponsor card: the thesis role in one line, a looping drawing of the integration, three proof chips, one button. */
function useTick(ms: number, n: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(id);
  }, [ms, n]);
  return i;
}

function HederaViz() {
  return (
    <div className="grid gap-3 font-mono text-[14px]">
      <div className="flex items-center gap-3">
        <span className="rounded-md border border-hairline-strong bg-surface px-2.5 py-1.5">buyer</span>
        <div className="relative h-6 flex-1 overflow-hidden" style={{ ["--run" as string]: "110px" }}>
          {[0, 0.5, 1].map((d) => <span key={d} className="coin-run absolute left-0 top-0.5 size-4 rounded-full border-2 border-brand bg-brand-soft" style={{ animationDelay: `${d}s` }} />)}
        </div>
        <span className="rounded-md border border-brand bg-brand-soft px-2.5 py-1.5 text-brand">desk</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="rounded-md border border-hairline-strong bg-surface px-2.5 py-1.5">vault A</span>
        <svg viewBox="0 0 100 10" className="h-3 flex-1"><path d="M0 5h92" className="dg-wire-live stroke-ink/60" strokeWidth="1.5" fill="none" /><path d="M88 1l8 4-8 4" className="stroke-ink/60" strokeWidth="1.5" fill="none" /></svg>
        <span className="rounded-md border border-hairline-strong bg-surface px-2.5 py-1.5">sealed B</span>
      </div>
      <p className="text-muted-ink">x402 in · scheduled exit out · 2 of 2 keys</p>
    </div>
  );
}
function EnsViz() {
  const i = useTick(1500, 4);
  const rows = ["pq.key", "pq.next", "agent-endpoint[mcp]"];
  return (
    <div className="grid gap-2 font-mono text-[14px]">
      <p className="text-muted-ink">check.bunkerdesk.eth</p>
      {rows.map((r, k) => (
        <p key={r} className={cn("flex items-center justify-between rounded-md border px-3 py-1.5 transition-colors duration-200", i === k ? "border-brand bg-brand-soft" : "border-hairline bg-surface")}>
          <span>{r}</span><span className="text-muted-ink">{i === k ? "read" : "set"}</span>
        </p>
      ))}
      <p key={i} className={cn("rounded-md border px-3 py-1.5 text-center transition-opacity", i === 3 ? "shake-x border-risk bg-risk-soft text-risk" : "border-transparent text-muted-ink")}>{i === 3 ? "agent edits pq.next: reverts" : "agents read, never write"}</p>
    </div>
  );
}
function BloxViz() {
  const i = useTick(1400, 4);
  const calls = [["vault.lockdown()", true], ["vault.tighten(rule)", true], ["vault.withdraw(to)", false], ["wrong target", false]] as const;
  return (
    <div className="grid gap-2 font-mono text-[14px]">
      <p className="text-muted-ink">role: guard · target + selector</p>
      {calls.map(([c, ok], k) => (
        <p key={c} className={cn("flex items-center justify-between rounded-md border px-3 py-1.5 transition-colors duration-200", i === k ? (ok ? "border-good bg-good-soft" : "shake-x border-risk bg-risk-soft") : "border-hairline bg-surface")}>
          <span>{c}</span><span className={ok ? "text-good" : "text-risk"}>{i === k ? (ok ? "allowed" : "reverts") : ok ? "ok" : "no"}</span>
        </p>
      ))}
    </div>
  );
}

const CARDS = [
  {
    name: "Hedera", href: "/hedera", role: "Where the money moves", line: "Checks are paid in over x402. The exit leaves as a scheduled transfer that needs two keys.",
    viz: <HederaViz />,
    chips: [["https://hashscan.io/testnet/account/0.0.11757048", "Desk account"], ["https://hashscan.io/testnet/schedule/0.0.11759370", "Exit schedule"], ["/decisions", "Decisions on HCS"]],
  },
  {
    name: "ENS", href: "/ens", role: "Who the agent is", line: "The name carries the key, the next key and the endpoint. An agent can read them and cannot rewrite them.",
    viz: <EnsViz />,
    chips: [["https://sepolia.app.ens.domains/bunkerdesk.eth", "bunkerdesk.eth"], ["https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947", "Forbidden edit reverts"], ["/fleet", "Records and roles"]],
  },
  {
    name: "Bloxchain", href: "/bloxchain", role: "What the agent may touch", line: "Roles gate target and selector. The guard can tighten and lock down, never withdraw.",
    viz: <BloxViz />,
    chips: [["https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7", "Wrong target reverts"], ["https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6", "Vault on BaseScan"], ["/fleet", "Role matrix"]],
  },
] as const;

export function Sponsors() {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {CARDS.map((c) => (
        <CornerFrame key={c.name} className="flex flex-col border border-hairline">
          <div className="flex flex-1 flex-col p-6 pt-12 md:p-8 md:pt-12">
            <p className="font-mono text-[13px] text-muted-ink">{c.role}</p>
            <h3 className="font-display mt-1 text-[48px] leading-none md:text-[56px]">{c.name}</h3>
            <p className="mt-4 text-[17px] leading-[1.55]">{c.line}</p>
            <div className="mt-6 min-h-[168px] rounded-lg border border-hairline bg-background/80 p-4">{c.viz}</div>
            <div className="mt-6 flex flex-wrap gap-2">{c.chips.map(([h, l]) => <ProofChip key={l} href={h} label={l} />)}</div>
            <Link href={c.href} className={cn(btn.primary, "mt-8 h-12 justify-center px-6 text-[16px]")}>See how {c.name} is used <ArrowRight className="size-4" /></Link>
          </div>
        </CornerFrame>
      ))}
    </div>
  );
}
