import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { DrillClient } from "@/components/drill/DrillClient";

export const metadata: Metadata = { title: "Q-Day drill", description: "A labelled drill: an attacker holds the old key and every chain's exit rules reject it." };

export default function DrillPage() {
  return (
    <>
      <PageHeader eyebrow="Drill" title="The attacker has the old key.">A labelled Q-Day drill. Each step has a proof, each attacker attempt shows rejected or allowed, and nothing here is mixed into real data.</PageHeader>
      <Section><DrillClient /></Section>
    </>
  );
}
