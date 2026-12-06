import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { ThreatClient } from "@/components/threat/ThreatClient";

export const metadata: Metadata = { title: "Threat level", description: "The live post-quantum threat level 0 to 3, with the evidence behind it and what each level triggers." };

export default function ThreatPage() {
  return (
    <>
      <PageHeader eyebrow="Threat" title="Why the level is what it is.">
        One level, 0 to 3. Signed, posted to HCS, every input sourced.
      </PageHeader>
      <Section><ThreatClient /></Section>
    </>
  );
}
