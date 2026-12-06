import type { Metadata } from "next";
import { Frame } from "@/components/landing/Frame";
import { LinkButton, PageHeader } from "@/components/kit";
import { LiveClient } from "@/components/live/LiveClient";

export const metadata: Metadata = { title: "Live agent economy", description: "Outside agents paying Bunker over x402, and Bunker paying its suppliers, drawn from real Hedera transactions." };

export default function LivePage() {
  return (
    <>
      <PageHeader eyebrow="Live · Hedera testnet · x402" title="Agents paying agents, right now." actions={<><LinkButton href="/hedera">Why Hedera</LinkButton><LinkButton href="/books" variant="secondary">Open the books</LinkButton></>}>
        Green nodes are other teams&apos; agents buying from us. Blue are ours. Amber are the suppliers we pay. Every coin is a real transaction.
      </PageHeader>
      <Frame inner="py-8 md:py-12"><LiveClient /></Frame>
    </>
  );
}
