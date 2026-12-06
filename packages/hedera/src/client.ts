// One SDK client per call site; the operator is set explicitly (never a hidden global).
import { Client, PrivateKey, AccountId } from "@hiero-ledger/sdk";

export function getClient(accountId: string, key: PrivateKey): Client {
  const c = Client.forTestnet().setOperator(AccountId.fromString(accountId), key);
  c.setMaxAttempts(5);
  c.setRequestTimeout(30_000);
  return c;
}

/** Parses a private key string from an owner env file: DER (302e/3030…) or raw hex, ECDSA. */
export function parseEcdsaKey(s: string): PrivateKey {
  const v = s.trim().replace(/^0x/, "");
  if (/^30[0-9a-f]{2}/i.test(v) && v.length > 64) return PrivateKey.fromStringDer(v);
  return PrivateKey.fromStringECDSA(v);
}
