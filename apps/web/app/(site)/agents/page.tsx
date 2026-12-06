import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { AgentsClient } from "@/components/status/AgentsClient";

export const metadata: Metadata = { title: "Agents", description: "What each Bunker agent did last: runs, refusals by the policy gate, purchases, scored decisions and adaptive pricing." };

export default function AgentsPage() {
  return (
    <>
      <PageHeader eyebrow="Agents" title="Four agents, always on.">What each one did last, what the policy gate refused, what it bought and how its prices adapt. All read live from the worker.</PageHeader>
      <Section><AgentsClient /></Section>
    </>
  );
}
