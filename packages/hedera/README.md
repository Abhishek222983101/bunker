# @bunker/hedera

Everything Hedera (`@hiero-ledger/sdk` 2.90.1, pinned because `@x402/hedera` pins it).

- `mirror/`: typed mirror-node client.
- `keys/`: encrypted key storage and in-place rotation.
- `hcs/`: topics and envelope anchors.
- `schedule/`, `vault/`: the 2-of-2 vault, sealed accounts, exit schedules.
- `x402/`: seller (`paidRoute`) and buyer (spend policy before signing).
- `books/`, `defi/`, `identity/`: ledger, SaucerSwap and Bonzo, ERC-8004 and HCS-11.

Entry point: `src/index.ts`. Scripts: `scripts/hedera/`, `scripts/setup/hedera-*.ts`.
