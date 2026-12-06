---
ensip: draft (number not assigned)
title: Post-quantum key succession records
status: draft, not submitted
author: Bunker team (ETHGlobal Agentic Markets, 6 Dec 2026)
created: 2026-12-06
depends-on: ENSIP-5 (text records), ENSIP-24 (data records, optional)
related: ENSIP-25, ENSIP-26, ENSIP-28
---

# ENSIP-draft: Post-quantum key succession records

This is a draft written during a hackathon. It is not an accepted ENSIP. Open points are marked `[OPEN]`. Test vectors are placeholders until the reference implementation produces them.

## Abstract

This draft defines four text records that let an ENS name publish:
- which post-quantum (PQ) signature algorithms its operator uses (`pq.alg`);
- a hash of the public keys in use now (`pq.key`);
- a hash commitment to the public keys that will replace them (`pq.next`);
- a short status flag (`pq.status`).

A verifier accepts a new key set only if it hashes to the `pq.next` that was published before the key set appeared. The commitment is made while things are calm, so a later break of the old keys cannot be used to mint a successor. The design is pre-rotation, as in KERI.

## Motivation

### Why keys will need to change

Evidence from the first week of December 2026 (collected in the Bunker research file `research/ideation/13-PQ-DIRECTION.md`, with links):

| Date | Event |
|---|---|
| 30 Nov 2026 | Four lattice papers published that "lower long-term confidence in structured lattices". CIRG recommends hybrids across different math families, plus agility |
| 2 Dec 2026 | NSA tells national-security system owners to "immediately accelerate" PQC. A joint ONCD, NSA and CISA statement follows |
| 3 Dec 2026 | NIST asks organisations to "aggressively accelerate" |
| 7 Oct 2026 | A public "bunker mode" proposal: AI may recover ECDSA keys sooner than expected |

Two lessons:
1. Classical keys (ECDSA) may break on short notice.
2. No single PQ family is safe from doubt, so operators will mix families and change them.

### Why publish the commitment before a break

After a break, anyone can forge a signature from the old key. A name that says "my new key is X" at that point cannot be trusted by key alone, because an attacker can say the same.

Pre-rotation fixes this. While keys are healthy, the owner publishes only a hash of the next keys. The next public keys are not shown. After a break, the owner reveals the next keys. A verifier checks that they hash to the commitment that was already on chain. An attacker who holds only the old keys cannot produce a key set with that hash.

This is the KERI pre-rotation idea. ENS gives it a neutral, ordered, public log that agents can read without trusting the operator's server.

Hash-only exposure has a second benefit: the commitment reveals no public key, so it does not help an attacker against the next keys.

## Specification

Terms MUST, SHOULD and MAY follow RFC 2119.

### Records

All records are ENSIP-5 text records on the name's resolver.

| Key | Meaning | Format | Allowed values |
|---|---|---|---|
| `pq.alg` | Algorithm list in use | Algorithm ids joined by `+`, in ascending bytewise order of the ids | Ids from the table below. At least one. Two or more families are RECOMMENDED |
| `pq.key` | Hash of the current public key set | `sha256:<64 lowercase hex>` optionally followed by `;url=<https URL>` | The URL points to a JSON file with the public keys. Verifiers MUST NOT trust the URL's content without the hash check |
| `pq.next` | Commitment to the next public key set | `sha256:<64 lowercase hex>` | An empty string means no commitment |
| `pq.status` | Operator state | one of `ok`, `rotating`, `evacuating`, `succeeded`, `compromised` | Any other value MUST be treated as unknown |

Initial algorithm ids (lowercase, from the NIST names):

| Id | Standard |
|---|---|
| `ml-dsa-44`, `ml-dsa-65`, `ml-dsa-87` | FIPS 204 |
| `slh-dsa-sha2-128s`, `slh-dsa-sha2-128f`, `slh-dsa-sha2-192s`, `slh-dsa-sha2-192f`, `slh-dsa-sha2-256s`, `slh-dsa-sha2-256f` | FIPS 205 |

`[OPEN]` Whether to list FN-DSA (Falcon) and SHAKE variants, and where the id registry lives.

Example (Bunker): `pq.alg = ml-dsa-65+slh-dsa-sha2-128s`.

Status meanings:

| Value | Meaning |
|---|---|
| `ok` | Normal. No rotation in progress |
| `rotating` | Operator is moving to the committed key set |
| `evacuating` | Operator is moving funds or authority to pre-committed destinations because a break is likely or seen |
| `succeeded` | A rotation finished. `pq.key` equals the previously committed set |
| `compromised` | The operator reports the current keys are lost or broken. Verifiers MUST NOT accept new signatures from the current set |

### Canonical encoding of a key set

A key set is a list of pairs (algorithm id, public key bytes), one pair per id in `pq.alg`.

```
keyset_preimage(node, set) =
    ASCII("ENSIP-PQ-KEYSET-v1") || 0x00 || node || entries(set)

node       = the 32-byte namehash of the name
entries    = concatenation, for each pair sorted by ascending bytewise
             order of the ASCII algorithm id, of:
               u8(len(id)) || id || u32_be(len(pk)) || pk
id         = lowercase ASCII, no terminator, 1 to 255 bytes
pk         = the raw public key bytes as defined by the algorithm's standard
commitment = sha256(keyset_preimage(node, set))
```

Rules:
1. No two pairs may share an id.
2. `pq.alg` MUST list the same ids in the same order as `entries`.
3. `commitment` is written as `sha256:` followed by 64 lowercase hex characters.
4. `pq.key` and `pq.next` use the same function. So a set that was committed in `pq.next` has the same hash as that set shown later in `pq.key`.
5. The `node` input binds the commitment to one name. A commitment made for one name cannot be replayed on another.

### Verification algorithm

Input: a name and a block `B` (a finalized block).

1. Compute `node = namehash(name)`. Find the resolver at `B`. If none, fail.
2. At `B`, read `pq.alg`, `pq.key`, `pq.next`, `pq.status`. If `pq.key` is empty, return "no PQ record".
3. Parse each value with the formats above. On any malformed value, fail.
4. If `pq.status` is `compromised`, return "operator reports compromise" and stop.
5. Get the public key set: from the URL in `pq.key`, or out of band. Compute `commitment` with the canonical encoding. It MUST equal the hash in `pq.key`. If not, fail.
6. Let `E` be the ordered change events for `pq.key` and `pq.next` on that name's resolver up to `B` (resolver text-change logs, ordered by block, then transaction, then log index). Find the latest event that set `pq.key` to its current value. Call its position `p`.
7. Let `N` be the value of `pq.next` in effect immediately before position `p`, including changes that happen earlier in the same transaction but not later events in it. Two writes in one multicall are ordered by log index.
8. If there is no `N` (no earlier non-empty `pq.next`), the key set is the genesis set. Return "genesis, unanchored": trust on first use. Verifiers MAY require another anchor.
9. If `N` exists, then `pq.key`'s hash MUST equal `N`. If not, fail with "succession broken".
10. Repeat steps 6 to 9 for earlier `pq.key` values, up to a depth the verifier chooses, to check the chain. Each `pq.key` hash must equal the `pq.next` in effect before it.
11. To check a signature by the operator, verify with every algorithm in `pq.alg`. All MUST verify. (This is the "two families" rule.)
12. Return the result with `B`, the matching `N`, and the status.

A verifier MUST use a block with finality. A verifier SHOULD report which block it used.

### Access control recommendations

On resolvers that support per-key write rights (the ENSv2 PermissionedResolver):

| Key | Who may write |
|---|---|
| `pq.next` | owner only |
| `pq.alg` | owner only |
| `pq.key` | the owner, and optionally one operating agent |
| `pq.status` | the owner, and optionally one operating agent |

- The operating agent MAY write only `pq.status` and `pq.key`.
- The agent MUST NOT be able to write `pq.next`. If it could, a stolen agent key could commit an attacker's keys.
- Step 9 of the algorithm is what stops an agent from writing a wrong `pq.key`: a value that does not hash to the earlier `pq.next` fails verification. EAC cannot check this on chain.
- Use one resolver instance per agent, because ENSv2 resolver roles apply to every name on the same resolver instance.

## Rationale

| Choice | Why |
|---|---|
| Text records, not data records | Readable by every ENS client today. No new interface. Data records (ENSIP-24) are not yet in most libraries |
| Hash, not public keys | ML-DSA-65 public keys are 1,952 bytes. Putting them on chain is costly. A hash is short and hides the next keys until needed |
| `node` in the preimage | Stops replay of a commitment across names |
| Sorted ids | One canonical order, so two implementations give the same hash |
| Same function for `pq.key` and `pq.next` | A reveal is a plain hash equality check |
| Multiple algorithms | If one family is doubted, the other still holds. Verification needs all to pass |
| `pq.status` is advisory | Status is cheap and fast; the hash chain is the proof |
| Agent may write `pq.key` | An agent can finish a rotation without the owner online, but only to a set the owner already committed |

`[OPEN]` Whether the verification log source should be the resolver's text-change event or an indexer. Resolver logs are neutral but need `getLogs`.
`[OPEN]` Whether a signed message from the old key set over the new commitment should be required in addition (stronger against a compromised owner key, but unusable after a break).

## Backwards compatibility

- No change to ENS contracts or ENSIP-5. Names without these keys are unaffected.
- Clients that do not know the keys ignore them.
- Names on ENSv1 public resolvers can use the records, but cannot restrict who writes which key. Only the owner-only recommendation applies.
- The prefix `pq.` is used here as a plain key namespace. `[OPEN]` ENS may prefer a bracket form such as `pq[alg]`, in line with ENSIP-25 and ENSIP-26 key shapes.

## Security considerations

| Topic | Notes |
|---|---|
| Hash-only exposure | Only hashes are public before a rotation. Public keys appear only at reveal. After reveal, those keys are exposed like any public key; use each key set once |
| Weak pre-image | The commitment preimage contains the full public keys, which have high entropy. No salt is needed for keys of this size. A set built from low-entropy keys would be guessable |
| Reorgs | A verifier reading at head can see a write that is later removed. Use a finalized block. Report the block |
| Compromised owner | The owner can write anything. This draft does not defend against a stolen owner key. Mitigations: hold the owner key offline, anchor commitments elsewhere (Bunker also anchors on HCS), or add the signed-by-old-keys rule from the `[OPEN]` above |
| Compromised agent | An agent with `pq.key` and `pq.status` rights can write a wrong key or a false status. Wrong key: fails step 9. False `compromised` or `ok`: a liveness or false-alarm problem, not a takeover. Verifiers SHOULD cross-check status with other evidence |
| Replay | The `node` binding stops cross-name replay. Replay of an old key set on the same name fails because `pq.next` has moved on |
| Rolling back `pq.next` | An owner who overwrites `pq.next` loses the old commitment. Verifiers using step 7 use the value in effect at the time, so a later overwrite does not change history, but the overwrite itself is visible in the logs |
| Name transfer or expiry | A new owner can write new records. Verifiers SHOULD treat a name transfer as a reset to "genesis, unanchored" `[OPEN]` |
| Data availability | If the URL in `pq.key` is down, verification needs the key set out of band |
| Drills | Operators SHOULD mark drills elsewhere (for example in signed messages), not by spoofing `pq.status` on a production name `[OPEN]` |

## Reference implementation

Repository: the Bunker repo (ETHGlobal Agentic Markets), path from the design kernel:

| Part | Path |
|---|---|
| Records, canonical encoding, commitment, verifier | `packages/ens/src/pq.ts` |
| Algorithm envelopes (sign and verify) | `packages/core` |
| Independent verifier (Rust CLI) | `crates/pqverify` |
| Record writes (guard may write `pq.status` and `pq.key`; owner writes `pq.next`) | `packages/ens/src/records.ts`, `packages/ens/src/eac.ts` |
| Cold-agent demo | `scripts/demo/cold-agent.ts` |

Status: ⏳ not yet built or proven. Link to proof: ⏳ PROOF:ENS-H1.

## Test vectors

Placeholders. The build fills them from the reference implementation, then `crates/pqverify` reproduces them independently.

| # | Case | node | Algorithms | Public keys | Expected `sha256:` value | Status |
|---|---|---|---|---|---|---|
| 1 | Single algorithm, small fixed key | `<namehash>` | `ml-dsa-65` | `<fixed bytes>` | `<to fill>` | ⏳ |
| 2 | Two algorithms, listed out of order in input | `<namehash>` | `ml-dsa-65`, `slh-dsa-sha2-128s` | `<fixed bytes>` | `<to fill>` | ⏳ |
| 3 | Same keys, different name | `<namehash 2>` | as case 2 | as case 2 | differs from case 2 | ⏳ |
| 4 | Valid succession: `pq.next` = hash of set B, then `pq.key` = B | `<namehash>` | as case 2 | A then B | accept | ⏳ |
| 5 | Broken succession: `pq.key` set to C, not committed | `<namehash>` | as case 2 | A then C | reject, "succession broken" | ⏳ |
| 6 | Genesis set, no earlier `pq.next` | `<namehash>` | as case 2 | A | "genesis, unanchored" | ⏳ |
| 7 | `pq.status = compromised` | `<namehash>` | as case 2 | A | stop at step 4 | ⏳ |
| 8 | `pq.key` and `pq.next` written in one multicall | `<namehash>` | as case 2 | A, B | order by log index | ⏳ |
| 9 | Malformed `pq.key` (uppercase hex) | `<namehash>` | as case 2 | n/a | reject at step 3 | ⏳ |
