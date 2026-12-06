import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

/* Allo (Josh Puckett, 2026, SIL OFL 1.1): variable weight, roundness and optical size. */
const allo = localFont({ src: "./fonts/AlloVariable.woff2", variable: "--font-allo", weight: "100 900", display: "swap" });
const display = Instrument_Serif({ subsets: ["latin"], variable: "--font-display-face", display: "swap", weight: "400", style: ["normal", "italic"] });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "https://bunker-delta-two.vercel.app"),
  title: { default: "Bunker: agents can pull the alarm, never pick the exit", template: "%s · Bunker" },
  description:
    "Bunker is a company of agents on Hedera, ENS and Bloxchain. It sells post-quantum readiness to other agents and moves its own money through exits humans committed in advance.",
  openGraph: { title: "Bunker", description: "Agents can pull the alarm. They can never pick the exit.", type: "website" },
};
export const viewport: Viewport = { themeColor: "#fafafa", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${allo.variable} ${display.variable} ${mono.variable}`}>
      <body className="flex min-h-dvh flex-col overflow-x-clip">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
          Skip to content
        </a>
        {children}
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
