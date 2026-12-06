export const LEVELS = [
  { n: 0, code: "L0", label: "calm", does: "The CFO optimises runway and yield.", color: "var(--good)", soft: "var(--good-soft)" },
  { n: 1, code: "L1", label: "elevated", does: "Hot keys rotate in place. Schedule expiries shorten.", color: "var(--signal)", soft: "var(--brand-soft)" },
  { n: 2, code: "L2", label: "high", does: "The CFO de-risks. Vault withdrawals take the review path only.", color: "var(--warn)", soft: "var(--warn-soft)" },
  { n: 3, code: "L3", label: "critical", does: "Exit ceremony, Bloxchain lockdown, ENS evacuating, the owner gets a call.", color: "var(--risk)", soft: "var(--risk-soft)" },
] as const;
