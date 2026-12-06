import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { VerifyClient } from "@/components/verify/VerifyClient";

export const metadata: Metadata = {
  title: "Verify a report",
  description: "Check a Bunker report in your browser. The hash, the ML-DSA-65 signature and the SLH-DSA-128s signature are recomputed locally by a Rust/WASM verifier.",
};

export default function VerifyPage() {
  return (
    <>
      <PageHeader eyebrow="Verify" title="Verify a Bunker report in your browser">
        Paste a report id or the report JSON. The public keys are fetched, then the hash and both post-quantum signatures are recomputed here by a Rust verifier compiled to WebAssembly.
      </PageHeader>
      <Section><VerifyClient /></Section>
    </>
  );
}
