"use client";

import Link from "next/link";
import { StoryPanel } from "./StoryPanel";
import { DataTag } from "@/components/kit";
import { LEVELS, useLive, type ThreatData } from "@/lib/ui/live";

type Books = { totals: { outside_revenue: number; jobs: { paid: number; outside: number } }; as_of: string };
type Fleet = { topics: { name: string; last_seq: number }[]; as_of: string };

export function LandingHero({ proofsDone, proofsTotal }: { proofsDone: number; proofsTotal: number }) {
  const { data: t, stale: st } = useLive<ThreatData>("/api/data/threat", 30000);
  const { data: b, stale: sb } = useLive<Books>("/api/data/books", 30000);
  const { data: f } = useLive<Fleet>("/api/data/fleet", 30000);
  const c = t?.current;
  const lvl = c ? LEVELS[c.level] : null;
  const dec = f?.topics.find((x) => x.name === "decisions")?.last_seq;
  const outside = b ? `$${b.totals.outside_revenue.toFixed(2)}` : undefined;

  const facts = [
    { h: "Watches", p: lvl ? `Level ${lvl.code} now, score ${c!.score}. Read from official advisories, papers and odds.` : "Reads advisories, papers and odds, and publishes a level.", href: "/threat", tag: <DataTag at={c?.as_of} stale={st} /> },
    { h: "Sells", p: b ? `${outside} outside revenue from ${b.totals.jobs.outside} paid calls. Our own buys never count.` : "Post-quantum checks for other agents, over x402.", href: "/books", tag: <DataTag at={b?.as_of} stale={sb} /> },
    { h: "Moves", p: `Only through exits a human committed. ${dec !== undefined ? `${dec} decisions anchored on HCS.` : "Every decision anchored on HCS."}`, href: "/decisions", tag: null },
    { h: "Proves", p: `${proofsDone} of ${proofsTotal} requirement rows resolve to a link that opens.`, href: "/proofs", tag: null },
  ];

  return (
    <section id="how" className="relative border-b border-hairline">
      <div className="mx-auto w-full max-w-[1200px] px-5 pb-16 pt-16 md:px-10 md:pb-24 md:pt-24">
        <div className="mx-auto max-w-[900px] text-center">
          <p className="font-mono text-[14px] text-muted-ink">How it works · ten seconds</p>
          <h2 className="h-lg mt-4 text-balance">Watch. Sell. Move. Approve.</h2>
          <p className="lead mx-auto mt-5 max-w-[46ch]">The whole loop in four steps. Click a step, or let it play.</p>
        </div>

        <div className="mt-12 md:mt-14"><StoryPanel live={{ level: lvl?.code, score: c?.score, outside, decisions: dec }} /></div>

        <dl className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((x) => (
            <Link key={x.h} href={x.href} className="group border-t-2 border-ink pt-4">
              <dt className="flex items-center justify-between text-[19px] font-medium">{x.h}<span className="text-[13px] font-normal">{x.tag}</span></dt>
              <dd className="mt-2 text-[16px] leading-[1.55] text-muted-ink transition-colors group-hover:text-ink">{x.p}</dd>
            </Link>
          ))}
        </dl>
      </div>
    </section>
  );
}
