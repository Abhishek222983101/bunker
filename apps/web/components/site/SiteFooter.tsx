"use client";

/* eslint-disable react-hooks/set-state-in-effect -- reads viewport width and the resolved font once after mount */
import { useEffect, useState } from "react";
import HalftoneWordmarkFooter from "./HalftoneWordmark";
import { Mark } from "./Mark";

const REPO = "https://github.com/Abhishek222983101/bunker";
const COLS = [
  { title: "Product", links: [{ href: "/check", label: "Check a target" }, { href: "/threat", label: "Threat level" }, { href: "/books", label: "Books" }, { href: "/decisions", label: "CFO decisions" }, { href: "/fleet", label: "Fleet" }] },
  { title: "Prove it", links: [{ href: "/proofs", label: "Proof wall" }, { href: "/status", label: "Live status" }, { href: "/drill", label: "Q-Day drill" }, { href: "/how", label: "How it works" }, { href: "/docs/security", label: "Honest limits" }] },
  { title: "For agents", links: [{ href: "/docs/quickstart", label: "Quickstart" }, { href: "/llms.txt", label: "llms.txt" }, { href: "/llms-full.txt", label: "llms-full.txt" }, { href: "/openapi.json", label: "openapi.json" }, { href: "/api/mcp", label: "MCP endpoint" }] },
  { title: "Elsewhere", links: [{ href: REPO, label: "GitHub repo" }, { href: "https://sepolia.app.ens.domains/bunkerdesk.eth", label: "bunkerdesk.eth" }, { href: "https://hashscan.io/testnet/account/0.0.11757048", label: "Desk on HashScan" }, { href: "https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6", label: "Vault on BaseScan" }] },
];

/** Canvas cannot resolve CSS variables, so the real font family is read once after mount. */
export function SiteFooter() {
  const [ff, setFf] = useState<string | null>(null);
  const [h, setH] = useState(700);
  useEffect(() => {
    const size = () => setH(window.innerWidth < 768 ? 900 : Math.round(360 + 0.26 * window.innerWidth));
    size();
    setFf(getComputedStyle(document.body).fontFamily);
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, []);
  if (!ff) return <div className="mt-auto" style={{ height: h }} aria-hidden />;
  return (
    <div className="mt-auto" style={{ ["--foreground" as string]: "#09090b" }}>
      <HalftoneWordmarkFooter
        wordmark="bunker"
        label="Bunker"
        meta="Agents can pull the alarm. They can never pick the exit."
        status={
          <span className="inline-flex items-center gap-2">
            <Mark className="size-4 text-[#1d3cff]" />
            Testnets only: Hedera, ENS Sepolia, Base Sepolia. ETHGlobal Agentic Markets, 6 Dec 2026.
          </span>
        }
        fontFamily={ff}
        monoFamily={ff}
        height={`${h}px`}
        crop={0}
        palette={{ background: "#f4f4f5", ink: "#1d3cff", warm: "#0b1a8f" }}
        columns={COLS.map((c) => ({ title: c.title, links: c.links.map((l) => ({ label: l.label, href: l.href })) }))}
      />
    </div>
  );
}
