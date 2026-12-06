# apps/web

Next.js 16 (App Router, `cacheComponents`), Tailwind v4. One light theme everywhere.

## Where things are

| Path | What is inside |
|---|---|
| `app/(site)/` | Every page that has the shared header and footer: `/`, `/check`, `/threat`, `/books`, `/decisions`, `/fleet`, `/agents`, `/status`, `/drill`, `/ceremony`, `/proofs`, `/how`, `/docs` |
| `app/key/` | The offline Bunker Key. No shell, no links, strict CSP (set in `next.config.ts`) |
| `app/api/` | Routes: `x402/` (paid), `free/`, `data/` (live read API), `r/` (report and key verification), `mcp/`, `ceremony/`, `drill/`, `alert/` |
| `app/llms.txt`, `app/llms-full.txt`, `app/openapi.json`, `app/.well-known/` | Discovery for agents |
| `app/docs-md/` | Serves each doc as plain markdown (`/docs/<slug>.md` is rewritten here) |
| `components/ui/` | Primitives (Base UI, Magic UI patterns) |
| `components/kit/` | Bunker's own parts: `Panel`, `Stat`, `ProofChip`, `DataTag`, `CodeBlock`, `Tabs`, `PageHeader` |
| `components/landing/` | The landing and its animated scenes |
| `components/{site,check,threat,books,fleet,decisions,drill,status,docs,proofs,how}/` | One folder per page area |
| `content/docs/` | The docs, as plain markdown. This is the source for `/docs` and for the agent copies |
| `content/proofs.json` | Copy of `docs/06-proofs/proofs.json`. Refresh with `node content/sync-proofs.mjs` |
| `content/how.ts` | Copy and proof links for `/how/{hedera,ens,bloxchain}` |
| `lib/ui/` | Client helpers: `useLive` (polling, keeps the last good value), formatters, threat levels |
| `lib/docs/` | Server helpers for the docs: index, headings, search index |
| `lib/server/`, `lib/ceremony/`, `lib/ur/` | Server-only helpers for the API and the ceremony |

## Rules

- Light theme only. Tokens are in `app/globals.css`. Blue is the brand; hairlines, not shadows.
- Every number on screen comes from a live route or is labelled. A failed fetch shows the last good value as stale, never zero.
- No `export const runtime`. Server code that reads the request starts with `await connection()`.

## Commands

```bash
pnpm --filter @bunker/web dev        # dev server
pnpm --filter @bunker/web build      # production build
pnpm --filter @bunker/web typecheck  # types
```
