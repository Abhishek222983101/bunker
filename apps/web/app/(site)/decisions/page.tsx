import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { DecisionsClient } from "@/components/decisions/DecisionsClient";

export const metadata: Metadata = { title: "Decisions", description: "The CFO's audit trail: why money moved, which rules passed, every transaction." };

export default function DecisionsPage() {
  return (
    <>
      <PageHeader eyebrow="Decisions" title="Why the money moved.">Saw, weighed, chose, checked, paid. Open the latest.</PageHeader>
      <Section><DecisionsClient /></Section>
    </>
  );
}
