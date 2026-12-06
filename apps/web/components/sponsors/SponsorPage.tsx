import { ArrowRight } from "lucide-react";
import { Frame } from "@/components/landing/Frame";
import { H2, LinkButton, PageHeader, ProofChip } from "@/components/kit";
import { SPONSORS } from "@/content/how";
import { CriteriaList } from "./Criteria";
import { FlowDiagram } from "./FlowDiagram";
import { BloxLive, EnsLive, HederaLive, Verify } from "./LivePanels";
import { CFG } from "./config";

export function SponsorPage({ slug }: { slug: "hedera" | "ens" | "bloxchain" }) {
  const c = CFG[slug];
  const s = SPONSORS.find((x) => x.slug === slug)!;
  return (
    <>
      <PageHeader eyebrow={c.eyebrow} title={c.headline} actions={<><LinkButton href="#live">See it live</LinkButton><LinkButton href="#criteria" variant="secondary">Criteria checklist</LinkButton></>}>{c.lead}</PageHeader>
      <Frame inner="py-8 md:py-12"><FlowDiagram nodes={c.nodes} edges={c.edges} label={c.diagramLabel} h={c.diagramH} caption={c.lead} /></Frame>
      <Frame id="live" inner="py-10 md:py-14">
        <H2 sub="Read from the live system on every visit. Drill data is labelled DRILL.">{c.liveTitle}</H2>
        {slug === "hedera" && <HederaLive />}{slug === "ens" && <EnsLive />}{slug === "bloxchain" && <BloxLive />}
      </Frame>
      <Frame id="criteria" tone="muted" inner="py-10 md:py-14">
        <H2 sub="Every criterion for this sponsor, with the proof that backs it. Open any chip.">Criteria checklist</H2>
        <div className="space-y-10">{c.tracks.map((t) => (<div key={t.prefix}><p className="mb-3 max-w-[64ch] text-[14.5px] leading-6 text-muted-foreground">{t.blurb}</p><CriteriaList prefixes={[t.prefix]} title={t.title} /></div>))}</div>
      </Frame>
      <Frame inner="py-10 md:py-14">
        <H2>What we built</H2>
        <div className="grid gap-3 md:grid-cols-2">
          {s.items.map((it) => (
            <div key={it.title} className="rounded-sm border border-hairline bg-surface p-4">
              <p className="text-[15px] font-medium">{it.title}</p>
              <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">{it.text}</p>
              <div className="mt-3 flex flex-wrap gap-2">{it.proofs.map((p) => <ProofChip key={p.url} href={p.url} label={p.label} />)}</div>
            </div>
          ))}
        </div>
        <ul className="mt-5 space-y-1 text-[13.5px] text-muted-foreground">{s.limits.map((l) => <li key={l}>Limit: {l}</li>)}</ul>
      </Frame>
      <Frame tone="muted" inner="py-10 md:py-14">
        <H2 sub="Run these. No keys needed.">Verify in 60 seconds</H2>
        <Verify code={c.verify} />
        <div className="mt-6 flex flex-wrap gap-3"><LinkButton href={s.feedback} external variant="secondary">Our feedback to {c.name}</LinkButton><LinkButton href={c.next.href}>Next: {c.next.label} <ArrowRight className="size-4" aria-hidden /></LinkButton></div>
      </Frame>
    </>
  );
}
