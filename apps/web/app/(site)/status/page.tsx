import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { StatusClient } from "@/components/status/StatusClient";

export const metadata: Metadata = { title: "Status", description: "Is Bunker alive right now: worker heartbeat, last run per agent, chain and facilitator reachability." };

export default function StatusPage() {
  return (
    <>
      <PageHeader eyebrow="Status" title="Is it alive right now?">Worker heartbeat, last run of each agent, and whether the chains and the payment facilitator answer. Refreshes every 10 seconds.</PageHeader>
      <Section><StatusClient /></Section>
    </>
  );
}
