import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProofChip } from "@/components/kit";
import type { Sponsor } from "@/content/how";

/** SVG diagram in a frame. On a phone it scrolls sideways at a readable size instead of shrinking to nothing. */
export function Diagram({ src, alt, w = 1100, h = 600, caption }: { src: string; alt: string; w?: number; h?: number; caption?: string }) {
  return (
    <figure className="rounded-lg border border-hairline bg-surface p-2 md:p-4">
      <div className="overflow-x-auto" tabIndex={0} aria-label={alt}>
        <Image src={src} alt={alt} width={w} height={h} unoptimized className="h-auto w-full min-w-[760px]" />
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[12.5px] text-muted-foreground">
        <span>{caption ?? alt}</span><span className="md:hidden">Swipe sideways</span>
      </figcaption>
    </figure>
  );
}

export function SponsorBody({ s }: { s: Sponsor }) {
  return (
    <div className="grid gap-12">
      <Diagram src={s.diagram.src} alt={s.diagram.alt} />
      <ol className="grid gap-4">
        {s.items.map((it, i) => (
          <li key={it.title} className="grid gap-3 rounded-lg border border-hairline bg-surface p-5 md:grid-cols-[48px_minmax(0,1fr)_minmax(0,1fr)] md:gap-6">
            <span className="font-mono text-[14px] text-signal">{String(i + 1).padStart(2, "0")}</span>
            <div><h3 className="text-[18px] font-medium leading-6">{it.title}</h3><p className="mt-1.5 text-[14.5px] leading-6 text-muted-foreground">{it.text}</p></div>
            <div className="flex flex-wrap content-start gap-1.5 md:justify-end">{it.proofs.map((p) => <ProofChip key={p.url} href={p.url} label={p.label} />)}</div>
          </li>
        ))}
      </ol>
      <div className="rounded-lg border border-warn/40 bg-warn-soft p-5">
        <p className="font-medium text-warn">Honest limits</p>
        <ul className="mt-2 grid gap-1.5 text-[14.5px] leading-6">{s.limits.map((l) => <li key={l}>{l}</li>)}</ul>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2"><ProofChip href={s.feedback} label="What we learned" /></div>
        <Link href={`/how/${s.next}`} className="inline-flex items-center gap-2 text-[15px] hover:text-signal">Next: {s.next === "ens" ? "ENS" : s.next === "hedera" ? "Hedera" : "Bloxchain"} <ArrowRight className="size-4" /></Link>
      </div>
    </div>
  );
}
