"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, X, FileSearch, Rocket, KeyRound, Siren } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Marquee } from "@/components/ui/marquee";
import { Eyebrow } from "./Frame";
import { DataTag, ProofChip, Stat, btn } from "@/components/kit";
import { Terminal } from "./Terminal";
import { DotGrid } from "@/components/ui/DotGrid";
import { useLive } from "@/lib/ui/live";

/* ---------------- why now: two real statements, quoted exactly ---------------- */
export function WhyNow() {
  return (
    <div>
      <SectionHead eyebrow="Why now" title="Two statements, three days apart." />
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Quote
          badges={["ONCD", "NSA", "CISA"]}
          who="US government"
          date="2 Dec 2026"
          quote="Our current assessment, in consultation with these technology companies, is that recent SI advances do not present an immediate and widespread threat to that cryptography. However, … it is incumbent upon industry and the government to work together to expeditiously upgrade our digital infrastructure."
          href="https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities"
        />
        <Quote
          badges={["OpenAI", "Anthropic"]}
          who="OpenAI and Anthropic"
          date="5 Dec 2026"
          quote="OpenAI and Anthropic are aggressively bringing forward the migration of our own systems from several years out to the first half of 2027 with critical systems finishing migration earlier."
          href="https://openai.com/index/joint-statement-recent-advances-cryptography/"
        />
      </div>
      <p className="mt-8 text-[17px] text-muted-ink">Both say no immediate break, both say move faster. Bunker publishes a level and keeps its exits ready. <Link href="/threat" className="text-signal underline underline-offset-4">See the level</Link></p>
    </div>
  );
}
export function SectionHead({ eyebrow, title, sub, center }: { eyebrow: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-[900px] text-center" : "max-w-[900px]"}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="h-lg text-balance">{title}</h2>
      {sub && <p className={"lead mt-5 max-w-[48ch] " + (center ? "mx-auto" : "")}>{sub}</p>}
    </div>
  );
}
function Quote({ badges, who, date, quote, href }: { badges: string[]; who: string; date: string; quote: string; href: string }) {
  return (
    <figure className="flex flex-col justify-between rounded-2xl border border-hairline-strong bg-surface p-6 md:p-8">
      <div>
        <div className="flex flex-wrap gap-2">{badges.map((b) => <span key={b} className="rounded-full border border-ink bg-ink px-3 py-1 font-mono text-[13px] text-white">{b}</span>)}</div>
        <blockquote className="mt-5 text-[18px] leading-[1.6]">“{quote}”</blockquote>
      </div>
      <figcaption className="mt-6 flex flex-wrap items-center justify-between gap-3 text-[15px] text-muted-ink">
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
      <SectionHead eyebrow="The one rule" title="Pull the alarm. Never pick the exit." />
      <div className="mt-10 grid items-stretch gap-3 md:mt-14 md:grid-cols-[1fr_auto_1.2fr_auto_1fr] md:gap-0">
        <RuleCard n="1" title="Human, while calm" lines={["Picks where money may go", "Signs it twice, post-quantum", "Anchors it on HCS and ENS"]} />
        <Wire />
        <div className="rounded-lg border border-signal/40 bg-brand-soft p-6">
          <p className="font-mono text-[14px] text-signal">committed exits</p>
          <ul className="mt-3 grid gap-3 text-[17px]">
            {[["Sealed accounts", "never signed, key never revealed"], ["Lockdown rules", "pre-signed, tighten-only"], ["Next key set", "pq.next on ENS"]].map(([a, b]) => (
              <li key={a} className="flex items-baseline gap-2"><span className="size-1.5 shrink-0 translate-y-[-2px] bg-signal" /><span><b className="font-medium">{a}</b> <span className="text-muted-foreground">{b}</span></span></li>
            ))}
          </ul>
        </div>
        <Wire />
        <div className="rounded-lg border border-hairline bg-surface p-6">
          <p className="font-mono text-[14px] text-muted-foreground">3 · agent, under threat</p>
          <ul className="mt-3 grid gap-3 text-[17px]">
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
    <div className="rounded-lg border border-hairline bg-surface p-6">
      <p className="font-mono text-[14px] text-muted-foreground">{n} · {title.toLowerCase()}</p>
      <ul className="mt-3 grid gap-3 text-[17px]">{lines.map((l) => <li key={l} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-good" strokeWidth={2.25} />{l}</li>)}</ul>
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
  return (
    <div>
      <SectionHead eyebrow="For agents" title="Check any account in 60 seconds. No wallet." sub="Pick how you call us. All three reach the same service." />
      <div className="mt-10">
        <Terminal tabs={[{ id: "curl", label: "curl", code: CURL }, { id: "mcp", label: "MCP", code: MCP }, { id: "ens", label: "ENS", code: ENS }]} />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[["Call", "Free grade first. One line, JSON back."], ["Pay", "The paid route answers 402. Any x402 client pays 0.01 USDC."], ["Verify", "Every report is signed twice and anchored on HCS."]].map(([a, b], i) => (
          <p key={a} className="text-[16px]"><span className="mr-2 font-mono text-signal">{i + 1}</span><b className="font-medium">{a}.</b> <span className="text-muted-ink">{b}</span></p>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-2"><ProofChip href="/llms.txt" label="llms.txt" /><ProofChip href="/openapi.json" label="openapi.json" /><ProofChip href="/docs/quickstart" label="Quickstart" /></div>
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
  { q: "Is this post-quantum hype?", a: "No claim of a break. The 2 Dec government statement says no immediate threat and still says upgrade faster. Bunker publishes a level from evidence, and Hedera shows every account key, so a Check can tell whose key could be forged." },
  { q: "Is the revenue real?", a: "Real testnet USDC from real x402 calls, and small. Our own accounts are never counted. Every line links to HashScan." },
  { q: "Can the agent drain the vault?", a: "On Hedera the vault needs two of two keys and the destination is fixed up front. The Base vault holds a small float, and we say why on the Security page." },
  { q: "Why a phone in airplane mode?", a: "The approval key has to sit where a prompt cannot reach. It takes a QR in, gives a QR out, and signs only exits it made itself." },
  { q: "Is the signature enforced on-chain?", a: "No. ML-DSA-65 and SLH-DSA are evidence that survives an ECDSA break. On-chain it is still ECDSA." },
];
export function Faq() {
  return (
    <Accordion className="w-full">
      {QA.map((x) => (
        <AccordionItem key={x.q} value={x.q} className="border-hairline">
          <AccordionTrigger className="py-6 text-left text-[19px] font-medium hover:no-underline">{x.q}</AccordionTrigger>
          <AccordionContent className="pb-6 text-[17px] leading-7 text-muted-ink">{x.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

/* ---------------- final cta ---------------- */
export function FinalCta() {
  const examples = [
    { label: "USDC on Hedera", value: "0.0.429274" },
    { label: "our desk", value: "0.0.11757048" },
    { label: "check.bunkerdesk.eth", value: "check.bunkerdesk.eth" },
  ];
  return (
    <div className="relative overflow-hidden rounded-xl bg-ink px-6 py-16 text-bg md:px-16 md:py-24">
      <DotGrid className="text-white/[0.14]" size={16} />
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-[var(--brand)]/30 blur-[120px]" />
      <span className="absolute left-5 top-4 font-mono text-[12px] tracking-wide text-white/45">[ free check ]</span>
      <div className="relative mx-auto max-w-[760px] text-center">
        <h2 className="font-display mx-auto max-w-[15ch] text-[44px] leading-[1.02] text-balance md:text-[80px]">Is the account you are about to pay exposed?</h2>
        <p className="mx-auto mt-5 max-w-[46ch] text-[17px] leading-7 text-white/70">Paste an account, token, EVM address or ENS name. You get a grade in a second, free.</p>
        <form action="/check" method="get" className="mx-auto mt-10 flex max-w-[600px] flex-col gap-2 rounded-lg border border-white/15 bg-white/[0.06] p-2 backdrop-blur sm:flex-row">
          <label htmlFor="cta-target" className="sr-only">Account, token, EVM address or ENS name</label>
          <input id="cta-target" name="target" required autoComplete="off" spellCheck={false} placeholder="0.0.429274 · 0x… · name.eth"
            className="h-12 min-w-0 flex-1 rounded-md bg-transparent px-4 font-mono text-[16px] text-white placeholder:text-white/40 outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]" />
          <button type="submit" className={btn.primary + " h-12 shrink-0 px-6 text-[15px]"}>Run a free check <ArrowRight className="size-4" /></button>
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[14px] text-white/55">
          <span>Try</span>
          {examples.map((e) => (
            <Link key={e.value} href={`/check?target=${encodeURIComponent(e.value)}`} className="rounded-full border border-white/15 px-3 py-1 font-mono text-[13px] text-white/80 transition-colors hover:border-white/40 hover:text-white">{e.label}</Link>
          ))}
        </div>
        <Link href="/docs/quickstart" className="mt-10 inline-flex items-center gap-1.5 text-[15px] text-white/70 underline-offset-4 hover:text-white hover:underline">Or call it from your agent over x402 <ArrowUpRight className="size-4" /></Link>
      </div>
    </div>
  );
}
