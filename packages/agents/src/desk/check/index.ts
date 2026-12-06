// The Check: target → facts + findings → grade → actions. Every finding carries evidence a buyer can open.
import { grade, type Finding, type Graded } from "@bunker/core";
import { mirror as defaultMirror, type Mirror } from "@bunker/hedera/mirror";
import { parseTarget, TargetError, type Target } from "./target.ts";
import { collectHedera, noSuccession } from "./collectors/hedera.ts";
import { collectEvm } from "./collectors/evm.ts";
import { collectEns } from "./collectors/ens.ts";

export { parseTarget, TargetError, type Target };
export * from "./collectors/hedera.ts";
export { evmFindings } from "./collectors/evm.ts";

export type CheckReport = {
  v: 1;
  target: string;
  kind: "hedera-token" | "hedera-account" | "evm-address" | "ens-name";
  grade: Graded["grade"];
  score: number;
  headline: string;
  findings: Finding[];
  actions: string[];
  facts: unknown;
  as_of: string;
};

export class NotFound extends Error {}

export async function runCheck(raw: string, deps: { mirror?: Mirror } = {}): Promise<CheckReport> {
  const t = parseTarget(raw);
  const m = deps.mirror ?? defaultMirror();
  if (t.kind === "hedera") {
    const r = await collectHedera(t.id, m);
    if (!r) throw new NotFound(`${t.id} is neither an account nor a token on Hedera testnet`);
    return report(t.id, r.facts.type === "token" ? "hedera-token" : "hedera-account", r.findings, r.facts);
  }
  if (t.kind === "evm") {
    const r = await collectEvm(t.address);
    return report(t.address, "evm-address", [...r.findings, noSuccession([])], r.facts);
  }
  const e = await collectEns(t.name);
  if (!e.facts.address && Object.values(e.facts.pq).every((v) => !v)) throw new NotFound(`${t.name} does not resolve on Sepolia`);
  const ev = e.facts.address ? await collectEvm(e.facts.address) : { findings: [], facts: [] };
  const committed = e.findings.some((f) => f.id === "pq.committed");
  return report(t.name, "ens-name", [...e.findings, ...ev.findings, ...(committed ? [] : [noSuccession([{ label: "ENS app (Sepolia)", url: `https://sepolia.app.ens.domains/${e.facts.name}` }])])], { ens: e.facts, evm: ev.facts });
}

function report(target: string, kind: CheckReport["kind"], findings: Finding[], facts: unknown): CheckReport {
  const g = grade(findings);
  const worst = g.findings.find((f) => f.points < 0);
  return { v: 1, target, kind, grade: g.grade, score: g.score, headline: worst ? worst.title : g.findings[0]?.title ?? "No risks found", findings: g.findings, actions: g.actions, facts, as_of: new Date().toISOString() };
}
