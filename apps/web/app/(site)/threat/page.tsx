import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { ThreatClient } from "@/components/threat/ThreatClient";

export const metadata: Metadata = { title: "Threat level", description: "The live post-quantum threat level 0 to 3, with the evidence behind it and what each level triggers." };

export default function ThreatPage() {
  return (
    <>
      <PageHeader eyebrow="Threat" title="Why the level is what it is.">
        One number from 0 to 3, scored from advisories, papers, market odds and a canary, signed and posted to HCS. Every input links to its source.
      </PageHeader>
      <Section><ThreatClient /></Section>
    </>
  );
}
