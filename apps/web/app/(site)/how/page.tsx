import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Frame } from "@/components/landing/Frame";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { OneRule } from "@/components/landing/LandingSections";
import { Diagram } from "@/components/how/Explainer";
import { H2, LinkButton, PageHeader } from "@/components/kit";
import { LEVELS } from "@/lib/ui/levels";
import { SPONSORS } from "@/content/how";
import { LevelGlyph } from "@/components/site/ThreatChip";

export const metadata: Metadata = { title: "How it works", description: "Watch, sell, move, approve: Bunker in four steps, the one rule, and the honest limits." };

export default function HowPage() {
  return (
    <>
      <PageHeader eyebrow="How it works" title="Agents can pull the alarm. They can never pick the exit." actions={<LinkButton href="/status">See it running</LinkButton>}>
        Four steps. Scroll and the example on the right follows. It is the live system, not a mock-up.
      </PageHeader>
      <Frame inner="py-12 md:py-20"><HowItWorks title="Watch, sell, move, approve." intro="Each step below is running right now." /></Frame>
      <Frame tone="muted" inner="py-12 md:py-20"><OneRule /></Frame>
      <Frame inner="py-12 md:py-20">
        <H2 sub="A level from 0 to 3. Each one triggers only what was agreed in advance.">The four levels</H2>
        <div className="grid gap-3 md:grid-cols-4">
          {LEVELS.map((l) => (
            <div key={l.n} className="rounded-lg border bg-surface p-4" style={{ borderColor: `color-mix(in oklab, ${l.color} 35%, transparent)` }}>
              <p className="flex items-center gap-2 font-display text-[34px] leading-none" style={{ color: l.color }}><LevelGlyph n={l.n} className="size-5" />{l.code}</p>
              <p className="mt-1 text-[15px] font-medium" style={{ color: l.color }}>{l.label}</p>
              <p className="mt-2 text-[14px] leading-6 text-muted-foreground">{l.does}</p>
            </div>
          ))}
        </div>
        <div className="mt-8"><Diagram src="/diagrams/04-threat-to-action.svg" alt="Threat level to action: what each level triggers." /></div>
      </Frame>
      <Frame tone="muted" inner="py-12 md:py-20">
        <H2 sub="Say it out loud: this is what Bunker does not do.">Honest limits</H2>
        <ul className="grid gap-3 md:grid-cols-2">
          {["The level is a judgement, not a prediction. Only a canary would be proof, and it fires late.", "Post-quantum signatures (ML-DSA-65, SLH-DSA-128s) are evidence. On-chain enforcement is classical ECDSA until Hedera ships post-quantum keys.", "On Base, Bloxchain gates target and selector, not amount or recipient. That vault is a small float.", "Key rotation is hygiene, not quantum protection. Only the sealed accounts are quantum-safe at rest."].map((t) => (
            <li key={t} className="rounded-lg border border-hairline bg-surface p-4 text-[15px] leading-6">{t}</li>
          ))}
        </ul>
        <div className="mt-8 grid gap-3 md:grid-cols-3">
          {SPONSORS.map((s) => (
            <Link key={s.slug} href={`/how/${s.slug}`} className="group rounded-lg border border-hairline bg-surface p-5 transition-colors hover:border-hairline-strong">
              <p className="text-[18px] font-medium">{s.name}</p><p className="mt-1 text-[14px] leading-6 text-muted-foreground">{s.title}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[14px]">How we use it <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
            </Link>
          ))}
        </div>
      </Frame>
    </>
  );
}
