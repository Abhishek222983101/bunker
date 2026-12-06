import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkButton, PageHeader, Section } from "@/components/kit";
import { SponsorBody } from "@/components/how/Explainer";
import { SPONSORS } from "@/content/how";
import { cn } from "@/lib/utils";

export const instant = false;

export function generateStaticParams() { return SPONSORS.map((s) => ({ sponsor: s.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ sponsor: string }> }): Promise<Metadata> {
  const { sponsor } = await params;
  const s = SPONSORS.find((x) => x.slug === sponsor);
  return s ? { title: `${s.name} in Bunker`, description: s.lead } : {};
}

export default async function SponsorPage({ params }: { params: Promise<{ sponsor: string }> }) {
  const { sponsor } = await params;
  const s = SPONSORS.find((x) => x.slug === sponsor);
  if (!s) notFound();
  return (
    <>
      <PageHeader eyebrow={`How it works · ${s.chain}`} title={s.title} actions={<LinkButton href={s.live.href}>{s.live.label}</LinkButton>}>{s.lead}</PageHeader>
      <Section>
        <nav aria-label="Sponsors" className="mb-8 flex gap-1 overflow-x-auto text-[14px]">
          <Link href="/how" className="rounded-[3px] border border-hairline-strong px-3 py-2 text-muted-ink hover:text-ink">Overview</Link>
          {SPONSORS.map((x) => <Link key={x.slug} href={`/how/${x.slug}`} aria-current={x.slug === s.slug ? "page" : undefined} className={cn("rounded-[3px] border px-3 py-2", x.slug === s.slug ? "border-ink bg-ink text-bg" : "border-hairline-strong text-muted-ink hover:text-ink")}>{x.name}</Link>)}
        </nav>
        <SponsorBody s={s} />
      </Section>
    </>
  );
}
