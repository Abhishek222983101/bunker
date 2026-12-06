import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { btn } from "@/components/kit";
import { cn } from "@/lib/utils";

const STEPS = [
  ["Live economy", "/live", "Money in, as it happens"],
  ["Check", "/check", "Grade any account"],
  ["Threat", "/threat", "The level and why"],
  ["CFO", "/decisions", "Each decision, stamped"],
  ["Ceremony", "/ceremony", "Commit the exit"],
  ["Drill", "/drill", "Old key, rejected"],
  ["Proofs", "/proofs", "Every claim, a link"],
] as const;

export function JudgePath() {
  return (
    <div>
      <ol className="relative grid gap-3 md:grid-cols-7 md:gap-0">
        <span aria-hidden className="absolute left-[19px] top-4 hidden h-0 w-0 md:block" />
        {STEPS.map(([t, href, sub], i) => (
          <li key={t} className="relative">
            <Link href={href} className="group flex items-center gap-4 rounded-xl border border-hairline bg-surface p-4 transition-colors duration-150 hover:border-ink/40 md:mr-2 md:h-full md:flex-col md:items-start md:gap-3">
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-full border font-mono text-[15px]", "border-hairline-strong group-hover:border-brand group-hover:text-brand")}>{i + 1}</span>
              <span>
                <span className="block text-[17px] font-medium leading-tight">{t}</span>
                <span className="mt-1 block text-[15px] leading-snug text-muted-ink">{sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Link href="/live?tour=1" className={cn(btn.primary, "h-14 shrink-0 whitespace-nowrap px-8 text-[17px]")}>Start the judge tour <ArrowRight className="size-5" /></Link>
        <p className="text-[16px] text-muted-ink">About two minutes. Every step opens a real page.</p>
      </div>
    </div>
  );
}
