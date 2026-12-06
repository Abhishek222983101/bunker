import type { Metadata } from "next";
import { SponsorPage } from "@/components/sponsors/SponsorPage";
import { CFG } from "@/components/sponsors/config";

export const metadata: Metadata = { title: CFG.ens.headline, description: CFG.ens.lead };

export default function Page() {
  return <SponsorPage slug="ens" />;
}
