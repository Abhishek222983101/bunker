// Proof recording (AGENTS.md "after every sub-phase"). Requirement rows live in docs/06-proofs/proofs.json
// (one row per sponsor-matrix ID); on-chain artefacts without a row live in docs/06-proofs/artefacts.json.
// Both are mirrored into Neon `proofs` so /proofs can render them. Run `pnpm proofs:sync` to regenerate the .md files.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { proofs as proofsTable, db as makeDb } from "@bunker/db";
import { ROOT } from "./env.ts";

export type ProofRow = { id: string; title: string; url: string | null; chain: string | null; status: "planned" | "done" | "cut"; links?: Link[]; note?: string };
export type Link = { label: string; url: string; chain?: string };
export type Artefact = { name: string; kind: string; chain: string; url: string; id?: string; note?: string; at: string };

const ROWS = `${ROOT}docs/06-proofs/proofs.json`;
const ARTS = `${ROOT}docs/06-proofs/artefacts.json`;
const read = <T>(p: string, d: T): T => (existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : d);
const write = (p: string, v: unknown) => writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);

/** Marks a requirement row done with its primary proof link (plus optional extra links). */
export async function recordProof(id: string, proof: { url: string; chain?: string; note?: string; links?: Link[] }) {
  const rows = read<ProofRow[]>(ROWS, []);
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error(`unknown proof row ${id}`);
  Object.assign(row, { url: proof.url, chain: proof.chain ?? row.chain, status: "done" as const });
  if (proof.note) row.note = proof.note;
  if (proof.links?.length) row.links = [...(row.links ?? []).filter((l) => !proof.links!.some((n) => n.url === l.url)), ...proof.links];
  write(ROWS, rows);
  await makeDb().insert(proofsTable).values({ rowId: id, title: row.title, url: proof.url, chain: row.chain, kind: "requirement", verifiedAt: new Date(), notes: proof.note ?? null })
    .onConflictDoUpdate({ target: proofsTable.rowId, set: { url: proof.url, verifiedAt: new Date(), notes: proof.note ?? null } });
}

/** Records an on-chain artefact (account, topic, schedule, tx) by a stable name. */
export async function recordArtefact(a: Omit<Artefact, "at">) {
  const arts = read<Artefact[]>(ARTS, []);
  const next = { ...a, at: new Date().toISOString() };
  const i = arts.findIndex((x) => x.name === a.name);
  if (i >= 0) arts[i] = next; else arts.push(next);
  write(ARTS, arts);
  await makeDb().insert(proofsTable).values({ rowId: `art:${a.name}`, title: a.name, url: a.url, chain: a.chain, kind: a.kind, verifiedAt: new Date(), notes: a.note ?? null })
    .onConflictDoUpdate({ target: proofsTable.rowId, set: { url: a.url, verifiedAt: new Date(), notes: a.note ?? null } });
}
