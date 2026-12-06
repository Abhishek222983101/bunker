import type { Metadata } from "next";
import proofs from "@/content/proofs.json";
import { LinkButton, PageHeader, ProofChip, Section } from "@/components/kit";
import { ProofWall, type ProofRow } from "@/components/proofs/ProofWall";

export const metadata: Metadata = { title: "Proofs", description: "Every sponsor requirement row resolved to a link that opens: HashScan, BaseScan, Etherscan, ENS app." };

export default function ProofsPage() {
  const rows = proofs as ProofRow[];
  return (
    <>
      <PageHeader eyebrow="Proofs" title="Every row opens to something real."
        actions={<><LinkButton href="https://github.com/Abhishek222983101/bunker/blob/main/docs/06-proofs/PROOFS.md" external variant="secondary">PROOFS.md in the repo</LinkButton><LinkButton href="/docs/proofs" variant="ghost">How to read this</LinkButton></>}>
        Requirement ID on the left, the thing it proves on the right. Rows without a working proof are shown too, labelled not yet proven.
      </PageHeader>
      <Section>
        <ProofWall rows={rows} />
        <div className="mt-8 flex flex-wrap gap-2"><ProofChip href="/api/data/books" label="Books JSON" /><ProofChip href="https://github.com/Abhishek222983101/bunker" label="Repository" /><ProofChip href="/status" label="Live status" /></div>
      </Section>
    </>
  );
}
