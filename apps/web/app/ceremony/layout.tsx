import { IBM_Plex_Mono, Instrument_Serif } from "next/font/google";

// Segment-scoped font variables with fallbacks in the CSS; P9 moves these to the root layout and nothing here changes.
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-instrument-serif", display: "swap" });

export default function CeremonyLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${mono.variable} ${serif.variable}`}>{children}</div>;
}
