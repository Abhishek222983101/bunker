"use client";

import { useMemo } from "react";
import { Anchor, Bitcoin, FileSearch, FileText, Landmark, LineChart, Link2, ScrollText, Shield, Stamp, Siren, KeyRound } from "lucide-react";
import RevopsPipelineHero, { type PartnerLogo, type PipelineNode, type QueryPreset } from "./pipeline-hero";
import { LEVELS, useLive, type ThreatData } from "@/lib/ui/live";

/* The hero shell, wires and motion are the 21st.dev "RevOps Pipeline Hero" as used on NiryatIQ. Node ids are fixed by its path
   layout; every name, icon and line below is Bunker's. The result lists are built from live data. */
const ic = "size-[18px] text-foreground";
const sw = 1.6;

const SOURCES: PipelineNode[] = [
  { id: "salesforce", name: "Advisories", role: "source", status: "CISA, NSA, NIST", category: "Official", icon: <Landmark className={ic} strokeWidth={sw} /> },
  { id: "intercom", name: "Papers", role: "source", status: "arXiv, IACR ePrint", category: "Research", icon: <FileText className={ic} strokeWidth={sw} /> },
  { id: "segment", name: "Market odds", role: "source", status: "Polymarket Q-Day", category: "Market", icon: <LineChart className={ic} strokeWidth={sw} /> },
  { id: "mailchimp", name: "Canary", role: "source", status: "Optional tripwire", category: "Proof", icon: <Bitcoin className={ic} strokeWidth={sw} /> },
  { id: "snowflake", name: "Chain keys", role: "source", status: "Mirror node, ENS", category: "Targets", icon: <Link2 className={ic} strokeWidth={sw} /> },
];

const DESTS: PipelineNode[] = [
  { id: "slack", name: "Check", role: "destination", status: "$0.01 over x402", category: "Sell", icon: <FileSearch className={ic} strokeWidth={sw} /> },
  { id: "linkedin", name: "Threat feed", role: "destination", status: "$0.001 over x402", category: "Sell", icon: <Siren className={ic} strokeWidth={sw} /> },
  { id: "hubspot", name: "Notary", role: "destination", status: "$0.0025 over x402", category: "Sell", icon: <Stamp className={ic} strokeWidth={sw} /> },
  { id: "salesforce-dest", name: "Exits", role: "destination", status: "Committed by a human", category: "Move", icon: <KeyRound className={ic} strokeWidth={sw} /> },
];

const dot = (tone: "ok" | "warn" | "risk" | "info") => {
  const c = { ok: "bg-[var(--good)]", warn: "bg-[var(--warn)]", risk: "bg-[var(--risk)]", info: "bg-[var(--signal)]" }[tone];
  return <span className="flex size-4 items-center justify-center"><span className={`size-2 rounded-full ${c}`} /></span>;
};
const ICON = { shield: <Shield className="size-3.5" strokeWidth={2} />, scroll: <ScrollText className="size-3.5" strokeWidth={2} />, anchor: <Anchor className="size-3.5" strokeWidth={2} /> };
void ICON;

const ISSUERS = ["Hedera", "ENS", "Bloxchain", "x402", "ML-DSA-65", "SLH-DSA"];
const PARTNERS: PartnerLogo[] = ISSUERS.map((n) => ({ id: n, name: n, logo: <span className="text-[15px] font-semibold tracking-[-0.01em]">{n}</span> }));

type Board = { rows: { grade: string; account: string; headline: string }[] };

export function PipelineHero() {
  const { data: t } = useLive<ThreatData>("/api/data/threat", 30000);
  const { data: lb } = useLive<Board>("/api/data/agents/leaderboard", 60000);

  const presets: QueryPreset[] = useMemo(() => {
    const c = t?.current;
    const lvl = c ? LEVELS[c.level] : null;
    const threat: QueryPreset = {
      id: "threat",
      label: "What is the threat level?",
      segments: [{ text: "What is the " }, { text: "post-quantum threat level", bold: true }, { text: " right now?" }],
      activeSourceIds: ["salesforce", "intercom", "segment"],
      activeDestinationIds: ["linkedin", "salesforce-dest"],
      contacts: c
        ? [
            { id: "t1", name: `${lvl!.code} ${lvl!.label}, score ${c.score}`, company: "", lastSeen: "", avatar: dot(c.level >= 2 ? "warn" : "info") },
            ...(c.market ? [{ id: "t2", name: `Polymarket: ${(c.market.probability * 100).toFixed(1)}% by end-2027`, company: "", lastSeen: "", avatar: dot("info") }] : []),
            ...c.sources.slice(0, 3).map((s, i) => ({ id: `ts${i}`, name: `${s.source}: ${s.title.slice(0, 44)}${s.title.length > 44 ? "…" : ""}`, company: "", lastSeen: "", avatar: dot(s.severity >= 2 ? "warn" : "ok") })),
          ]
        : [{ id: "t0", name: "Reading the feeds…", company: "", lastSeen: "", avatar: dot("info") }],
    };
    const rows = lb?.rows ?? [];
    const check: QueryPreset = {
      id: "check",
      label: "Is this counterparty exposed?",
      segments: [{ text: "Is " }, { text: "this agent's key", bold: true }, { text: " quantum-exposed before I pay it?" }],
      activeSourceIds: ["snowflake", "salesforce"],
      activeDestinationIds: ["slack", "hubspot"],
      contacts: rows.length
        ? rows.slice(0, 5).map((r, i) => ({ id: `c${i}`, name: `Grade ${r.grade}: ${r.account}`, company: "", lastSeen: "", avatar: dot(r.grade <= "B" ? "ok" : r.grade === "C" ? "warn" : "risk") }))
        : [{ id: "c0", name: "Grade A–F with evidence links", company: "", lastSeen: "", avatar: dot("info") }],
    };
    const exits: QueryPreset = {
      id: "exits",
      label: "Where does the money go at L3?",
      segments: [{ text: "At " }, { text: "L3", bold: true }, { text: ", where does the treasury go?" }],
      activeSourceIds: ["mailchimp", "salesforce", "intercom"],
      activeDestinationIds: ["salesforce-dest", "linkedin"],
      contacts: [
        { id: "e1", name: "Hedera: vault to sealed-1, phone co-signs", company: "", lastSeen: "", avatar: dot("ok") },
        { id: "e2", name: "Base: Bloxchain lockdown across vaults", company: "", lastSeen: "", avatar: dot("ok") },
        { id: "e3", name: "ENS: pq.status becomes evacuating", company: "", lastSeen: "", avatar: dot("ok") },
        { id: "e4", name: "The owner gets a phone call", company: "", lastSeen: "", avatar: dot("warn") },
        { id: "e5", name: "No agent names a new destination", company: "", lastSeen: "", avatar: dot("risk"), dimmed: true },
      ],
    };
    return [threat, check, exits];
  }, [t, lb]);

  return (
    <RevopsPipelineHero
      showNavbar={false}
      headline="When the math under the agent economy cracks, Bunker moves first."
      subtitle="Agents can pull the alarm. They can never pick the exit. Bunker watches the evidence, sells post-quantum checks to other agents over x402, and moves its own money only through exits a human committed in advance."
      ctaLabel="Start the judge tour"
      ctaHref="/live?tour=1"
      secondaryCtaLabel="Run a free check"
      secondaryCtaHref="/check"
      connectLabel="Watch"
      syncLabel="Act"
      sources={SOURCES}
      destinations={DESTS}
      presets={presets}
      defaultPresetId="threat"
      showPartnerStrip={false}
      backedByLabel="Built on"
      partners={PARTNERS}
      animatePulses
    />
  );
}
