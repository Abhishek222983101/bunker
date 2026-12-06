// P4.6 (ENS-H8): each agent name lists the accounts it operates, and each account signs its own EIP-712 consent.
// Accounts per agent: its Sepolia key (chain 11155111) and its Hedera ECDSA key as an EVM alias (chain 296). Owner-signed record write.
import "../lib/env.ts";
import {
  HEDERA_TESTNET_ID, KEY, SEPOLIA_ID, encodeAccountList, encodeChainList, encodeConsentRecord, explorer, hederaSigner, parentName, sepoliaPublic,
  sepoliaSigner, sepoliaWallet, signConsent, verifyConsent, writeRecords, readEnsState, writeEnsState, type FleetLabel, type Hex,
} from "../../packages/ens/src/index.ts";
import { recordArtefact } from "../lib/proofs.ts";
import { ownerAccount } from "../ens/lib.ts";
import { AGENT_OF } from "../ens/facts.ts";

const parent = parentName();
const pub = sepoliaPublic();
const owner = sepoliaWallet(ownerAccount());
const expiresAt = BigInt(Math.floor(Date.now() / 1000) + 365 * 24 * 3600);
const LABELS: FleetLabel[] = ["watch", "check", "notary", "cfo", "guard"];

for (const label of LABELS) {
  const st = await readEnsState(parent);
  const entry = st.agents[label]!;
  const agent = AGENT_OF[label]!;
  const accounts = [{ chainId: SEPOLIA_ID, signer: await sepoliaSigner(agent) }, { chainId: HEDERA_TESTNET_ID, signer: await hederaSigner(agent) }];
  const data: Record<string, Hex> = { [KEY.accountsChains]: encodeChainList(accounts.map((a) => a.chainId)) };
  for (const a of accounts) {
    const signature = await signConsent(a.signer, { name: entry.name, accountChainId: a.chainId, expiresAt });
    const record = encodeConsentRecord(expiresAt, signature);
    const verdict = await verifyConsent({ name: entry.name, accountChainId: a.chainId, account: a.signer.address }, record);
    if (!verdict.ok) throw new Error(`own consent does not verify: ${verdict.reason}`);
    data[KEY.accounts(a.chainId)] = encodeAccountList([a.signer.address]);
    data[KEY.accountConsent(a.chainId, a.signer.address)] = record;
  }
  const tx = await writeRecords(owner, pub, { resolver: entry.resolver, name: entry.name, records: { data } });
  await writeEnsState(parent, (s) => ({ ...s, txs: { ...s.txs, [`consents:${label}`]: tx } }));
  console.log(`+ ${entry.name.padEnd(26)} ${accounts.length} accounts with consent  ${explorer.sepoliaTx(tx)}`);
  await recordArtefact({ name: `ens-consents-${label}`, kind: "ens-tx", chain: "sepolia", url: explorer.sepoliaTx(tx), id: entry.name, note: "ENSIP-28 accounts lists and EIP-712 consents (Sepolia key + Hedera EVM alias)" });
}
process.exit(0);
