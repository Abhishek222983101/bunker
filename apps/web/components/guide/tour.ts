/** The judge tour: order, and one sentence of what to look at on each page. */
export const TOUR = [
  { href: "/live", label: "Live economy", look: "Watch coins move: outside agents paying Bunker over x402, Bunker paying its suppliers." },
  { href: "/hedera", label: "Hedera", look: "Two tracks, every criterion ticked with a proof chip. Open one." },
  { href: "/check", label: "Check", look: "Paste an account id and run the free check. It returns a signed grade." },
  { href: "/threat", label: "Threat", look: "The public level 0 to 3, and the evidence the watch agent used." },
  { href: "/decisions", label: "CFO decisions", look: "Pick a decision: what it did, what it rejected, and the HCS message." },
  { href: "/ceremony", label: "Ceremony", look: "Money moves only when the offline phone approves. Read the three steps." },
  { href: "/drill", label: "Drill", look: "A rehearsed Q-Day: alarm, lockdown, exit. All labelled DRILL." },
  { href: "/proofs", label: "Proofs", look: "Every claim with its transaction. Filter by sponsor, open any chip." },
] as const;
export const TOUR_KEY = "bunker.tour";
export const STEP_DONE = "bunker:step-done";
