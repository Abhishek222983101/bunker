import type { Metadata } from "next";
import { LinkButton, PageHeader, Section } from "@/components/kit";
import { BooksClient } from "@/components/books/BooksClient";

export const metadata: Metadata = { title: "Books", description: "Bunker's revenue and costs, outside buyers split from its own accounts, every line linked to HashScan." };

export default function BooksPage() {
  return (
    <>
      <PageHeader eyebrow="Books" title="What the desk earned and spent."
        actions={<LinkButton href="https://hashscan.io/testnet/account/0.0.11757048" external variant="secondary">Open the desk on HashScan</LinkButton>}>
        Outside buyers and our own accounts are kept apart. Only outside buyers count as revenue.
      </PageHeader>
      <Section><BooksClient /></Section>
    </>
  );
}
