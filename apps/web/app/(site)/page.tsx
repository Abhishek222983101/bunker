import proofs from "@/content/proofs.json";
import { LandingHero } from "@/components/landing/LandingHero";
import { Frame } from "@/components/landing/Frame";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Explore, FinalCta, Faq, ForAgents, KpiStrip, OneRule, UsedMarquee, WhyNow } from "@/components/landing/LandingSections";
import { Eyebrow } from "@/components/landing/Frame";

export default function Home() {
  const done = proofs.filter((p) => p.status === "done").length;
  return (
    <>
      <LandingHero />
      <UsedMarquee />
      <Frame inner="py-10 md:py-14"><KpiStrip proofsDone={done} proofsTotal={proofs.length} /></Frame>
      <Frame id="why" tone="muted" inner="py-14 md:py-24"><WhyNow /></Frame>
      <Frame id="how" inner="py-14 md:py-24"><HowItWorks /></Frame>
      <Frame id="rule" tone="muted" inner="py-14 md:py-24"><OneRule /></Frame>
      <Frame id="agents" inner="py-14 md:py-24"><ForAgents /></Frame>
      <Frame tone="muted" inner="py-14 md:py-24"><Explore /></Frame>
      <Frame id="faq" inner="py-14 md:py-24">
        <Eyebrow>Questions</Eyebrow>
        <h2 className="font-display max-w-[16ch] text-[40px] leading-[0.98] md:text-[56px]">Straight answers.</h2>
        <div className="mt-8 max-w-[820px]"><Faq /></div>
      </Frame>
      <Frame tone="muted" inner="py-14 md:py-20"><FinalCta /></Frame>
    </>
  );
}
