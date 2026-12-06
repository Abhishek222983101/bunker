# @bunker/ens

Everything ENS, on Sepolia ENSv2 (viem).

- `resolve/`: reads through the Universal Resolver. The name is the only input.
- `records/`: ENSIP-25, 26, 28 and 31, address records and the `pq.*` records.
- `eac/`: role grants per text key, and the forbidden-edit proof.
- `registry/`: spawn, prune and regrow subnames.
- `erc8004/`, `consent/`: the registry link and the signed consents.

Entry point: `src/index.ts`. Scripts that use it: `scripts/ens/`, `scripts/setup/ens-*.ts`, `scripts/demo/cold-agent.ts`.
