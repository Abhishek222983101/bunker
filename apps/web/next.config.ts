import type { NextConfig } from "next";

// /key is the offline Bunker Key PWA: it must never talk to the network.
// Lane B owns the final policy (ARCH §13); this is the strict placeholder.
const KEY_CSP = [
  "default-src 'self'",
  "connect-src 'none'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "worker-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  // The Hiero SDK's protobuf namespace breaks when bundled (Transaction.fromBytes → undefined .encode); load it from node_modules.
  serverExternalPackages: ["@hiero-ledger/sdk"],
  partialPrefetching: true,
  transpilePackages: [
    "@bunker/core",
    "@bunker/hedera",
    "@bunker/ens",
    "@bunker/bloxchain",
    "@bunker/agents",
    "@bunker/db",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // /docs/<slug>.md serves each doc as plain markdown for agents.
  async rewrites() {
    return [{ source: "/docs/:path*.md", destination: "/docs-md/:path*" }];
  },
  // Sponsor showcases moved from /how/<sponsor> to /<sponsor>.
  async redirects() {
    return ["hedera", "ens", "bloxchain"].map((s) => ({ source: `/how/${s}`, destination: `/${s}`, permanent: true }));
  },
  async headers() {
    return [
      {
        source: "/key/:path*",
        headers: [
          { key: "Content-Security-Policy", value: KEY_CSP },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=(self)" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
