// Exact record key strings (ens/INTEGRATION.md §6.1).
export const KEY = {
  context: "agent-context",
  endpoint: (kind: "mcp" | "a2a" | "web") => `agent-endpoint[${kind}]`,
  paymentPreference: "payment-preference",
  accountsChains: "accounts-chains",
  accounts: (chainId: number) => `accounts[${chainId}]`,
  accountConsent: (chainId: number, account: string) => `accounts[${chainId}][${account.toLowerCase()}]`,
  pqAlg: "pq.alg",
  pqKey: "pq.key",
  pqNext: "pq.next",
  pqStatus: "pq.status",
  vaultBase: "vault.base",
  threatLevel: "threat.level",
} as const;

export const PQ_STATUS = ["ok", "rotating", "evacuating", "succeeded", "compromised"] as const;
export type PqStatus = (typeof PQ_STATUS)[number];
