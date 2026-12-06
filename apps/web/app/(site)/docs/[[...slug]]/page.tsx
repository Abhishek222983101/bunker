import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { DOCS, headingsOf, hrefOf, rawDoc } from "@/lib/docs";
import { Markdown } from "@/components/docs/Markdown";
import { PrevNext, Toc } from "@/components/docs/DocsShell";
import { CopyButton } from "@/components/kit";
import { Eyebrow } from "@/components/landing/Frame";

export const instant = false;

export function generateStaticParams() {
  return [{ slug: [] as string[] }, ...DOCS.map((d) => ({ slug: d.slug.split("/") }))];
}
const slugOf = (s?: string[]) => (s && s.length ? s.join("/") : "overview");

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = DOCS.find((x) => x.slug === slugOf(slug));
  return d ? { title: d.title, description: d.blurb, alternates: { types: { "text/markdown": `/docs/${d.slug}.md` } } } : {};
}

export default async function DocPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const slug = slugOf((await params).slug);
  const i = DOCS.findIndex((x) => x.slug === slug);
  const md = rawDoc(slug);
  if (i < 0 || !md) notFound();
  const d = DOCS[i];
  const nav = (x?: (typeof DOCS)[number]) => (x ? { slug: x.slug, href: hrefOf(x.slug), title: x.title, group: x.group } : undefined);
  return (
    <div className="grid gap-10 px-5 py-10 md:px-10 md:py-14 xl:grid-cols-[minmax(0,1fr)_200px]">
      <article className="min-w-0 max-w-[760px]">
        <Eyebrow>{d.group}</Eyebrow>
        <h1 className="font-display text-[40px] leading-[1] text-balance md:text-[58px]">{d.title}</h1>
        <p className="mt-3 text-[17px] leading-7 text-muted-foreground">{d.blurb}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <a href={`/docs/${d.slug}.md`} className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-hairline-strong bg-surface px-2.5 text-[12px] text-muted-ink hover:text-ink"><FileText className="size-3.5" /> View as markdown</a>
          <CopyButton text={md} label="Copy page as markdown" />
        </div>
        <div className="prose-bk mt-8 [&_li]:my-1.5 [&_li]:text-[17px] [&_li]:leading-8 [&_p]:text-[17px] [&_p]:leading-8 [&_ol]:my-6 [&_ul]:my-6 [&_h2]:mt-14 [&_h3]:mt-10"><Markdown source={md} /></div>
        <PrevNext prev={nav(DOCS[i - 1])} next={nav(DOCS[i + 1])} />
      </article>
      <Toc headings={headingsOf(md)} />
    </div>
  );
}
