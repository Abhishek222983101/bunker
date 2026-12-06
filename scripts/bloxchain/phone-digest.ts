// P6.7 helper: for a PENDING request, print the EIP-712 digest the phone must sign and the rows to show the human (JSON).
// Usage: phone-digest.ts <approve|cancel> <txId> [bunker|client]. The phone signs `digest` RAW (sign({hash})); then call
// `submitPhoneSignature` (packages/bloxchain: attachSignature + submitReview) with the 65-byte signature.
import "../lib/env.ts";
import { digestMatchesTypedData, phoneRequest, reviewMeta, type FleetKey } from "../../packages/bloxchain/src/index.ts";
import { setup } from "./lib/common.ts";

const kind = process.argv[2] as "approve" | "cancel";
const txId = BigInt(process.argv[3] ?? "0");
const s = await setup((process.argv[4] ?? "bunker") as FleetKey);
const m = await reviewMeta(s.c, txId, s.rec.reviewer.address, kind);
console.log(JSON.stringify({ ...phoneRequest(s.c, m), typedDataMatchesDigest: digestMatchesTypedData(s.c, m) }, null, 2));
