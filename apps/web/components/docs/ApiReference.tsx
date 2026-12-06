"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CodeBlock, EmptyState, Skeleton } from "@/components/kit";
import { useLive } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Param = { name: string; in: string; required?: boolean; description?: string; example?: string };
type Op = { summary: string; description?: string; parameters?: Param[]; responses: Record<string, { description: string }>; "x-payment"?: { amount: string; network: string } };
type Spec = { servers: { url: string }[]; paths: Record<string, { get: Op }> };

/** Renders /openapi.json as it is right now, so prices and routes cannot drift from the docs. */
export function ApiReference() {
  const { data, error } = useLive<Spec>("/openapi.json", 0);
  const [open, setOpen] = useState<string | null>("/api/x402/check");
  if (error && !data) return <EmptyState title="Could not load /openapi.json" />;
  if (!data) return <Skeleton className="my-6 h-40" />;
  const base = data.servers[0]?.url ?? "";
  return (
    <div className="not-prose my-6 overflow-hidden rounded-lg border border-hairline-strong bg-surface">
      <p className="border-b border-hairline bg-surface-2 px-4 py-2 font-mono text-[12px] text-muted-foreground">live from {base}/openapi.json</p>
      {Object.entries(data.paths).map(([path, { get }]) => {
        const o = open === path;
        const q = (get.parameters ?? []).filter((p) => p.in === "query" && p.required).map((p) => `${p.name}=${p.example ?? ""}`).join("&");
        const url = `${base}${path.replace("{id}", "REPORT_ID").replace("{agent}", "desk")}${q ? "?" + q : ""}`;
        return (
          <div key={path} className="border-b border-hairline last:border-b-0">
            <button onClick={() => setOpen(o ? null : path)} aria-expanded={o} className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2/60">
              <span className="min-w-0"><span className="mr-2 rounded-sm bg-brand-soft px-1.5 font-mono text-[11.5px] font-semibold text-signal">GET</span><span className="break-all font-mono text-[13.5px]">{path}</span><span className="mt-0.5 block text-[13px] text-muted-foreground">{get.summary}</span></span>
              <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", o && "rotate-180")} />
            </button>
            {o && (
              <div className="grid gap-4 border-t border-hairline px-4 py-4">
                {get.description && <p className="m-0 text-[14.5px] leading-6 text-muted-foreground">{get.description}</p>}
                {get.parameters && get.parameters.length > 0 && (
                  <dl className="grid gap-2 text-[13.5px]">{get.parameters.map((p) => <div key={p.name} className="grid gap-1 sm:grid-cols-[120px_1fr]"><dt className="font-mono">{p.name}{p.required && <span className="text-risk">*</span>} <span className="text-muted-foreground">{p.in}</span></dt><dd className="m-0 text-muted-foreground">{p.description ?? ""}{p.example && <span className="ml-1 font-mono text-[12px] text-ink">e.g. {p.example.length > 28 ? p.example.slice(0, 26) + "…" : p.example}</span>}</dd></div>)}</dl>
                )}
                {get["x-payment"] && <p className="m-0 font-mono text-[12.5px] text-muted-foreground">x402 · {get["x-payment"].network} · amount {get["x-payment"].amount} (micro-USDC)</p>}
                <ul className="m-0 grid list-none gap-1 p-0 text-[13.5px]">{Object.entries(get.responses).map(([c, r]) => <li key={c} className="m-0 flex gap-3 p-0 before:hidden"><span className={cn("font-mono", c === "200" ? "text-good" : c === "402" ? "text-warn" : "text-muted-foreground")}>{c}</span><span className="text-muted-foreground">{r.description}</span></li>)}</ul>
                <CodeBlock lang="shell" code={`curl -i "${url}"`} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
