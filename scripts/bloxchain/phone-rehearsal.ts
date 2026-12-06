// Rehearses the P6.7 path with the dev key standing in for the phone: the laptop builds the unsigned meta-tx and shows the digest,
// the "phone" signs the RAW digest (sign({hash}), no EIP-191 prefix), the laptop attaches the signature and broadcasts.
// Usage: phone-rehearsal.ts [cancel|approve] [bunker|client]
import "../lib/env.ts";
import { decodeMeta, encodeMeta, phoneRequest, requestWithdrawal, reviewMeta, submitPhoneSignature, digestMatchesTypedData, usdc, type FleetKey } from "../../packages/bloxchain/src/index.ts";
import { actorAccount } from "./lib/store.ts";
import { note, setup } from "./lib/common.ts";

const kind = (process.argv[2] ?? "cancel") as "approve" | "cancel";
const s = await setup((process.argv[3] ?? "client") as FleetKey);
const w = await requestWithdrawal(s.c, { requester: s.requester, usdc: s.usdc, to: s.owner.address, amount: usdc("0.1") });
await note(s.vault, "withdrawal.requested.phone-rehearsal", w.hash, "success", "PENDING", { txId: String(w.txId) });
const unsigned = await reviewMeta(s.c, w.txId!, s.reviewer.address, kind);
const wire = encodeMeta(unsigned); // what the laptop keeps between showing the QR and broadcasting
const req = phoneRequest(s.c, unsigned);
console.log("rows for the phone:", JSON.stringify({ ...req, typedDataMatchesDigest: digestMatchesTypedData(s.c, unsigned) }));
const signature = await (await actorAccount("reviewerDev")).sign({ hash: req.digest }); // the phone's job
const out = await submitPhoneSignature(s.c, { kind, unsigned: decodeMeta(wire), signature, broadcaster: s.broadcaster });
await note(s.vault, `review.phone-rehearsal.${kind}`, out.hash, "success", out.status!, { txId: String(w.txId), signedRaw: true, temporaryReviewer: true });
