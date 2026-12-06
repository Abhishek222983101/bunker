import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { DecisionsClient } from "@/components/decisions/DecisionsClient";

export const metadata: Metadata = { title: "Decisions", description: "The CFO's audit trail: why money moved, which rules passed, every transaction." };

export default function DecisionsPage() {
  return (
    <>
      <PageHeader eyebrow="Decisions" title="Why the money moved.">Each decision shows what the CFO saw, what it weighed, what it chose, which guardrails it passed and the transactions. Open the latest one.</PageHeader>
      <Section><DecisionsClient /></Section>
    </>
  );
}
