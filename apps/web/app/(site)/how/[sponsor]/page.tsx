import { redirect } from "next/navigation";

export const instant = false;

/* Sponsor pages moved to /hedera, /ens and /bloxchain (next.config.ts also redirects). */
export default async function Moved({ params }: { params: Promise<{ sponsor: string }> }) {
  const { sponsor } = await params;
  redirect(["hedera", "ens", "bloxchain"].includes(sponsor) ? `/${sponsor}` : "/how");
}
