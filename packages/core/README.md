# @bunker/core

Pure logic. No network, no keys, fully unit-testable.

- `pq/`: envelope format, canonical JSON (RFC 8785), SHA-384 payload hash, ML-DSA-65 and SLH-DSA-128s sign and verify, key derivation.
- `grade/`: the quantum-exposure grade A to F.
- `threat/`: score, level, hysteresis.
- `policy/`: caps, slippage, allow-list, health factor, the exit rule.

Entry point: `src/index.ts`. Tests: `pnpm --filter @bunker/core test`.
