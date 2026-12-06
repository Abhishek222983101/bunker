import proofs from "@/content/proofs.json";
import { BONUS_NOT_ENTERED } from "@/content/proof-display";
import { LandingHero } from "@/components/landing/LandingHero";
import { PipelineHero } from "@/components/landing/PipelineHero";
import { Frame } from "@/components/landing/Frame";
import { Reveal } from "@/components/landing/Reveal";
import { Sponsors } from "@/components/landing/Sponsors";
import { JudgePath } from "@/components/landing/JudgePath";
import { Faq, FinalCta, ForAgents, OneRule, SectionHead, UsedMarquee, WhyNow } from "@/components/landing/LandingSections";

export default function Home() {
  const entered = proofs.filter((p) => !(p.id in BONUS_NOT_ENTERED));
  const done = entered.filter((p) => p.status === "done").length;
  return (
    <>
      <PipelineHero />
      <UsedMarquee />
      <LandingHero proofsDone={done} proofsTotal={entered.length} />
      <Frame id="sponsors" inner="sec-pad !py-0">
        <div className="sec-pad">
          <Reveal>
            <SectionHead eyebrow="Built on three sponsors" title="Each one is a load-bearing wall." sub="Remove any one and the one rule stops holding." />
            <div className="mt-12"><Sponsors /></div>
          </Reveal>
        </div>
      </Frame>
      <Frame id="judge" tone="muted" inner="!py-0">
        <div className="sec-pad"><Reveal>
          <SectionHead eyebrow="Try it in 2 minutes" title="Seven stops, one story." />
          <div className="mt-12"><JudgePath /></div>
        </Reveal></div>
      </Frame>
      <Frame id="why" inner="!py-0"><div className="sec-pad"><Reveal><WhyNow /></Reveal></div></Frame>
      <Frame id="rule" tone="muted" inner="!py-0"><div className="sec-pad"><Reveal><OneRule /></Reveal></div></Frame>
      <Frame id="agents" inner="!py-0"><div className="sec-pad"><Reveal><ForAgents /></Reveal></div></Frame>
      <Frame id="faq" tone="muted" inner="!py-0">
        <div className="sec-pad"><Reveal>
          <SectionHead eyebrow="Questions" title="Straight answers." />
          <div className="mt-10 max-w-[900px]"><Faq /></div>
        </Reveal></div>
      </Frame>
      <Frame inner="!py-0"><div className="sec-pad"><Reveal><FinalCta /></Reveal></div></Frame>
    </>
  );
}
