"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, X, FileSearch, Rocket, KeyRound, Siren } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Marquee } from "@/components/ui/marquee";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { Eyebrow } from "./Frame";
import { CodeBlock, DataTag, ProofChip, Stat, Tabs, btn } from "@/components/kit";
import { useLive } from "@/lib/ui/live";

/* ---------------- why now: two real statements, quoted exactly ---------------- */
export function WhyNow() {
  return (
    <div>
      <Eyebrow>Why now</Eyebrow>
      <h2 className="font-display max-w-[18ch] text-[40px] leading-[0.98] text-balance md:text-[60px]">Two statements, three days apart.</h2>
      <div className="mt-8 grid gap-4 md:mt-12 md:grid-cols-2">
        <Quote
          who="US government (ONCD, NSA, CISA)"
          date="2 Dec 2026"
          quote="Our current assessment, in consultation with these technology companies, is that recent SI advances do not present an immediate and widespread threat to that cryptography. However, … it is incumbent upon industry and the government to work together to expeditiously upgrade our digital infrastructure."
          href="https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities"
        />
        <Quote
          who="OpenAI and Anthropic"
          date="5 Dec 2026"
          quote="OpenAI and Anthropic are aggressively bringing forward the migration of our own systems from several years out to the first half of 2027 with critical systems finishing migration earlier."
          href="https://openai.com/index/joint-statement-recent-advances-cryptography/"
        />
      </div>
      <p className="mt-6 max-w-[64ch] text-[15px] leading-7 text-muted-foreground">
        Both say it is not an immediate threat, and both say move faster. Bunker does not claim a break is coming. It reads this kind of evidence, publishes a level, and keeps its own exits ready. The CISA statement is already in our watch agent&apos;s feed.{" "}
        <Link href="/threat" className="text-signal underline underline-offset-4">See the level</Link>.
      </p>
    </div>
  );
}
function Quote({ who, date, quote, href }: { who: string; date: string; quote: string; href: string }) {
  return (
    <figure className="flex flex-col justify-between rounded-lg border border-hairline bg-surface p-5 md:p-6">
      <blockquote className="text-[16px] leading-7">“{quote}”</blockquote>
      <figcaption className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted-foreground">
        <span>{who} · {date}</span>
        <ProofChip href={href} label="Read the statement" />
      </figcaption>
    </figure>
  );
}

/* ---------------- marquee: what we actually use ---------------- */
const USED = ["Hedera", "x402", "HCS", "Schedules", "SaucerSwap", "Bonzo", "ENSv2", "ERC-8004", "Bloxchain", "ML-DSA-65", "SLH-DSA", "MCP"];
export function UsedMarquee() {
  return (
    <section aria-label="What Bunker is built with" className="border-t border-hairline">
      <div className="mx-auto flex w-full max-w-[1200px] items-center gap-6 border-x border-hairline py-5 pl-5 md:pl-10">
        <p className="hidden shrink-0 text-[13px] text-muted-foreground md:block">What we actually use</p>
        <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <Marquee pauseOnHover className="[--duration:40s] [--gap:0.75rem] p-0">
            {USED.map((n) => (
              <span key={n} className="inline-flex items-center rounded-full border border-hairline bg-surface px-3.5 py-1.5 font-mono text-[12.5px] whitespace-nowrap">{n}</span>
            ))}
          </Marquee>
        </div>
      </div>
    </section>
  );
}

/* ---------------- live numbers ---------------- */
type Books = { totals: { outside_revenue: number; jobs: { paid: number; outside: number } }; as_of: string };
type Fleet = { topics: { name: string; last_seq: number }[]; as_of: string };
export function KpiStrip({ proofsDone, proofsTotal }: { proofsDone: number; proofsTotal: number }) {
  const { data: b, stale: sb } = useLive<Books>("/api/data/books", 30000);
  const { data: f, stale: sf } = useLive<Fleet>("/api/data/fleet", 30000);
  const dec = f?.topics.find((t) => t.name === "decisions")?.last_seq;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Stat label="Outside revenue" value={b ? `$${b.totals.outside_revenue.toFixed(2)}` : "…"} sub={b ? `${b.totals.jobs.outside} paid calls from accounts that are not ours` : "reading the books"} tag={<DataTag at={b?.as_of} stale={sb} />} href="/books" />
        <Stat label="Paid calls, all" value={b ? b.totals.jobs.paid : "…"} sub="Checks, threat reads, notary stamps. Ours included." tag={<DataTag at={b?.as_of} stale={sb} />} href="/books" />
        <Stat label="Decisions on HCS" value={dec ?? "…"} sub="CFO decisions anchored on the decisions topic" tag={<DataTag at={f?.as_of} stale={sf} />} href="/decisions" />
        <Stat label="Proofs that open" value={`${proofsDone} / ${proofsTotal}`} sub="Requirement rows with a working link" tag={<span className="font-mono text-[11px] text-muted-foreground">synced</span>} href="/proofs" />
      </div>
    </div>
  );
}

/* ---------------- the one rule ---------------- */
export function OneRule() {
  return (
    <div>
      <Eyebrow>The one rule</Eyebrow>
      <h2 className="font-display max-w-[18ch] text-[40px] leading-[0.98] text-balance md:text-[60px]">Pull the alarm. Never pick the exit.</h2>
      <div className="mt-8 grid items-stretch gap-3 md:mt-12 md:grid-cols-[1fr_auto_1.2fr_auto_1fr] md:gap-0">
        <RuleCard n="1" title="Human, while calm" lines={["Picks where money may go", "Signs it twice, post-quantum", "Anchors it on HCS and ENS"]} />
        <Wire />
        <div className="rounded-lg border border-signal/40 bg-brand-soft p-5">
          <p className="font-mono text-[12px] text-signal">committed exits</p>
          <ul className="mt-3 grid gap-2.5 text-[15px]">
            {[["Sealed accounts", "never signed, key never revealed"], ["Lockdown rules", "pre-signed, tighten-only"], ["Next key set", "pq.next on ENS"]].map(([a, b]) => (
              <li key={a} className="flex items-baseline gap-2"><span className="size-1.5 shrink-0 translate-y-[-2px] bg-signal" /><span><b className="font-medium">{a}</b> <span className="text-muted-foreground">{b}</span></span></li>
            ))}
          </ul>
        </div>
        <Wire />
        <div className="rounded-lg border border-hairline bg-surface p-5">
          <p className="font-mono text-[12px] text-muted-foreground">3 · agent, under threat</p>
          <ul className="mt-3 grid gap-2.5 text-[15px]">
            <li className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-good" strokeWidth={2.25} /> Fire a committed exit</li>
            <li className="flex gap-2"><X className="mt-1 size-4 shrink-0 text-risk" strokeWidth={2.25} /> Name a new destination</li>
            <li className="flex gap-2"><X className="mt-1 size-4 shrink-0 text-risk" strokeWidth={2.25} /> Loosen a rule</li>
            <li className="flex gap-2"><X className="mt-1 size-4 shrink-0 text-risk" strokeWidth={2.25} /> Pick the next key</li>
          </ul>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <ProofChip href="https://sepolia.etherscan.io/tx/0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947" label="ENS: forbidden edit reverts" />
        <ProofChip href="https://sepolia.basescan.org/tx/0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7" label="Base: wrong target reverts" />
        <ProofChip href="https://hashscan.io/testnet/schedule/0.0.11759370" label="Hedera: the exit schedule" />
      </div>
    </div>
  );
}
function RuleCard({ n, title, lines }: { n: string; title: string; lines: string[] }) {
  return (
    <div className="rounded-lg border border-hairline bg-surface p-5">
      <p className="font-mono text-[12px] text-muted-foreground">{n} · {title.toLowerCase()}</p>
      <ul className="mt-3 grid gap-2.5 text-[15px]">{lines.map((l) => <li key={l} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-good" strokeWidth={2.25} />{l}</li>)}</ul>
    </div>
  );
}
function Wire() {
  return (
    <div className="flex items-center justify-center py-1 md:w-14 md:py-0" aria-hidden>
      <svg viewBox="0 0 56 12" className="hidden h-3 w-14 md:block"><path d="M0 6h50" className="dg-wire-live stroke-signal" strokeWidth="1.5" fill="none" /><path d="M46 1l8 5-8 5" className="stroke-signal" strokeWidth="1.5" fill="none" /></svg>
      <svg viewBox="0 0 12 28" className="h-7 w-3 md:hidden"><path d="M6 0v22" className="dg-wire-live stroke-signal" strokeWidth="1.5" fill="none" /><path d="M1 18l5 8 5-8" className="stroke-signal" strokeWidth="1.5" fill="none" /></svg>
    </div>
  );
}

/* ---------------- for agents ---------------- */
const CURL = `# 1. free grade, no wallet
curl "https://bunker-delta-two.vercel.app/api/free/check?target=0.0.429274"

# 2. the signed report: a 402 first, then pay with any x402 client
curl -i "https://bunker-delta-two.vercel.app/api/x402/check?target=0.0.429274"`;
const MCP = `{
  "mcpServers": {
    "bunker": { "url": "https://bunker-delta-two.vercel.app/api/mcp" }
  }
}
# tools: bunker_threat · bunker_check_preview · bunker_pricing · bunker_verify`;
const ENS = `# a cold agent needs only the name
check.bunkerdesk.eth   (ENS Sepolia)
  agent-endpoint[mcp|a2a|web]   where to call
  payment-preference            USDC on Hedera first
  pq.key  ·  pq.next            who signs, and who signs next`;
export function ForAgents() {
  const [t, setT] = useState("curl");
  const code = { curl: CURL, mcp: MCP, ens: ENS }[t as "curl"];
  return (
    <div>
      <Eyebrow>For agents</Eyebrow>
      <h2 className="font-display max-w-[20ch] text-[40px] leading-[0.98] text-balance md:text-[56px]">Check any account in 60 seconds. No wallet.</h2>
      <p className="mt-4 max-w-[54ch] text-[16px] leading-7 text-muted-foreground">Pick how you call us. All three reach the same service.</p>
      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="grid content-start gap-4">
          <Tabs tabs={[{ id: "curl", label: "curl" }, { id: "mcp", label: "MCP" }, { id: "ens", label: "ENS name" }]} value={t} onChange={setT} />
          <ol className="grid gap-4">
            {[["Call", "Free grade first. One line, JSON back."], ["Pay", "The paid route answers 402. Any x402 client pays 0.01 USDC."], ["Verify", "Every report is signed twice and anchored on HCS."]].map(([a, b], i) => (
              <li key={a} className="flex gap-4"><span className="font-mono text-[13px] text-signal">{i + 1}</span><span><b className="font-medium">{a}.</b> <span className="text-muted-foreground">{b}</span></span></li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2"><ProofChip href="/llms.txt" label="llms.txt" /><ProofChip href="/openapi.json" label="openapi.json" /><ProofChip href="/docs/quickstart" label="Quickstart" /></div>
        </div>
        <CodeBlock code={code} lang={t === "mcp" ? "mcp.json" : t === "ens" ? "ENS records" : "shell"} />
      </div>
    </div>
  );
}

/* ---------------- explore ---------------- */
const EXPLORE = [
  { href: "/docs", icon: FileSearch, title: "Docs", text: "Quickstart, concepts, API reference. Every doc also as plain markdown for your agent." },
  { href: "/proofs", icon: KeyRound, title: "Proofs", text: "Every requirement row resolves to a HashScan, BaseScan, Etherscan or ENS link." },
  { href: "/drill", icon: Siren, title: "The drill", text: "An attacker holds the old key. Watch each chain reject it, live." },
  { href: "/status", icon: Rocket, title: "Status", text: "Worker heartbeat, last run per agent, chain reachability. Is it alive right now." },
];
export function Explore() {
  return (
    <div>
      <Eyebrow>Explore</Eyebrow>
      <h2 className="font-display max-w-[20ch] text-[40px] leading-[0.98] md:text-[56px]">Everything is open.</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {EXPLORE.map(({ href, icon: Icon, title, text }) => (
          <Link key={href} href={href} className="group flex flex-col rounded-md border border-hairline bg-surface p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-hairline-strong">
            <span className="flex size-10 items-center justify-center rounded-[5px] border border-hairline bg-background"><Icon className="size-[18px]" strokeWidth={1.6} /></span>
            <p className="mt-5 text-[18px] font-medium">{title}</p>
            <p className="mt-1.5 flex-1 text-[14px] leading-6 text-muted-foreground">{text}</p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-[14px]">Open <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.75} /></span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ---------------- faq ---------------- */
const QA = [
  { q: "Is this post-quantum hype?", a: "The 2 Dec statement from the US government says recent advances are not an immediate, widespread threat, and still tells industry to upgrade faster. Bunker does not predict a break. Its level is a judgement from evidence; only a canary would be proof. What is real today: Hedera publishes every account key, so a Check can tell you whose key could be forged." },
  { q: "Is the revenue real?", a: "It is real testnet USDC from real x402 calls, and small. The books split outside buyers from our own accounts and count only outside buyers as revenue. Every line has a HashScan link." },
  { q: "Can the agent drain the vault?", a: "On Hedera the vault needs two of two: the guard key and the Bunker Key phone, and the destination is fixed when the schedule is created. On Base, Bloxchain gates by target and selector, not amount or recipient, so that vault holds a small float. We say so on the Security page." },
  { q: "Why a phone in airplane mode?", a: "The approval key must be somewhere a prompt cannot reach. The phone has no network path; it takes a QR in and gives a QR out. It signs only transfers to exits it created itself." },
  { q: "Is the post-quantum signature enforced on-chain?", a: "No. ML-DSA-65 and SLH-DSA signatures are evidence that survives an ECDSA break. On-chain enforcement is classical ECDSA until Hedera ships post-quantum keys." },
];
export function Faq() {
  return (
    <Accordion className="w-full">
      {QA.map((x) => (
        <AccordionItem key={x.q} value={x.q} className="border-hairline">
          <AccordionTrigger className="py-5 text-left text-[17px] font-medium hover:no-underline">{x.q}</AccordionTrigger>
          <AccordionContent className="pb-5 text-[15px] leading-7 text-muted-ink">{x.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

/* ---------------- final cta ---------------- */
export function FinalCta() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-hairline bg-surface px-6 py-14 text-center md:px-16 md:py-24">
      <AnimatedGridPattern numSquares={28} maxOpacity={0.12} duration={3} width={44} height={44} className="pointer-events-none absolute inset-0 size-full fill-[var(--signal)]/25 stroke-[var(--hairline-strong)] [mask-image:radial-gradient(520px_circle_at_center,white,transparent)]" />
      <div className="relative">
        <h2 className="font-display mx-auto max-w-[18ch] text-[36px] leading-[1.04] text-balance md:text-[60px]">Is the account you are about to pay exposed?</h2>
        <p className="mx-auto mt-4 max-w-[44ch] text-[16px] leading-7 text-muted-foreground">Paste an account, token, EVM address or ENS name. The grade is free.</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/check" className={btn.primary + " h-12 px-6 text-[15px]"}>Run a free check <ArrowRight className="size-4" /></Link>
          <Link href="/docs/quickstart" className={btn.secondary + " h-12 px-6 text-[15px]"}>Call it as an agent <ArrowUpRight className="size-4" /></Link>
        </div>
      </div>
    </div>
  );
}
