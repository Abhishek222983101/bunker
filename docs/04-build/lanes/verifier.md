# Lane: Rust verifier (P11.1 - P11.4)

Status: **done 6 Dec 2026** (CLI, vectors, CI, WASM, /verify page).

| Piece | Where | Result |
|---|---|---|
| Crate | `crates/pqverify` (`fips204` 0.5.0 ML-DSA-65, `fips205` 0.5.0 SLH-DSA-SHA2-128s, `sha2`, `serde_json`, `base64`, `hex`; default features off, no `clap`/`ureq`) | JCS in `src/jcs.rs` is general RFC 8785 (UTF-16 key order, ES number format), not just flat ASCII |
| CLI | `pqverify <file.json \| URL \| -> [--keys <file\|URL>]`. For a URL, keys come from the same origin's `/api/r/keys/<signer>` (never from the record). URL fetch shells out to `curl`, so there is no TLS stack in the binary. Exit code 0 = PASS, 1 = FAIL, 2 = usage/IO error | live report `01M94XY9TR5AK7R45051D61J0T` (signer desk): payload, key_id, ML-DSA-65, SLH-DSA-128s all PASS |
| Vectors | `pnpm tsx scripts/ops/export-vectors.ts` writes `fixtures/vectors/*.json` from `packages/core` (public test seed 1..32): valid, SLH pending, tampered payload (expect FAIL), tampered SLH signature (expect FAIL), plus a `jcs.json` byte-for-byte canonical string | `cargo test --release` passes (TS signs, Rust verifies, both directions of the JCS string agree) |
| CI | job `pqverify` in `.github/workflows/ci.yml`: `cargo test --release --manifest-path crates/pqverify/Cargo.toml` | not run on GitHub yet |
| WASM | `cd crates/pqverify && wasm-pack build --target web --release --out-dir pkg -- --features wasm`, copy `pqverify.js`, `pqverify_bg.wasm`, `pqverify.d.ts` to `apps/web/public/wasm/pqverify/`. Export: `verify_envelope(record_json, keys_json) -> JSON string` (never throws) | 233 KB wasm; verify of the valid vector 11 ms in Node, 18 ms for the live report in Chrome |
| Page | `/verify` (`apps/web/app/(site)/verify`, `components/verify/VerifyClient.tsx`): paste id or JSON, keys fetched from `/api/r/keys/<signer>`, WASM verifies, three ticks | checked on :3101 with the sample report: verified |

## Decisions and honest limits
- **fips204/fips205 over RustCrypto `ml-dsa`/`slh-dsa`:** fewer dependencies and `no_std`-friendly; both implement the pure (empty context) FIPS 204/205 signing that `@noble/post-quantum` uses, confirmed by the cross-implementation vectors [OBSERVED]. Constant-time and audit status of both crates is [VERIFY]; this crate only verifies, so no secret is handled.
- **WASM signing was NOT built or benchmarked.** P11.4's SLH-DSA sign export and the 2.5x gate were not run; signing stays on noble. Only the verify export exists.
- Disk: `crates/pqverify/target` and `pkg` are build output (git-ignored); `cargo clean` at the end of the lane.
