import { z } from "zod";

const hex = (min = 2) => z.string().regex(/^(0x)?[0-9a-fA-F]+$/).min(min);
const addr = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
const b64 = z.string().regex(/^[A-Za-z0-9+/]+={0,2}$/).min(8);

export const pairingSchema = z.object({
  v: z.literal(1),
  secp256k1_pub: z.string().regex(/^0[23][0-9a-fA-F]{64}$/),
  evm_reviewer: addr,
  recovery_addr: addr,
  sealed: z.tuple([addr, addr]),
  sealed_pubs: z.tuple([z.string().regex(/^0[23][0-9a-fA-F]{64}$/), z.string().regex(/^0[23][0-9a-fA-F]{64}$/)]),
  mldsa_pk: b64,
  slh_pk: b64,
  key_id: hex(32),
  pq_next: hex(64),
});
