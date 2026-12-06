// Quantum-exposure + control grade (ARCH §9.1). Pure: findings in → grade out. Evidence and actions travel with findings.
export type Evidence = { label: string; url: string };
export type FindingId =
  | "token.single_key_power"      // one classical key holds a money power (mint, freeze, wipe, admin)
  | "account.exposed_key_value"   // exposed public key guarding real value
  | "account.allowance"           // someone else can already move this account's money
  | "pq.no_succession"            // no pq.next committed
  | "key.unrotated"               // hot key unrotated > 30 d while threat ≥ L1
  | "account.sealed"              // funds at rest in a hollow, never-signed account
  | "account.threshold_cold"      // KeyList / threshold with more than one signer
  | "pq.committed"                // pq.next committed and pq.key verifies
  | "info";

export type Finding = {
  id: FindingId;
  title: string;          // plain words, ≤ 90 chars
  detail: string;
  points: number;         // negative = risk
  evidence: Evidence[];
  action?: string;        // one-line fix
};

export type Grade = "A" | "B" | "C" | "D" | "E" | "F";
export type Graded = { grade: Grade; score: number; points: number; findings: Finding[]; actions: string[] };

/** Points per finding type. Token powers are charged per power, so one key that can mint AND freeze is worse than one that can only mint. */
export const POINTS: Record<FindingId, number> = {
  "token.single_key_power": -40,
  "account.exposed_key_value": -25,
  "account.allowance": -10,
  "pq.no_succession": -15,
  "key.unrotated": -10,
  "account.sealed": 15,
  "account.threshold_cold": 10,
  "pq.committed": 15,
  info: 0,
};

export function gradeOf(score: number): Grade {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 45) return "D";
  if (score >= 30) return "E";
  return "F";
}

export function grade(findings: Finding[]): Graded {
  const points = findings.reduce((n, f) => n + f.points, 0);
  const score = Math.max(0, Math.min(100, 100 + points));
  const sorted = [...findings].sort((a, b) => a.points - b.points); // worst first
  const actions = [...new Set(sorted.map((f) => f.action).filter((a): a is string => !!a))];
  return { grade: gradeOf(score), score, points, findings: sorted, actions };
}
