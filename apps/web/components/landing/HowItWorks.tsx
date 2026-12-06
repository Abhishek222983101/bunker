"use client";

/* "How it works", driven only by scrolling (NiryatIQ pattern). Desktop: a rail fills as the four steps scroll past and the
   sticky panel beside it follows. Phone: each step is its own card with its example directly underneath (no sticky, no
   negative margins, no cramped two-column grid). */
import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./Frame";
import { Scene, WhenSeen } from "./Scenes";

export const STEPS = [
  { n: "1", key: "watch", title: "Watch", text: "Agents read advisories, papers, market odds and the canary, then score a threat level from 0 to 3." },
  { n: "2", key: "sell", title: "Sell", text: "Other agents pay over x402 on Hedera for a Check, the Threat feed or a Notary stamp. Every answer is signed twice." },
  { n: "3", key: "move", title: "Move early", text: "Each level triggers a response that was set in advance. At L3 the committed exits fire, nothing else." },
  { n: "4", key: "approve", title: "Approve offline", text: "Vault-sized moves need the Bunker Key: a phone in airplane mode that talks only by QR." },
] as const;

export function HowItWorks({ title = "Four steps. One rule.", intro = "Keep scrolling. The panel follows." }: { title?: string; intro?: string }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 62%", "end 62%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.max(0, Math.min(3, Math.floor(v * 4)))));

  return (
    <div>
      <Eyebrow>How it works</Eyebrow>
      <h2 className="font-display max-w-[16ch] text-[40px] leading-[0.98] text-balance md:text-[64px]">{title}</h2>
      <p className="mt-4 max-w-[52ch] text-[16px] leading-7 text-muted-foreground md:text-[17px]">{intro}</p>

      {/* phone and tablet: stacked cards */}
      <ol className="mt-8 grid gap-5 lg:hidden">
        {STEPS.map((s, i) => (
          <li key={s.n} className="rounded-lg border border-hairline bg-surface p-4">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-[14px] text-signal">{s.n}</span>
              <h3 className="text-[22px] font-medium tracking-[-0.01em]">{s.title}</h3>
            </div>
            <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{s.text}</p>
            <WhenSeen className="mt-4" minH={220}>
              <Scene step={i} />
            </WhenSeen>
          </li>
        ))}
      </ol>

      {/* desktop: scroll-driven */}
      <div className="mt-14 hidden gap-12 lg:grid lg:grid-cols-[minmax(300px,0.7fr)_minmax(0,1.3fr)]">
        <div ref={list} className="relative pl-10">
          <span className="absolute bottom-0 left-[7px] top-0 w-px bg-hairline-strong" aria-hidden />
          <motion.span className="absolute left-[7px] top-0 w-px origin-top bg-signal" style={{ scaleY: reduce ? scrollYProgress : fill, height: "100%" }} aria-hidden />
          {STEPS.map((s, i) => {
            const on = i === active;
            return (
              <div key={s.n} className="relative flex min-h-[50vh] flex-col justify-center py-8">
                <span className={cn("absolute -left-[39px] top-1/2 size-[11px] -translate-y-1/2 border bg-background transition-colors duration-300", i <= active ? "border-signal" : "border-hairline-strong", on && "bg-signal")} aria-hidden />
                <h3 className={cn("flex items-baseline gap-3 text-[26px] tracking-[-0.01em] transition-colors duration-300", on ? "text-foreground" : "text-muted-foreground")}>
                  <span className={cn("font-mono text-[15px]", on && "text-signal")}>{s.n}</span>
                  {s.title}
                </h3>
                <p className="mt-3 max-w-[40ch] pl-7 text-[16px] leading-7 text-muted-foreground">{s.text}</p>
              </div>
            );
          })}
        </div>
        <div>
          <div className="sticky top-[max(6rem,calc(50vh-240px))]">
            <p className="sr-only">Step {STEPS[active].n} of 4: {STEPS[active].title}</p>
            <Scene step={active} />
            <div className="mt-4 flex items-center gap-1.5" role="presentation">
              {STEPS.map((s, i) => (
                <span key={s.n} className="h-[3px] flex-1 bg-hairline-strong">
                  <span className={cn("block h-full bg-signal transition-[width] duration-500", i < active ? "w-full" : i === active ? "w-1/2" : "w-0")} />
                </span>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-muted-foreground"><span className="font-mono text-signal">{STEPS[active].n}/4</span> · {STEPS[active].title}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
