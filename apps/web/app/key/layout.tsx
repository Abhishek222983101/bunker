import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./key.css";

// Self-hosted at build time by next/font: no third-party request at runtime (the page has connect-src 'none').
const plexSans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-sans", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Bunker Key",
  description: "Offline approver for Bunker ceremonies.",
  manifest: "/key.webmanifest",
  robots: { index: false, follow: false },
  icons: { icon: "/key-icon.svg", apple: "/key-icon-192.png" },
  appleWebApp: { capable: true, title: "Bunker Key", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#1d3cff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function KeyLayout({ children }: { children: React.ReactNode }) {
  // No site nav, no links. Build tag lets the demo video match the app to the repo.
  const build = (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7);
  return (
    <div className={`key-page ${plexSans.variable} ${plexMono.variable}`}>
      <div className="key-shell">
        <header className="key-head">
          <span className="key-brand">
            <svg viewBox="0 0 512 512" aria-hidden="true">
              <rect width="512" height="512" fill="#1d3cff" />
              <g fill="none" stroke="#fff" strokeWidth="40" strokeLinecap="square">
                <circle cx="196" cy="256" r="74" />
                <path d="M270 256h170M392 256v56M336 256v40" />
              </g>
            </svg>
            Bunker Key
          </span>
          <span className="key-net" id="key-net">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M12 20h.01M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5-2.7M2 8.8a15 15 0 0 1 4.2-2.6M19 12.9a10 10 0 0 0-2-1.4M22 8.8a15 15 0 0 0-8.4-3.7M2 2l20 20" />
            </svg>
            Makes no network calls
          </span>
        </header>
        {children}
        <footer className="key-foot key-mono">Build {build}</footer>
      </div>
    </div>
  );
}
