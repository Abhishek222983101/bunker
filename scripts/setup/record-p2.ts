// Records P2 proof artefacts passed on the command line: name=url pairs, plus optional row ids.
import "../lib/env.ts";
import { recordArtefact, recordProof } from "../lib/proofs.ts";
for (const a of process.argv.slice(2)) {
  const [kind, name, chain, id, url, ...note] = a.split("|");
  if (kind === "row") await recordProof(name!, { url: url!, chain: chain || undefined, note: note.join("|") || undefined });
  else await recordArtefact({ name: name!, kind: kind!, chain: chain!, id: id || undefined, url: url!, note: note.join("|") || undefined });
}
console.log("recorded");
