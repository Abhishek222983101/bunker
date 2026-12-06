// The pairing payload the phone shows and the laptop stores (ARCH §9.8, BUILD-PLAN B0.3).
export type Pairing = {
  v: 1;
  secp256k1_pub: string; // compressed, hex
  evm_reviewer: string; // 0x address of the approver key (Bloxchain REVIEWER)
  recovery_addr: string;
  sealed: [string, string];
  sealed_pubs: [string, string];
  mldsa_pk: string; // base64, generation 0
  slh_pk: string; // base64, generation 0
  key_id: string;
  pq_next: string; // pqCommitment(generation 1 public keys), hex
};
