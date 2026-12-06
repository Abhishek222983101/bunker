"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Menu } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Mark } from "./Mark";
import { ThreatChip } from "./ThreatChip";
import { MORE, PRIMARY } from "./nav";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!moreRef.current?.contains(e.target as Node)) setMore(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  useEffect(() => setMore(false), [path]);
  const active = (h: string) => path === h || path.startsWith(h + "/");
  const moreActive = MORE.some((m) => active(m.href));

  return (
    <header className={cn("sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300", scrolled ? "border-b border-hairline bg-bg/80 backdrop-blur-xl" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.02em]" aria-label="Bunker home">
          <Mark className="size-[24px] text-brand" />
          Bunker
        </Link>
        <nav className="hidden items-center gap-7 text-[14px] text-muted-ink lg:flex" aria-label="Main">
          {PRIMARY.map((l) => (
            <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}
              className={cn("relative py-1 transition-colors duration-150 hover:text-ink", active(l.href) && "text-ink after:absolute after:inset-x-0 after:-bottom-[17px] after:h-px after:bg-brand")}>
              {l.label}
            </Link>
          ))}
          <div ref={moreRef} className="relative">
            <button type="button" aria-expanded={more} aria-haspopup="menu" onClick={() => setMore((v) => !v)}
              className={cn("inline-flex items-center gap-1 py-1 transition-colors hover:text-ink", moreActive && "text-ink")}>
              More <ChevronDown className={cn("size-3.5 transition-transform duration-200", more && "rotate-180")} strokeWidth={1.75} />
            </button>
            {more && (
              <div role="menu" className="fade-up absolute right-0 top-[calc(100%+14px)] w-[300px] rounded-lg border border-hairline-strong bg-surface p-1.5 shadow-[0_8px_24px_rgb(9_9_11/0.08)]">
                {MORE.map((m) => (
                  <Link key={m.href} href={m.href} role="menuitem" className="block rounded-md px-3 py-2.5 transition-colors hover:bg-surface-2">
                    <span className="block text-[14px] text-ink">{m.label}</span>
                    <span className="block text-[12.5px] text-muted-foreground">{m.hint}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>
        <div className="flex items-center gap-2">
          <ThreatChip />
          <Link href="/check" className="hidden h-10 items-center gap-1.5 rounded-[3px] bg-brand px-4 text-[14px] font-medium text-brand-ink transition-[background-color,transform] duration-150 hover:bg-brand-hover active:scale-[0.98] md:inline-flex">
            Run a free check <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
          </Link>
          <Sheet>
            <SheetTrigger className="inline-flex size-11 items-center justify-center rounded-[3px] text-ink hover:bg-surface-2 lg:hidden" aria-label="Open menu">
              <Menu className="size-5" strokeWidth={1.75} />
            </SheetTrigger>
            <SheetContent side="right" showCloseButton className="w-[88vw] max-w-[360px] gap-0 border-l border-hairline bg-background p-0 text-foreground">
              <SheetHeader className="flex-row items-center justify-between gap-2 border-b border-hairline px-5 py-4">
                <SheetTitle className="flex items-center gap-2 text-[17px] font-medium text-foreground"><Mark className="size-5" /> Bunker</SheetTitle>
              </SheetHeader>
              <nav className="flex-1 overflow-y-auto px-2 py-2" aria-label="Mobile">
                <ul>
                  {PRIMARY.map((l) => (
                    <li key={l.href}>
                      <SheetClose render={<Link href={l.href} />} className={cn("flex items-center justify-between border-b border-hairline px-3 py-4 text-[19px] transition-colors hover:bg-surface-2", active(l.href) && "text-brand")}>
                        {l.label}<ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                      </SheetClose>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 px-3 font-mono text-[11.5px] text-muted-foreground">The live system</p>
                <ul className="mt-1">
                  {MORE.map((l) => (
                    <li key={l.href}>
                      <SheetClose render={<Link href={l.href} />} className="flex items-baseline justify-between gap-3 px-3 py-3 text-[16px] transition-colors hover:bg-surface-2">
                        {l.label}<span className="truncate text-[12.5px] text-muted-foreground">{l.hint}</span>
                      </SheetClose>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="border-t border-hairline p-4">
                <div className="mb-3 flex justify-center"><ThreatChip /></div>
                <SheetClose render={<Link href="/check" />} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[3px] bg-brand text-[15px] font-medium text-brand-ink">
                  Run a free check <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
