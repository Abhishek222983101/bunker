// Canonical Hedera IDs (DESIGN-KERNEL.md). Copy from the kernel; never type from memory.
export const NETWORK = "testnet" as const;
export const X402_NETWORK = "hedera:testnet" as const;
export const MIRROR_URL = "https://testnet.mirrornode.hedera.com";
export const JSON_RPC = "https://testnet.hashio.io/api";

export const USDC = { id: "0.0.429274", decimals: 6 } as const; // x402 USDC (revenue)
export const USDC_DEFI = { id: "0.0.5449", decimals: 6 } as const; // Bonzo/SaucerSwap USDC [OBSERVED 6 Dec]
export const HBAR_DECIMALS = 8;

export const BLOCKY402 = { url: "https://api.testnet.blocky402.com", feePayer: "0.0.7162784" } as const;
export const RHIZO = { url: "https://api.rhizo.reza.dev", payee: "0.0.11716689" } as const;

/** Labelled owner sources. Anything funded by these is "ours" in the books (never outside revenue). */
export const OWNER_SOURCES = {
  operator: "0.0.11332739",
  demoBuyer: "0.0.11333306",
} as const;

export const AGENTS = ["desk", "watch", "cfo", "guard"] as const;
export type AgentName = (typeof AGENTS)[number];

export const TOPICS = ["threat", "reports", "decisions", "books", "ceremony"] as const;
export type TopicName = (typeof TOPICS)[number];

/** Which agent's key may submit to each topic (INTEGRATION §5.1). Admin key = guard. */
export const TOPIC_POSTER: Record<TopicName, AgentName> = {
  threat: "watch",
  reports: "desk",
  decisions: "cfo",
  books: "desk",
  ceremony: "guard",
};

/** Seed plan (BUILD-PLAN P1.3), in tinybars and USDC micro-units. One labelled transfer each, no top-ups. */
export const SEED: Record<AgentName, { hbar: bigint; usdc: bigint }> = {
  desk: { hbar: 50n * 10n ** 8n, usdc: 1_000_000n },
  watch: { hbar: 30n * 10n ** 8n, usdc: 2_000_000n },
  cfo: { hbar: 150n * 10n ** 8n, usdc: 2_000_000n },
  guard: { hbar: 40n * 10n ** 8n, usdc: 0n },
};

export const hashscan = {
  account: (id: string) => `https://hashscan.io/testnet/account/${id}`,
  topic: (id: string) => `https://hashscan.io/testnet/topic/${id}`,
  token: (id: string) => `https://hashscan.io/testnet/token/${id}`,
  schedule: (id: string) => `https://hashscan.io/testnet/schedule/${id}`,
  tx: (id: string) => `https://hashscan.io/testnet/transaction/${encodeURIComponent(id)}`,
  message: (topic: string, seq: number) => `https://hashscan.io/testnet/topic/${topic}/message/${seq}`,
};

/** x402 prices in USDC micro-units (6 dp). Check $0.01 · Threat $0.001 · Notary $0.002 (DESIGN-KERNEL). */
export const PRICES = { check: 10_000n, threat: 1_000n, notary: 2_000n, watch: 50_000n } as const;
/** Accounts whose payments are ours (seed sources + our own agents) and never count as outside revenue. */
export const OURS_STATIC: readonly string[] = [OWNER_SOURCES.operator, OWNER_SOURCES.demoBuyer];
