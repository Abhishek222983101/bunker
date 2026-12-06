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

## UI-A credits (landing rebuild, 6 Dec)

- 21st.dev fetches: 0. `21st-pool search` failed on every query (CLI error "chunk argument must be of type string"), so nothing was fetched; no retrieval budget spent.
- Halftone footer: `components/site/HalftoneWordmark.tsx` is the 21st.dev "Halftone Wordmark Footer" as already adapted in the sibling NiryatIQ build (copied, wordmark "bunker", blue palette, 4 link columns). Licence: not shown by the CLI, check the source page before publishing.
- `components/ui/DotGrid.tsx`, `components/ui/CornerFrame.tsx`: ours. Pattern after the dotted example panels of tradeonmeridian.xyz. API: `<CornerFrame label? tone? dots? className>` and `<DotGrid className size fade/>`.
- `components/landing/{StoryPanel,Sponsors,JudgePath,Terminal,Reveal}.tsx`: ours (CSS and `useState` only, no new packages). Terminal and flow-card layouts follow the Meridian reference structure.

UI-C credits: 0 21st.dev fetches. Local `components/ceremony/Frame.tsx` (CornerPanel, QrGlyph) mirrors lane A's CornerFrame style.

## UI-B (nav, tour, guides, /live, sponsor pages), 6 Dec 2026

Files: `components/site/{SiteHeader,headerNav}`, `components/guide/{TourBar,PageGuide,tour}`, `content/guides.ts`, `components/live/*`, `components/sponsors/*`, `app/(site)/{live,hedera,ens,bloxchain}`, `app/(site)/how/[sponsor]` (redirect only), `next.config.ts` (`redirects()` only). Screens: `docs/screens/p9b/`.

### Judge tour contract
- Start: `/live?tour=1` (header button). State is `localStorage["bunker.tour"]="1"`; `?tour=0` or Exit clears it. `TourBar` is mounted once in `app/(site)/layout.tsx`.
- Order (`components/guide/tour.ts`): /live, /hedera, /check, /threat, /decisions, /ceremony, /drill, /proofs, then "Done. See ENS and Bloxchain". One sentence per stop is in `TOUR[].look`.
- **Step-done event:** when a page's key action finishes (a free check returns, a decision is opened, a ceremony request is signed, a drill step completes), call `window.dispatchEvent(new CustomEvent("bunker:step-done"))`. The bar pulses the "Next" button until the route changes. Constant: `STEP_DONE` in `components/guide/tour.ts`. Under reduced motion the pulse is an outline.
- While the tour is on, `<html data-tour>` is set; use `[html[data-tour]_&]:` in Tailwind to lift floating elements above the bar (the guide pill does).

### Page guide contract
- `PageGuide` is a floating "How this page works" pill (bottom-left) in the site layout, keyed by pathname (the shared `PageHeader` in `components/kit` was not edited). Copy for every page is in `content/guides.ts` (`GUIDES["/path"]`: title, proves, steps[click, see], criteria, proofs). A new route needs a new entry; unknown sub-paths fall back to their first segment.

### /live
`components/live/economy.ts` maps `/api/data/books` lines to events (revenue in, inference/data out, swaps, vault, internal; network fees skipped, shown via a toggle). `EconomyMap` projects nodes with a simple perspective (far = higher, smaller), draws dashed flow edges only where a real payment exists, and animates coins with glow trails from the last 40 events, then new ones as the 10 s poll finds them; idle coins are labelled replays. Reduced motion: no coins, node pulses only. Known accounts: koyuri's auditor 0.0.11708160, AlienX 0.0.11644776, Rhizo 0.0.11716689, Scoutbook feed 0.0.11747187, WHBAR 0.0.15057, vault 0.0.11758134.

### UI-B credits
| Piece | Source |
|---|---|
| Economy map, flow diagram, tour bar, guide sheet | own code (SVG, SMIL `animateMotion`, CSS dashes); sheet is the repo's `components/ui/sheet` (Base UI) |
| `CornerFrame`, `DotGrid` | lane A (`components/ui`) |
| 21st.dev fetches | 0 used this lane (the animated-beam idea is done with SVG dashes and `animateMotion`) |

## UI lane D (p9b): product page visual layer, 6 Dec

- New shared visuals in `components/check/vis.tsx` (local copy of dotted frame with corner brackets and `[ label ]`, dashed-arrow `Flow`, `Chip` (large proof chip), `Card`, `Head`, `Big`). Lane A's `components/ui/CornerFrame` has a different API (label top-right, no right slot), so the local frame was kept for consistency across these pages.
- /check: big input, SVG grade ring, finding icons, anatomy flow (envelope, ML-DSA-65 + SLH-DSA size bars, HCS anchor), dark animated 402 / pay / 200 terminal with copy, real sample report. Fires `bunker:step-done` after a free check.
- /threat: animated SVG gauge, proof chips right under it, horizontal level ladder, compact evidence list with source badges and severity dots, two statements, history, x402 box.
- /decisions: left-to-right decision card (inputs, options with EV bars, rejected, choice, guardrails, proof chips). /books: P&L visuals, shows Operating P&L next to the total when the API returns `operating`; counterparties with funding-trail tooltip.
- /proofs: driven by `content/proofs.json` plus `content/proof-display.ts` (bonus rows MPA-X1 and ENS-X1 excluded from counts and in a collapsed footnote; G1-G9, MPA-Q5, SDA-Q3, BLX-Q3b shown as "in the demo video / at submission"). Planned rows are never shown as proven.
- /agents (graph per agent, current node pulses), /fleet, /status: cards, 15-16 px minimum, status dots. /docs: 17 px body, centred diagrams.
- 21st.dev fetches: 0 (gauge, bars and terminal are hand-built SVG/CSS).
- Screenshots: `docs/screens/p9b/` (1440 and 390). No horizontal overflow on any page at 390.
