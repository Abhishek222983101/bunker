import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { CheckClient } from "@/components/check/CheckClient";

export const metadata: Metadata = { title: "Check a target", description: "Grade any Hedera account, token, EVM address or ENS name for post-quantum exposure. Free grade, signed report over x402." };

export default function CheckPage() {
  return (
    <>
      <PageHeader eyebrow="Check" title="Is the key behind this account exposed?">
        Paste a target. The grade is free. The signed, anchored report costs $0.01, paid by your agent over x402.
      </PageHeader>
      <Section><CheckClient /></Section>
    </>
  );
}
