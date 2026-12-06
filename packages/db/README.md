# @bunker/db

Drizzle ORM over Neon Postgres.

- `src/schema.ts`: tables (encrypted agent keys, runs, books, reports, key-value state, heartbeats).
- `src/client.ts`: `db()`.
- `migrations/`: generated SQL. Run with `pnpm db:migrate`.
