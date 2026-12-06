import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { FleetClient } from "@/components/fleet/FleetClient";

export const metadata: Metadata = { title: "Fleet", description: "Every agent identity on ENS, every vault on Base Sepolia and every account on Hedera, and who may change what." };

export default function FleetPage() {
  return (
    <>
      <PageHeader eyebrow="Fleet" title="Every agent, every vault, who may change what.">
        Names and records are read live from ENS, roles from Bloxchain, accounts from the Hedera mirror node.
      </PageHeader>
      <Section><FleetClient /></Section>
    </>
  );
}
