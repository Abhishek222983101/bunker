# Lane D: control room UI, proofs, docs (P9.1 - P9.8)

Status (6 Dec 2026): every page below is built, in one theme, and reads live data. Screenshots at 390 and 1440 are in `docs/screens/p9/`.

## Pages

| Route | State | Data |
|---|---|---|
| `/` | live | `/api/data/{threat,books,fleet,agents/leaderboard}`; the hero, how-it-works scenes and KPIs are live; proof count from `content/proofs.json` |
| `/check` | live | `/api/free/check` (free grade), `/api/r/reports/<id>` (a real signed report). The paid route is a curl block (an agent pays; no wallet in the browser) |
| `/threat` | live | `/api/data/threat`: gauge, history (drill series separate), evidence by source, odds, the two current statements quoted exactly |
| `/books` | live | `/api/data/books` (outside vs ours, costs, balances, ledger with filters and paging) |
| `/decisions` | live | `/api/data/decisions` and `/api/data/cfo` (master-detail, five stamped rows). Waiting state if the routes do not answer |
| `/fleet` | live | `/api/data/{ens,blox,fleet}`: names, records, EAC matrix with the revert proofs, vaults, roles, topics |
| `/agents` | live | `/api/data/agents`: graphs, refusals by the policy gate, purchases, scores, adaptive pricing |
| `/status` | live | `/api/data/status`, `/api/data/agents`, `/api/status/probe` (server-side probes: worker, mirror node, facilitator) |
| `/drill` | live | `/api/data/drill` polled every 3 s; operator buttons call `/api/drill/[step]` with a bearer token typed into the page (kept in `sessionStorage`) |
| `/ceremony` | restyled | Logic untouched. Header and shell are new |
| `/key` | untouched | Strict CSP kept; no shell |
| `/proofs` | live | `content/proofs.json` (copy of `docs/06-proofs/proofs.json`) |
| `/how`, `/how/{hedera,ens,bloxchain}` | live | scroll story with live scenes; proof chips from `content/how.ts` |
| `/docs/**` | live | 14 docs in `content/docs/*.md`, sidebar, search, TOC, copy, prev/next; each doc also at `/docs/<slug>.md`; all docs at `/llms-full.txt`; `/llms.txt` lists them |

## What still waits on other lanes

- Nothing blocks a page. `/decisions` and `/drill` show a labelled waiting or idle state until their routes carry data; both routes answered during the build.
- `content/proofs.json` is a copy. Run `node apps/web/content/sync-proofs.mjs` before deploying so the proof wall and the landing count match `docs/06-proofs/proofs.json`.

## Credits (components and sources)

| Piece | Source | Licence note |
|---|---|---|
| Landing hero (`components/landing/pipeline-hero.tsx`) | 21st.dev "RevOps Pipeline Hero" by wrapcoders, as adapted for NiryatIQ; config, copy, icons and data rewritten for Bunker | check the 21st source page before redistribution |
| `components/ui/{marquee,border-beam,grid-pattern,animated-grid-pattern,accordion,sheet,tooltip,button,badge}` | Magic UI / shadcn patterns (MIT), via NiryatIQ | MIT |
| Base UI primitives | `@base-ui/react` | MIT |
| Fonts | Allo (SIL OFL 1.1, `app/fonts/Allo-OFL.txt`), Instrument Serif (OFL), IBM Plex Mono (OFL) | OFL |
| Icons | lucide-react | ISC |
| Toasts | sonner | MIT |
| Diagrams in `public/diagrams/` | Bunker's own SVGs from `docs/02-architecture/visuals/` and `docs/assets/` | ours |
| 21st library fetches | 0 new fetches this lane. The earlier five (21515, 25163, 23604, 35184, 769) were not used verbatim; the `/decisions` row layout and the ledger follow their structure only |

## New vs reused (NiryatIQ, decision D26)

Reused from `~/logithon-2026` (structure, shell and motion): the site shell pattern (sticky header with sheet menu, hairline-railed `Frame` sections, corner ticks), the pipeline hero component, the scroll-driven "How it works" mechanic (sticky panel with a filling rail), `Marquee`, `AnimatedGridPattern`, `GridPattern`, `Accordion`, `Sheet`, the `Eyebrow`/`PageHero` pattern, and the token approach in `globals.css`.

New in this lane: all copy, the Bunker mark, the scene panels, the phone layout of How it works (stacked cards with the example under each step), every product page and its data wiring, the docs portal (markdown renderer, search, TOC, agent copies), the `kit` components, the status probe route and the proof wall.

Not copied from NiryatIQ: `(app)`, `api`, `components/{app,ask,docs,pack,start}`, `data/`, domain `lib/`.

Leftover check: `rg -i "niryatiq|shipment|export|hs code|customs|logithon" apps/web --glob '!node_modules' --glob '!.next' --glob '!content/docs/changelog.md'` prints only the credits comments and the changelog line that discloses the reuse.

## Notes for the main session

- `next.config.ts` gained one `rewrites()` entry: `/docs/:path*.md` to `/docs-md/:path*`.
- Dependencies added to `apps/web`: `@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`, `sonner`, `tw-animate-css`. Fumadocs was not used (own markdown renderer inside our shell, so it matches the theme and the agent copies are the same files).
- `app/favicon.ico` was replaced by `app/icon.svg`.
