import { DOCS, GROUPS, hrefOf, searchIndex } from "@/lib/docs";
import { DocsShell } from "@/components/docs/DocsShell";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const docs = DOCS.map((d) => ({ slug: d.slug, href: hrefOf(d.slug), title: d.title, group: d.group }));
  return <DocsShell docs={docs} groups={GROUPS} index={searchIndex()}>{children}</DocsShell>;
}
