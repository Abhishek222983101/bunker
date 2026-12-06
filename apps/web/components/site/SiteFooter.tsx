import Link from "next/link";
import { Mark } from "./Mark";
import { PRIMARY, MORE } from "./nav";

const REPO = "https://github.com/Abhishek222983101/bunker";
const COLS = [
  { title: "Product", links: [{ href: "/check", label: "Check a target" }, { href: "/threat", label: "Threat level" }, { href: "/books", label: "Books" }, { href: "/decisions", label: "CFO decisions" }, { href: "/fleet", label: "Fleet" }] },
  { title: "Prove it", links: [{ href: "/proofs", label: "Proof wall" }, { href: "/status", label: "Live status" }, { href: "/drill", label: "Q-Day drill" }, { href: "/how", label: "How it works" }, { href: "/docs/security", label: "Honest limits" }] },
  { title: "For agents", links: [{ href: "/docs/quickstart", label: "Quickstart" }, { href: "/llms.txt", label: "llms.txt" }, { href: "/llms-full.txt", label: "llms-full.txt" }, { href: "/openapi.json", label: "openapi.json" }, { href: "/api/mcp", label: "MCP endpoint" }] },
  { title: "Elsewhere", links: [{ href: REPO, label: "GitHub repo" }, { href: "https://sepolia.app.ens.domains/bunkerdesk.eth", label: "bunkerdesk.eth" }, { href: "https://hashscan.io/testnet/account/0.0.11757048", label: "Desk on HashScan" }, { href: "https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6", label: "Vault on BaseScan" }] },
];
void PRIMARY; void MORE;

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-hairline bg-surface-2/50">
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-5 py-12 md:grid-cols-[1.3fr_repeat(4,1fr)] md:px-8 md:py-16">
        <div>
          <Link href="/" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.02em]"><Mark className="size-[24px] text-brand" /> Bunker</Link>
          <p className="font-display mt-4 max-w-[18ch] text-[26px] leading-[1.05]">Agents can pull the alarm. They can never pick the exit.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="text-[13px] font-medium text-ink">{c.title}</p>
            <ul className="mt-3 grid gap-2.5 text-[14px] text-muted-ink">
              {c.links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith("http") ? (
                    <a href={l.href} target="_blank" rel="noreferrer" className="transition-colors duration-150 hover:text-ink">{l.label}</a>
                  ) : (l.href.includes(".") || l.href.startsWith("/api/")) ? (
                    <a href={l.href} className="transition-colors duration-150 hover:text-ink">{l.label}</a>
                  ) : (
                    <Link href={l.href} className="transition-colors duration-150 hover:text-ink">{l.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-hairline">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-2 px-5 py-5 text-[13px] text-muted-ink md:flex-row md:justify-between md:px-8">
          <p>Testnets only: Hedera, ENS Sepolia, Base Sepolia. No mainnet funds. Post-quantum signatures are evidence, not on-chain enforcement.</p>
          <p>ETHGlobal Agentic Markets · 6 Dec 2026</p>
        </div>
      </div>
    </footer>
  );
}
