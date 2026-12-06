/**
 * Display classes for the proof wall. The rows and their `done` status come from proofs.json (synced from the DB);
 * this map only says how a row is *shown*. It never turns a planned row into a proven one.
 */
export const TRACKS = [
  { id: "MPA", label: "Hedera MPA", long: "Hedera: Most Profitable Agent", sponsor: "Hedera" },
  { id: "SDA", label: "Hedera DeFi", long: "Hedera: Smart DeFi Agent", sponsor: "Hedera" },
  { id: "ENS", label: "ENS", long: "ENS", sponsor: "ENS" },
  { id: "BLX", label: "Bloxchain", long: "Bloxchain", sponsor: "Bloxchain" },
  { id: "G", label: "General", long: "ETHGlobal rules", sponsor: "ETHGlobal" },
] as const;

/** Bonus tracks we did not enter: excluded from every count, listed in a footnote. */
export const BONUS_NOT_ENTERED: Record<string, string> = {
  "MPA-X1": "Mainnet with real revenue: bonus track, not entered (testnet only).",
  "ENS-X1": "Mainnet bonus: not entered (testnet only).",
};

/** Rows proven only by the demo video or the submission form. Shown as a neutral badge, never as "not yet proven". */
export const DEMO_VIDEO = new Set(["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "G9", "MPA-Q5", "SDA-Q3", "BLX-Q3b"]);

export const trackOf = (id: string) => id.split("-")[0].replace(/^G\d+$/, "G");
export type ProofState = "proven" | "video" | "open" | "bonus";
export function stateOf(id: string, status: string): ProofState {
  if (id in BONUS_NOT_ENTERED) return "bonus";
  if (status === "done") return "proven";
  if (DEMO_VIDEO.has(id)) return "video";
  return "open";
}
