---
doc: design-system
status: plan of record for the UI build (starts ~13:00 IST, 6 Dec 2026)
canon: docs/02-architecture/DESIGN-KERNEL.md wins on names, IDs and threat levels
---

# Bunker design system

Read §0 and §1 before touching any UI. Component sources and attribution: `COMPONENTS.md`. README art: `README-VISUALS.md`.
Language reused from a prior project (tokens and anti-slop rules only; no code copied). Theme resolved for Bunker: neutral base, **blue is the brand**.

## 0. Direction

- **Subject:** a post-quantum readiness desk run by agents: it watches Q-Day evidence, sells exposure Checks, and moves its own money before a break.
- **Audience:** a judge scrolling async with no one to ask; an agent developer who wants one curl; the owner on a phone at arm's length.
- **Character:** a calm control room. White and blue, hairlines not shadows, one live number always visible (the threat level). Exact, never dramatic, except at L3.
- **Signature moments (only two rich ones):** (1) the **threat gauge + economy map** in the hero; (2) the **animated QR handshake** on `/ceremony` and `/key`. Everything else is quiet.
- **Concept line:** "Agents can pull the alarm. They can never pick the exit." Every claim has a proof link beside it.

## 1. Hard rules

Breaking one needs an entry in `docs/04-build/DECISIONS.md`.

### 1.1 Anti-slop

1. No purple, no gradients (backgrounds or text), no glows, no coloured shadows, no blurred orbs, no sci-fi HUD styling.
2. Neutral base `#fafafa` / `#fff`. Blue is the brand, but it still covers under ~15% of any screen: live indicators, links, primary button, chart strokes, the hero accent, the `--brand-tint` highlight panel.
3. Depth is a 1px hairline plus one surface step. No drop shadows. Only popovers and toasts get one soft shadow (`0 8px 24px rgb(9 9 11 / .08)`).
4. No emoji in UI. Icons: lucide, 18px, stroke 1.5, only where the icon explains something. No icon tile on every card.
5. No pill badge above the headline, no stat banner of vanity numbers ("10x, 99.9%"), no fake testimonials, no user counts.
6. Copy says what it does in plain words. Banned: seamless, unlock, supercharge, revolutionize, all-in-one, AI-powered, "!", "next-gen", "quantum-proof" (we say "post-quantum signed" and state the limits).
7. Left-aligned text. Centre only the QR and the Bunker Key screen.
8. One filled primary button per screen, at most one quiet secondary. Primary height 44px (48px on `/key`: see §9).
9. Sentence case. No tiny ALL-CAPS labels. Exception: the threat codes `L0`-`L3` and the stamp word `DRILL`.
10. Headings weight 500, hierarchy from size. Do not accent one word in a headline. The display serif is for H1 and section titles only.
11. Numbered markers only for real sequences (the 4 steps; the ceremony steps).
12. Every number sits next to what it measures, its source, and a link. Hero numbers get a "live / drill / demo" tag.
13. Nothing moves on its own except live data (see §5). One easing curve. Reduced motion is honoured everywhere.
14. Cards say something specific ("Vault withdrawal over $50 needs the phone"), never "Smart security".
15. No fake dashboards in the hero: the hero shows the real threat level and the real map or an honest empty state.

### 1.2 No fake data

Every number on screen is one of three kinds, always labelled with a `DataTag`:

| Tag | Meaning | Style |
|---|---|---|
| `live` | Read from the mirror node, HCS, ENS or the DB in the last 60 s | blue dot, mono "live", with age ("12 s ago") |
| `drill` | Produced by a labelled Q-Day drill; carries `drill: true` | amber outline, text "drill" |
| `demo` | Seeded or illustrative; never counted in "outside revenue" | grey outline, text "demo" |

Rules: no number without a tag unless it is a constant (e.g. "3,309 B"); a failed fetch shows the last good value with "stale 4 min" in amber, never zero; "outside revenue" counts only payers that are not one of our own accounts (the books page shows the filter). Empty states say what is missing and how to produce it ("No outside buyer yet. Call the x402 route below").

### 1.3 Accessibility

- WCAG AA on every text/background pair, checked with `21st-pool contrast <fg> <bg>`. Results for the token set (measured 6 Dec):

| Pair | Ratio | Verdict |
|---|---|---|
| ink `#09090b` on white | 19.90 | AAA |
| ink-muted `#5f6068` on `#fafafa` / `#f4f4f5` | 5.99 / 5.69 | AA |
| signal `#1d3cff` on white / `#fafafa` | 6.68 / 6.40 | AA |
| signal on brand-tint (`#eef0ff` composited) | 5.90 | AA |
| white on signal (primary button) | 6.68 | AA |
| stamp `#1f47b8` on white | 7.92 | AAA |
| good `#0f7b4b` on white / on good-soft | 5.31 / 4.71 | AA |
| warn `#92560a` on white / on warn-soft | 5.90 / 5.17 | AA |
| risk `#c2261b` on white / on risk-soft | 5.85 / 5.09 | AA |

- Status never relies on colour alone: every level and verdict has a word and a glyph (`L2 high`, a shape per level, "rejected" with an x).
- Focus ring: 2px `--signal`, 2px offset, on every interactive element; never removed.
- Targets at least 44x44 px (Fitts); on `/key` at least 72px (§9).
- Real HTML: tables are `<table>`, tabs are `role=tablist`, accordions use `<details>`-grade keyboard behaviour, the map has a text equivalent (§8).
- Every animated QR, map and chart has a pause control and a static text alternative.
- Live regions: the threat level is `role="status" aria-live="polite"`; L3 is `role="alert"`.
- `prefers-reduced-motion`: see §5. `prefers-contrast: more` raises hairlines to `--hairline-strong` and drops tints.

### 1.4 UX laws applied (checklist for review)

Hick: one purpose per screen, one primary action. Fitts: submit button sits under the last input; big targets. Doherty: feedback under 400 ms (skeleton or optimistic state, then data). Von Restorff: one filled blue button. Serial position: threat level first, proof links last in each section. Peak-end: the ceremony ends on a clear "Signed, 3 families verified" screen. Zeigarnik: progress on every multi-step flow. Postel: the `/check` field accepts messy input (`0.0.123`, `0x...`, `name.eth`, token IDs, whitespace) and tells you what it parsed. Recoverable errors: keep the input, plain message, retry. Tesler: details behind "Show raw" toggles.

## 2. Tokens (Tailwind v4)

One CSS file, `apps/web/src/app/globals.css`. Light only (judges, daylight, camera readability). No dark theme at launch.

```css
@import "tailwindcss";

:root {
  --bg: #fafafa;
  --surface: #ffffff;
  --surface-2: #f4f4f5;
  --ink: #09090b;
  --ink-muted: #5f6068;
  --hairline: rgb(9 9 11 / 0.07);
  --hairline-strong: rgb(9 9 11 / 0.13);

  /* blue is the brand */
  --signal: #1d3cff;          /* links, primary action, live dot, chart stroke */
  --signal-hover: #1630d6;
  --signal-ink: #ffffff;
  --stamp: #1f47b8;           /* proof/verified marks, document seals */
  --brand-tint: rgb(29 60 255 / 0.06);   /* highlight panels */
  --brand-tint-strong: rgb(29 60 255 / 0.12);

  /* status */
  --good: #0f7b4b;  --good-soft: rgb(15 123 75 / 0.09);
  --warn: #92560a;  --warn-soft: rgb(180 110 20 / 0.10);
  --risk: #c2261b;  --risk-soft: rgb(194 38 27 / 0.07);

  /* threat levels (kernel: L0 green, L1 blue, L2 amber, L3 red) */
  --lvl-0: var(--good);   --lvl-0-soft: var(--good-soft);
  --lvl-1: var(--signal); --lvl-1-soft: var(--brand-tint);
  --lvl-2: var(--warn);   --lvl-2-soft: var(--warn-soft);
  --lvl-3: var(--risk);   --lvl-3-soft: var(--risk-soft);

  --radius: 10px;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  color-scheme: light;
}

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-surface-2: var(--surface-2);
  --color-ink: var(--ink);
  --color-ink-muted: var(--ink-muted);
  --color-hairline: var(--hairline);
  --color-hairline-strong: var(--hairline-strong);
  --color-signal: var(--signal);
  --color-signal-hover: var(--signal-hover);
  --color-signal-ink: var(--signal-ink);
  --color-stamp: var(--stamp);
  --color-brand-tint: var(--brand-tint);
  --color-brand-tint-strong: var(--brand-tint-strong);
  --color-good: var(--good);   --color-good-soft: var(--good-soft);
  --color-warn: var(--warn);   --color-warn-soft: var(--warn-soft);
  --color-risk: var(--risk);   --color-risk-soft: var(--risk-soft);
  --color-lvl-0: var(--lvl-0); --color-lvl-1: var(--lvl-1);
  --color-lvl-2: var(--lvl-2); --color-lvl-3: var(--lvl-3);

  /* shadcn contract (so shadcn/21st parts inherit the look) */
  --color-background: var(--bg);
  --color-foreground: var(--ink);
  --color-card: var(--surface);
  --color-card-foreground: var(--ink);
  --color-popover: var(--surface);
  --color-popover-foreground: var(--ink);
  --color-primary: var(--signal);
  --color-primary-foreground: var(--signal-ink);
  --color-secondary: var(--surface-2);
  --color-secondary-foreground: var(--ink);
  --color-muted: var(--surface-2);
  --color-muted-foreground: var(--ink-muted);
  --color-accent: var(--brand-tint);
  --color-accent-foreground: var(--ink);
  --color-destructive: var(--risk);
  --color-border: var(--hairline-strong);
  --color-input: var(--hairline-strong);
  --color-ring: var(--signal);

  --font-sans: var(--font-allo), ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-instrument-serif), ui-serif, Georgia, serif;
  --font-mono: var(--font-plex-mono), ui-monospace, "SF Mono", monospace;

  --radius-sm: calc(var(--radius) * 0.6);   /* 6  chips, tags */
  --radius-md: var(--radius);               /* 10 buttons, inputs, cards */
  --radius-lg: calc(var(--radius) * 1.4);   /* 14 panels */
  --radius-xl: calc(var(--radius) * 1.8);   /* 18 the Key screen buttons */

  --ease-out-soft: var(--ease);

  --breakpoint-sm: 390px;   /* phone baseline: design here first */
  --breakpoint-md: 768px;
  --breakpoint-lg: 1100px;
  --breakpoint-xl: 1440px;

  --animate-pulse-dot: pulse-dot 2s var(--ease) infinite;
  @keyframes pulse-dot { 0%,100% { opacity: 1 } 50% { opacity: .35 } }
  --animate-fade-up: fade-up 350ms var(--ease) both;
  @keyframes fade-up { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
}

@layer base {
  html { background: var(--bg); scroll-behavior: smooth; }
  body { font-family: var(--font-sans); color: var(--ink); -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
  h1, h2, h3 { text-wrap: balance; font-weight: 500; }
  p, li, dd { text-wrap: pretty; }
  :focus-visible { outline: 2px solid var(--signal); outline-offset: 2px; border-radius: 6px; }
  .tabular { font-variant-numeric: tabular-nums; }
  .font-display { font-family: var(--font-display); font-weight: 400; letter-spacing: -0.012em; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
@media (prefers-contrast: more) {
  :root { --hairline: var(--hairline-strong); --brand-tint: transparent; }
}
```

Token use map:

| Need | Token |
|---|---|
| Page / card / inset | `bg` / `surface` / `surface-2` |
| Body / secondary text | `ink` / `ink-muted` |
| Link, primary button, live dot, chart strokes | `signal` |
| Highlight panel (hero status, key facts, the result card) | `brand-tint` + hairline |
| "Verified by us" marks, PQ signature panel header | `stamp` |
| Check grade A / B / C / D / F | good / good / warn / risk / risk (with the letter, always) |
| Rejected (attack failed) | `good` (the system worked); allowed-but-expected shows `ink-muted` |
| Allowed attack (drill showing a gap) | `risk` |

Fonts: Allo variable sans (SIL OFL, self-hosted via `next/font/local`), Instrument Serif (display, via `next/font/google`, one weight), IBM Plex Mono (data, hashes, sizes). Subset to Latin, `display: swap`, preload Allo and the mono 400 only.

## 3. Type scale

| Role | Font | Size / line (390 px) | Size / line (1440 px) | Weight |
|---|---|---|---|---|
| Display (H1 on `/` only) | Instrument Serif | 40 / 42 | 72 / 74 | 400 |
| H1 (other pages) | Instrument Serif | 32 / 36 | 48 / 52 | 400 |
| H2 section | Allo | 24 / 30 | 32 / 38 | 500 |
| H3 | Allo | 18 / 26 | 20 / 28 | 500 |
| Body | Allo | 16 / 24 | 16 / 26 | 400 |
| Small | Allo | 14 / 20 | 14 / 20 | 400 |
| Caption, table meta | Allo | 13 / 18 | 13 / 18 | 400 |
| Data, hashes, IDs, sizes | Plex Mono | 14 / 20 | 14 / 20 | 400-500 |
| Big number (live numbers) | Allo tabular | 40 / 44 | 56 / 60 | 500 |
| Key screen amount | Allo tabular | 56 / 60 | n/a (phone only) | 600 |

Max line length 68 characters for prose. Hashes truncate in the middle (`0x2D16...9e41`) with a copy button and full value in `title` and on focus. Numbers: `Intl.NumberFormat('en-US')`, sizes with a thin space ("3,309 B"), USD with two decimals unless sub-cent (then up to 6, as on x402 prices).

## 4. Spacing and layout

- Spacing steps only: 4, 8, 12, 16, 24, 32, 48, 64, 96 px. Tight inside a group, wide between groups.
- Container: `max-w-[1200px] mx-auto px-4 md:px-6`. Sections: `py-16 md:py-24`. App pages (not landing): `py-8 md:py-12` under a sticky page header.
- Grid: 4 columns at 390, 12 columns from `lg` (1100). Gutter 16 / 24.
- Radius: 6 chips and tags, 10 buttons, inputs, cards, 14 panels and the map frame, 18 Key buttons.
- Depth: `Frame` = surface + 1px `--hairline` border + radius 14. Optional hairline rails, corner ticks and a faint masked grid (`mask-image: radial-gradient(...)`, 4% ink) behind hero and result panels only.
- Shell: sticky top bar (logo, 5 primary links, threat chip, "Check a target" button). At 390 the nav collapses to a bottom sheet with the same links, the threat chip stays in the bar. Footer on every page, with links to proofs, llms.txt, repo.
- Nav (Hick: max 5 + overflow): Check, Threat, Books, Fleet, Proofs; "More" holds Decisions, Drill, Ceremony, How it works. `/key` has no shell.

## 5. Motion

One curve: `--ease` = `cubic-bezier(0.22, 1, 0.36, 1)`.

| What | Duration | Notes |
|---|---|---|
| Hover, press, focus | 150 ms | press scale .98 on buttons |
| Enter (card, row, section) | 350 ms | opacity + 8px translateY, once, stagger 60 ms, max 6 items |
| Drawer, sheet, popover | 260 ms | |
| Number change | 600 ms | NumberFlow digit roll; only on live values |
| Threat gauge level change | 600 ms | needle/segment slides; L3 adds one 1.2 s border flash, once |
| Live dot | 2 s loop | opacity only |
| Map settle | simulation 1.5 s to rest, then static | see §8 |
| Animated QR (the product) | 8 fps default, user speed 4-12 fps | not decoration: carries data |
| Step progress | linear fill over the step | used for ceremony and "how" |
| Wire dashes (diagrams) | 0.9 s linear loop | only while a flow is live on that page |

Animates: live data arriving, state transitions (threat level, grade reveal, rejected/allowed stamp), the QR stream, scan progress, the map settling. Rows of a decision stamp in one by one (350 ms each, 150 ms apart) once per visit.

Never animates: layout shifts, background, headlines, parallax, scroll-jacking, hover tilt, marquee on essential content, looping hero video, confetti, counters that count up from zero on load (numbers render at their real value; only changes roll), anything above 500 ms except the QR and the 1.5 s map settle.

Reduced motion: no enter animations, number changes swap instantly, map renders its settled layout directly (precomputed), animated QR becomes a manual frame stepper (prev / next / "play"), live dot is solid.

## 6. Components

Name, purpose, states (all states listed are required; "skeleton" = shape-matched grey block, no spinner over 400 ms). Sources are in `COMPONENTS.md`.

| Component | Purpose | States |
|---|---|---|
| `AppShell` / `TopBar` / `Footer` | Nav, threat chip, links to proofs and llms.txt | default; scrolled (hairline appears); mobile sheet open |
| `Frame` | Hairline panel with optional rails, ticks, masked grid | default; tinted (`brand-tint`); tone = good/warn/risk for result panels |
| `Button` | primary (signal fill) / secondary (hairline) / ghost / danger | default, hover, focus, pressed, loading (label stays, spinner replaces icon), disabled (never the only explanation: add helper text) |
| `ThreatChip` | Compact `L2 high` with level glyph, links to `/threat` | L0-L3; stale (amber suffix "stale"); loading skeleton; drill (adds `DRILL`) |
| `ThreatGauge` | Hero gauge: 4 segments, current lit, trend, last update, evidence count | L0-L3; changing (600 ms); loading; error (last value + stale); drill |
| `DataTag` | live / drill / demo label with age | live (fresh), live-stale, drill, demo |
| `Stat` | Big number, what it measures, source link, `DataTag` | loading; value; zero ("0, no outside buyer yet" with how-to); stale; error |
| `StatStrip` | 4 `Stat`s in a row (stacked 2x2 at 390): outside revenue, checks sold, decisions, proofs | as `Stat`; ticker pulse when a value changes |
| `TargetInput` | One field, parses Hedera account / token / EVM / ENS, shows parsed type chip | empty; typing (live parse); invalid (plain reason, keeps text); submitting |
| `GradeBadge` | Letter A-F with word and glyph | A-F; pending; failed |
| `ReportCard` | The `/check` report: grade, key table, exposure, actions, PQ panel, HCS link | free (grade only, locked sections blurred by a flat tint with the price) ; paying; paid; signing (ML-DSA done, SLH-DSA pending); error |
| `KeyTable` | Per-key rows: key type, algorithm, exposed public key yes/no, funds at risk | loading; rows; none found (explain "hollow account, public key never revealed"); long list collapses at 8 |
| `PQSignaturePanel` | Sizes bar chart (64 B vs 3,309 B vs 7,856 B), algorithm, verify button, HCS link | ML-DSA ready; SLH-DSA pending (progress, ~1.3 s measured); verified (stamp); verify failed |
| `SizeBars` | Proportional horizontal bars of signature sizes (log hint, labelled) | static; hover tooltip; reduced motion no grow |
| `PayCurl` | x402 curl block with copy and the 402 → paid sequence | default; copied (toast "Copied"); long line scrolls, never wraps |
| `Timeline` | Threat history and decisions list, newest first, with source chips | loading; items; empty; paused live feed |
| `EvidenceRow` | One evidence item: source, class, date, weight, link | default; classified-by-LLM (shows "classified via Rhizo, paid x402" with HashScan link); drill |
| `OddsSpark` | Polymarket odds sparkline (SVG, 30 d) with current %, link | loading; value; source down (stale) |
| `LedgerTable` | Books lines: time, kind, counterparty, amount, outside/ours chip, HashScan link | loading; rows; empty; filter active; paginated 25 |
| `RunwayMeter` | Days of runway = balance / avg daily cost, with the formula in a tooltip | value; "not enough data" |
| `DecisionCard` | One CFO decision: inputs → options → choice → guardrails → txs | collapsed (summary); expanded (5 stamped rows); drill; rejected-by-guardrail |
| `GuardrailChip` | A rule the decision passed or hit, with why | pass; hit; N/A |
| `EnsRecordTable` | Live ENS records per agent with the EAC role that may write each | loading; value; changed-just-now (blue flash 600 ms, once); resolver error |
| `RoleMatrix` | Who may edit which record, with the revert proof link | static; selected row |
| `VaultCard` | Bloxchain vault: address, roles, pending requests, last timelock state | idle; pending (count); locked down (L3); loading |
| `PendingRequest` | One request: PENDING / COMPLETED / CANCELLED with the tx link | the three states |
| `Stepper` | Ceremony and how-it-works steps with progress | upcoming; current (progress fill); done; failed (retry) |
| `QrShow` | Static QR for a request with caption (hash prefix) and fallback copy | default; expired (re-generate); large mode |
| `QrStream` | Animated QR player (bc-ur fragments) with fps control and frame counter | playing; paused; done (all frames shown 2 loops); reduced-motion manual |
| `ScanFrame` | Webcam preview with corner brackets and live progress ring (fragments received / needed) | permission prompt; scanning (progress); stalled 5 s (hint "move closer"); complete; denied (offer upload-image fallback) |
| `SigStatusList` | After a scan: ECDSA / ML-DSA-65 / SLH-DSA verified, each with size and time | pending; verified; mismatch (explicit, hard stop) |
| `ThreatDrillRow` | One attempt: chain, what the attacker tried, rejected/allowed, proof link | rejected; allowed (gap, risk tone); running; DRILL label always |
| `ProofLink` | `[REQ-ID]` chip + destination type (HashScan, Basescan, ENS app, repo) | default; broken (HEAD check failed, shown amber with "check") |
| `ProofWall` | Requirement ID → proof link table, grouped by sponsor | loading; rows; filter; unverified rows labelled |
| `EconomyMap` | Force graph, §8 | loading (static placeholder); live; paused; reduced-motion; fallback list (mobile) |
| `ExplainerDiagram` | SVG diagram with numbered hotspots and proof links, static plus optional flow | static; flow on (dashes); reduced |
| `Tabs` | Section switches (Hick: 2-4 tabs) | default; selected; keyboard |
| `Accordion` | FAQ | closed; open; keyboard |
| `Toast` | Short confirmations: copied, verified, payment sent | success; error; action |
| `EmptyState` | What is missing, why, how to produce it | per page, never a cartoon |
| `ErrorState` | Plain message, last good data, Retry | inline; page; offline |
| `Skeleton` | Shape-matched loading blocks | pulse only when motion allowed |
| `CodeBlock` | llms.txt, MCP config, curl | default; copied; scroll |
| `DrillBanner` | Persistent top strip while any drill is active | active; ending |

## 7. Page specs

Shared: each page opens with a one-line purpose under H1, the primary action visible without scrolling at 390, and a "Proof" row at the bottom (3 `ProofLink`s max, strongest first). All server data goes through one `/api/*` read route with `stale-while-revalidate`; pages render a skeleton under 100 ms and real data under 400 ms (Doherty). Live pages poll or subscribe (SSE) every 5-15 s and pause when the tab is hidden.

### `/` Landing

- **Purpose:** in 20 seconds: what Bunker is, that it is alive, and where to try it.
- **Primary action:** "Check a target" (goes to `/check` with the field focused). Secondary: "For agents" (anchor).
- **Layout 390:** one column. Order: H1 + one-line pitch → `ThreatGauge` (tinted Frame) → `TargetInput` inline with button → map teaser (static settled canvas, 280px high, "Open the live map" button) → how it works (4 steps, vertical) → `StatStrip` (2x2) → partner strip (static, 3 marks stacked in a row) → "For agents" (`CodeBlock` x3 as `Tabs`: llms.txt, MCP, x402 curl) → FAQ → CTA → footer.
- **Layout 1440:** 12 cols. Hero: left 5 cols (H1 display 72px, pitch, input + button, tiny line "Free grade, signed report $0.01 over x402"); right 7 cols `Frame` holding the map (live canvas, 520px) with `ThreatGauge` docked top-left inside the frame. How it works: 4 columns with a hairline connector. Stat strip: 4 columns. Partner strip: left-aligned row, logos at ink-muted, link to each `/how/*`.
- **Components:** `ThreatGauge`, `TargetInput`, `EconomyMap`, `Stepper` (static variant), `StatStrip`, `Tabs`, `CodeBlock`, `Accordion`, `ProofLink`.
- **Live data:** threat level + age (ENS `threat.level` and HCS `threat` last seq); map nodes; stats: outside revenue (USDC, from `books`), checks sold (count of paid `/check` settlements), decisions (HCS `decisions` count), proofs (count of verified rows on `/proofs`). Each `Stat` links to its source page.
- **States:** loading = skeletons in the same boxes (no layout shift); empty stats show 0 with the how-to ("Call the route above"); error = last values + "stale"; map failure = the static list fallback (§8).
- **Motion:** hero stagger once; gauge and numbers update live; map settles once, then rests.
- **Proof:** ENS record page for `watch.<parent>`, HCS threat topic on HashScan, `/proofs`.
- **How it works (4 steps, kernel wording):** 1 Watch: agents read advisories, papers, Polymarket and the canary and compute a level 0-3. 2 Sell: other agents pay over x402 on Hedera for a Check. 3 Move early: rotate keys, de-risk DeFi, pre-signed evacuation. 4 Approve offline: the Bunker Key phone approves big moves by QR.
- **FAQ (6 items max):** Is Bunker's PQ signature enforced on-chain? (honest limits: only where a verifier exists; Hedera native PQ keys planned 2027) · What can an agent never do? (pick a new destination) · Is the threat level a prediction? (a judgement; the canary is the only proof) · Where is the money? · Which numbers are drills? · How do I buy a Check?

### `/check`

- **Purpose:** know a target's quantum exposure and what to do.
- **Primary action:** "Get free grade". After the grade: "Get signed report, $0.01" (the only filled button at that moment; the free button becomes secondary).
- **Layout 390:** `TargetInput` (full width, button directly beneath), then the result `ReportCard` as stacked sections: grade, exposure sentence, actions, key table (horizontal scroll inside its frame), PQ panel, HCS link. Price and the pay flow in a sticky bottom bar while the report is locked.
- **Layout 1440:** 12 cols. Input spans 7 cols; below it two columns: left 7 cols report (grade + exposure + actions + key table); right 5 cols sticky: `PQSignaturePanel` + pay/verify + `PayCurl` ("Do it as an agent").
- **Components:** `TargetInput`, `GradeBadge`, `ReportCard`, `KeyTable`, `PQSignaturePanel`, `SizeBars` (ECDSA 64 B · ML-DSA-65 3,309 B · SLH-DSA-128s 7,856 B), `PayCurl`, `Stepper` (pay → signed → anchored), `Toast`.
- **Live data:** free grade from `/api/free/check`, paid from `/api/x402/check`; HCS `reports` sequence and HashScan link; signing progress (ML-DSA immediate, SLH-DSA async about 1.3 s measured on the dev box).
- **States:** empty = examples as three tappable chips (our own agents, a famous token, a demo EVM address, tagged demo); loading = skeleton with a "Reading the chain" line under 400 ms and the first byte via streaming; error = keeps input, message by cause (unknown target type, rate limited with retry time, network); not-found target = "No public key revealed yet. Grade A for exposure, watch this account" (that is a real answer); partial = ML-DSA signed, SLH-DSA "signing, about 2 s".
- **Motion:** grade letter reveals once (350 ms); signature sizes bars grow once (400 ms); Stepper fills.
- **Proof:** the HCS message for this report, verify with the independent CLI (`crates/pqverify` command copyable), ENS `pq.key` hash match.

### `/threat`

- **Purpose:** show why the level is what it is.
- **Primary action:** "Subscribe as an agent" (copies the x402 threat curl). Secondary: none.
- **Layout 390:** `ThreatGauge` → level history (step chart 30 d, horizontal swipe) → evidence list (accordion rows) → Polymarket odds (`OddsSpark`) → drill labels legend.
- **Layout 1440:** left 8 cols: history chart (200px) over the evidence `Timeline`; right 4 cols sticky: gauge, odds, "what each level does" table (the kernel's L0-L3 responses).
- **Components:** `ThreatGauge`, `Timeline`, `EvidenceRow`, `OddsSpark`, `DrillBanner`, `Tabs` (evidence by source: Official / Papers / Market / Canary), `Stat`.
- **Live data:** HCS `threat` messages (level, signature, sequence), evidence inputs with source URLs, Polymarket Q-Day odds (value, fetched-at), canary status. Drill entries carry the amber `drill` tag and never merge into the real history line (separate dashed series).
- **States:** empty = "No level change recorded. Level 0, last checked 3 min ago"; odds source down = last value + stale; evidence unclassified = "waiting for classification" with the Rhizo cost line; error = last good + retry.
- **Motion:** gauge change 600 ms; new evidence row stamps in; history chart draws once.
- **Proof:** HCS topic on HashScan, signature verify link, each evidence row's source URL, ENS `threat.level`.

### `/books`

- **Purpose:** the desk's revenue and cost, honestly split.
- **Primary action:** "Open in HashScan" for the desk account. (No filled action competes; the page is for reading.)
- **Layout 390:** `StatStrip` as 2 stats (outside revenue, ours) + `RunwayMeter` → split bar (outside vs ours) → ledger as card rows (time, kind, amount, chip) with a "Table view" toggle.
- **Layout 1440:** top row of 4 stats; below, left 8 cols `LedgerTable` (25 rows, sticky header); right 4 cols split chart, runway, cost breakdown (HCS fees, Rhizo inference, gas).
- **Components:** `Stat`, `RunwayMeter`, `LedgerTable`, `DataTag`, `Tabs` (All / Outside / Ours / Costs), `ProofLink`.
- **Live data:** mirror node transactions for `desk`, `watch`, `cfo`, `guard`; the HCS `books` topic; the classifier that marks a payer "ours" (list of our account IDs shown on the page). Every line has a HashScan link.
- **States:** empty = "No outside payment yet" with the curl; filters empty = clear-filter link; mirror lag = banner "Mirror node 20 s behind"; error = stale values.
- **Motion:** only value changes roll; new line slides in at the top once.
- **Proof:** each line's HashScan link; the `books` HCS topic; the formula for runway.

### `/decisions`

- **Purpose:** CFO audit trail: why money moved.
- **Primary action:** expand the latest decision ("Show reasoning"). No filled button.
- **Layout 390:** list of `DecisionCard` (collapsed shows time, one-line choice, guardrail result, tx count). Expand reveals five stamped rows: inputs, options, choice, guardrails, txs.
- **Layout 1440:** left 5 cols list; right 7 cols detail of the selected decision (master-detail), with the five rows as a vertical rail and tx links in the final row.
- **Components:** `Timeline`, `DecisionCard`, `GuardrailChip`, `DataTag`, `Tabs` (All / Real / Drill).
- **Live data:** HCS `decisions` topic joined with SaucerSwap and Bonzo txs on the mirror node, threat level at decision time, caps used.
- **States:** empty = "No decision yet. At L0 the CFO optimises runway; first run at the next tick"; guardrail-blocked decisions shown in warn tone, never hidden; error = stale.
- **Motion:** five rows stamp in once on expand (350 ms, 150 ms apart).
- **Proof:** HCS sequence link, each tx on HashScan, the guardrail rule source in the repo.

### `/fleet`

- **Purpose:** show every agent identity and vault, and who may change what.
- **Primary action:** "Open an agent" (selects a row; none filled).
- **Layout 390:** `Tabs` (ENS agents / Vaults). ENS: one `Frame` per agent with its live records as key-value rows, EAC role under each record. Vaults: `VaultCard` x2.
- **Layout 1440:** two panels side by side: left 7 cols `EnsRecordTable` per agent (watch, guard, desk, cfo, key); right 5 cols `VaultCard`s with roles and `PendingRequest` list; `RoleMatrix` full-width under both.
- **Components:** `EnsRecordTable`, `RoleMatrix`, `VaultCard`, `PendingRequest`, `ProofLink`, `Tabs`, `DataTag`.
- **Live data:** ENS Sepolia records via UniversalResolver (`threat.level`, `pq.status`, `pq.key`, `pq.next`, `agent-endpoint`, `payment-preference`); Bloxchain roles and pending requests on Base Sepolia; EAC forbidden-edit revert tx as proof.
- **States:** resolver error per agent (others still render); no pending requests = "None pending"; locked-down vault (L3) shows risk tone and the lockdown tx.
- **Motion:** a changed record flashes brand-tint once (600 ms).
- **Proof:** the `EACUnauthorizedAccountRoles` revert, the vault addresses on Basescan, ENS app page for each name.

### `/ceremony`

- **Purpose:** the laptop half of an offline approval.
- **Primary action:** "Show request" (step 1), then "Scan the phone" (step 2). One filled button per step.
- **Layout 390:** a ceremony on a phone is rare (the laptop is the host), so the layout is simple: `Stepper` (4 steps) → current step panel full width → log.
- **Layout 1440:** left 6 cols: `Stepper` and the current panel. Step panels: (1) Request: summary in plain words ("Move 25 HBAR from vault to sealed-1") + `QrShow` (large, centred, 360px); (2) Scan: `ScanFrame` (webcam 4:3, 480px) with fragment progress; (3) Verify: `SigStatusList`; (4) Result: schedule signed, tx links, peak-end confirmation. Right 6 cols: request details (hash, `ScheduleSign` body decoded, destination = a sealed account the phone created) and the ceremony log (HCS `ceremony`).
- **Components:** `Stepper`, `QrShow`, `ScanFrame`, `SigStatusList`, `Timeline`, `Toast`, `ProofLink`.
- **Live data:** request from the guard; scanned fragments (local, in browser); HCS `ceremony` message after verification; schedule execution on the mirror node.
- **States:** no camera permission = explain why and offer the "paste the signature text" fallback (a screenshot cannot carry an animated QR); scan stalled 5 s = hint "move the phone closer, raise brightness"; hash mismatch = hard stop in risk tone, nothing is sent; expired request = regenerate; drill ceremony wears the `DRILL` label.
- **Motion:** step progress fills; scan ring fills with fragment count; the final result stamps in once.
- **Proof:** HCS `ceremony` message, `ScheduleSign` tx, the independent verifier command.

### `/key`

- **Purpose:** the phone approves or denies, offline. Full spec in §9.
- **Primary action:** "Approve" (one giant filled button). Secondary: "Deny" (same size, hairline).
- **Layout 390:** full-screen state machine: Idle → Scan request → Review → Approved/Denied → Show signature QR. No shell, no nav, no links (CSP `connect-src 'none'`).
- **Layout 1440:** the same single column centred at max 480px on a tinted page (for the demo recording the phone is held to the camera, so desktop is only for development).
- **Components:** `ScanFrame` (reduced), `KeyReview`, `QrStream` (large), big buttons.
- **Live data:** none. All local: the request QR in, the signature QR out.
- **States:** no camera = file-less fallback (paste); policy rejects (destination is not an exit this phone created) = full-screen risk panel "Not an exit I created. Denied automatically."; signing in progress (SLH-DSA takes about 1.3 s on the dev box, longer on a phone: show a progress ring and never freeze); done.
- **Motion:** minimal; QR stream only. No transitions longer than 150 ms.
- **Proof:** a small footer text with the app build hash, so the video can show it matches the repo.

### `/drill`

- **Purpose:** show that the exits hold when the attacker has the old key.
- **Primary action:** "Run the Q-Day drill" (a labelled drill; creates `drill: true` records).
- **Layout 390:** `DrillBanner` → run button → three chain cards stacked (Hedera, Base, ENS) each with its attempts list.
- **Layout 1440:** three columns, one per chain; each shows the attacker's attempts as `ThreatDrillRow` with a verdict column; a header strip with drill status, who the attacker is ("bot with the old ECDSA key, a labelled drill") and a reset button.
- **Components:** `DrillBanner`, `ThreatDrillRow`, `Stepper` (drill phases: arm, attack, defend, regrow), `ProofLink`, `Toast`.
- **Live data:** the attacker bot's txs (reverted ones included, `simulationMode: 'skip'` on Bloxchain), the schedule destination check on Hedera, the EAC revert on ENS, regrowth from `pq.next`.
- **States:** idle = last drill result with time; running = rows appear as they happen; allowed = shown in risk tone with an honest note (a gap is a finding, not hidden); error = partial results kept.
- **Motion:** rows stamp in as results arrive; `rejected` stamp 220 ms.
- **Proof:** every row links to its revert tx on HashScan / Basescan / the ENS tx.

### `/proofs`

- **Purpose:** judging aid: every requirement ID resolves to something you can open.
- **Primary action:** filter by sponsor (Hedera / ENS / Bloxchain / all).
- **Layout 390:** sponsor `Tabs` → list of cards (ID, one sentence, link chip).
- **Layout 1440:** one wide `ProofWall` table grouped by sponsor with a sticky filter row; a summary line on top ("42 of 47 rows verified, 5 unverified, labelled").
- **Components:** `ProofWall`, `ProofLink`, `Tabs`, `Stat`, `DataTag`.
- **Live data:** the requirement list (from `docs/01-product/SPONSOR-MATRIX.md`), each link checked server-side at build and daily (status shown); counts feed the landing stat.
- **States:** unverified rows are shown, labelled "unverified, why"; broken links shown amber; empty never occurs (list is static) but loading skeleton shown.
- **Motion:** none beyond filter fade (150 ms).
- **Proof:** it is the proof page; also links the repo and the demo video.

### `/how` and `/how/hedera`, `/how/ens`, `/how/bloxchain`

- **Purpose:** async explainers a judge can read in 90 seconds each.
- **Primary action:** "See it live" (links to the page where the feature runs).
- **Layout 390:** H1 + 3-sentence summary → `ExplainerDiagram` (vertical orientation, numbered hotspots) → "What we use" list with proof links → "What we learned" (FEEDBACK link) → next.
- **Layout 1440:** diagram 8 cols (horizontal), notes rail 4 cols with the numbered items and proof links; sticky page index (Hedera, ENS, Bloxchain).
- **`/how`:** the 4 steps expanded, the pre-committed exits rule as a diagram (humans commit while calm; agents only trigger), the threat-level table, the honest limits box.
- **`/how/hedera`:** x402 on Hedera with Blocky402, HCS topics, schedules, hollow sealed accounts, in-place key rotation. Diagram: agent → 402 → pay → report → HCS.
- **`/how/ens`:** ENSv2 subnames per agent, records, EAC roles, the forbidden-edit revert as proof, `pq.next` commitment and regrowth.
- **`/how/bloxchain`:** BasicAccount vaults, roles (OWNER, BROADCASTER, RECOVERY, requester, reviewer), routine vs sensitive vs rejected flows, lockdown at L3, the known gap (gates by target and selector, not amount).
- **Components:** `ExplainerDiagram`, `ProofLink`, `Frame`, `CodeBlock`, `Accordion` (raw details).
- **Live data:** only the proof chips (addresses, topic IDs); the rest is static prose with `DataTag` where numbers appear.
- **States:** a diagram that fails to load shows its alt-text list.
- **Motion:** diagram wire dashes while the user hovers or focuses a hotspot, or on "Play flow"; static otherwise.
- **Proof:** sponsor README proof tables (`docs/05-sponsors/<x>/README`), FEEDBACK docs.

## 8. The economy map (force graph)

**What it shows:** this hackathon's agent economy. Nodes are agents and their counterparties (ours and outside), edges are payments (x402 settlements, HCS posts, schedule moves). Node colour = quantum exposure grade from Check (A good ... F risk, with the letter inside large nodes); node size = 30-day volume; ours get a stamp ring. Selecting a node shows a `Frame` card with the grade, last payment, and "Check this agent" link.

**Library choice:** `d3-force` (simulation) + hand-written **canvas 2D** rendering. Not a React chart wrapper (no 21st or tanstack graph: they add 50-150 KB and own the layout). Imports only `d3-force`, `d3-quadtree` (hit testing), about 12 KB gzip. Dynamic-imported client-side, only when the map scrolls within 400 px of the viewport.

**Performance budget:**

| Item | Budget |
|---|---|
| Nodes | max 150 (drop smallest by volume beyond that, show "+N more" in the list) |
| Edges | max 300 |
| Settle | precompute 300 ticks off-screen on load, animate the last 1.5 s of cooling, then stop the loop (no idle CPU) |
| Frame | 60 fps while dragging or hovering; loop sleeps otherwise |
| JS | map chunk under 20 KB gzip (d3-force + render + hit-test) |
| Pixel ratio | min(devicePixelRatio, 2) |
| Hit test | quadtree, no per-frame DOM |
| Data | `/api/map` under 30 KB JSON, cached 30 s |

**Layout:** hero frame 7 cols x 520px at 1440; teaser 280px at 390 (non-interactive, tap opens fullscreen sheet on `/` or goes to the list). Forces: charge -60, link distance by edge weight, centre, collision radius = node radius + 2. Labels only for ours and the top 8 by volume; others on hover or focus.

**Mobile fallback (390):** no live simulation. Render the **precomputed settled layout** to a static canvas (or inline SVG under 60 nodes) at 280px, with tap-to-open sheet; the sheet shows the sortable **list view** (name, grade, volume, last seen) which is the real accessible interface. The list is also the keyboard path on desktop (`Tab` through the list highlights the node). `prefers-reduced-motion` and low-memory devices (`navigator.deviceMemory <= 2`) get the same static layout.

**Empty and failure states:** fewer than 5 nodes = show them as a ring with the honest line "Only 4 agents are visible yet"; data failure = list view from the last cache + stale tag; canvas failure (no 2D context) = list only. Demo-seeded nodes carry the `demo` outline and are excluded from the stat numbers.

**Accessibility:** canvas has `role="img"` with an aria-label summarising counts ("38 agents, 5 graded F, 12 graded A"), plus the list as its text equivalent, a pause/step control, and colour never alone (grade letter at size >= 10px radius, shape for ours).

## 9. The Bunker Key screen spec (camera-readable)

Goal: someone films the phone from arm's length (about 60 cm, 1080p video) and a judge can read every word on the recording.

**Surface:**
- Full-bleed pure white `#ffffff` for Review, Approved and Denied backgrounds; no hairline tints, no grey text. Text `#09090b` only (19.9:1). Blue `#1d3cff` for the Approve fill only.
- Screen brightness hint on load ("Raise brightness") and `screen.wakeLock` while a QR is shown.
- Portrait only. Safe-area padding. 24px side margin.

**Type (minimum sizes at 390 wide):**
- Action headline ("Approve this move?"): 32 / 38, weight 600.
- Amount: 56 / 60, weight 600, tabular. Unit in 28px.
- Destination in plain words: 24 / 32, weight 500 ("to your sealed account 1"), then the hash in mono 18px, grouped in 4-char blocks, full value (never truncated).
- Any secondary line: 20 / 28, `#09090b` (not muted).
- No text under 18px anywhere on this route.

**Targets:**
- Approve and Deny: full width, 88px high, radius 18, stacked (Approve above Deny, 16px gap). Approve = signal blue fill, white text 28px weight 600. Deny = white fill, 3px ink border, ink text. Distinct by shape and label, not colour alone.
- Approve is a **press-and-hold 0.8 s** (progress fills across the button) to prevent a mis-tap on a money move; Deny is a single tap. The hold progress is large and visible. Label shows "Hold to approve".
- Nothing else tappable on the Review screen except "Show details" (48px, below the buttons).

**QR output screen:**
- QR fills the available width, minimum 340 CSS px, centre, on a pure white quiet zone of at least 4 modules, error correction M, black on white (never tinted, never branded, no logo).
- Frames at 8 fps default (user can step 4 / 8 / 12 with 72px buttons); frame counter "frame 7 of ~48" in 20px; loops indefinitely until the laptop confirms by a **second static QR** ("done" token) or the user taps "Stop".
- Total about 11.3 KB payload (64 + 3,309 + 7,856 bytes + metadata); fragment size chosen so each QR stays at version <= 20 so the 1080p camera can read it from 60 cm (tune in the build; measure scan success on the real phone and record it in the demo notes).
- Reduced motion or "slow mode": manual stepper with big Prev / Next.

**Flow states (one purpose each):** Idle ("Scan the request from the laptop", one button "Scan") → Review (amount, destination, who asked, level, hash) → Approving (hold) → Signing (progress ring, three lines ECDSA / ML-DSA / SLH-DSA ticking) → Show signature (QR) → Done ("Signed. Show laptop the next QR to finish" or "Cancelled").

**Auto-deny panel:** if the destination is not an exit this phone created: full-screen `risk` text on white, 40px "Not an exit I created", 24px "Denied automatically. Nothing was signed." One button "Back".

**Offline:** installable PWA, service worker pre-caches the shell and the PQ libs (about 300 KB gzip), CSP `connect-src 'none'`; a visible "Offline" chip in 20px when `navigator.onLine === false`, and "Online (app cannot send)" when true. Fonts: system stack on this route only (no webfont dependency; Allo preloaded for the rest of the app is not needed here).

## 10. Performance budgets

| Metric | Budget |
|---|---|
| LCP | under 2.0 s on throttled 4G (Moto G class) for `/`, `/check`, `/proofs` |
| INP | under 200 ms |
| CLS | under 0.05 (skeletons use final sizes) |
| TTFB | under 600 ms from the edge (static shell plus streamed data) |
| JS per route (gzip, first load) | `/` under 130 KB including shell; `/check` 120; `/threat` 140 (chart); `/books`, `/decisions`, `/fleet` 120; `/ceremony` 110 + lazy scanner 40; `/drill` 100; `/proofs` 90; `/how/*` 80; `/key` 350 (includes PQ libs; offline) |
| Shared shell | under 70 KB gzip (React, Next runtime, shell components) |
| Heavy libs | `d3-force` map chunk (under 20 KB) and the QR scanner lazy-loaded on interaction or near-viewport only; NumberFlow only on live numbers; no animation library on routes that do not need it (CSS keyframes first) |
| Fonts | Allo + Plex Mono 400 preloaded, Instrument Serif only on headings; total under 120 KB, `font-display: swap`, size-adjust fallback to prevent shift |
| Images | none in the hero (SVG and canvas only); README art lives in `docs/assets` and is not shipped in the app |
| Data | live endpoints under 15 KB each (map under 30 KB), `stale-while-revalidate=30`, SSE only on `/threat`, `/decisions`, `/drill`, `/ceremony` |
| Third parties | none at runtime on `/key`; elsewhere only RPC and mirror-node calls from the server |

Checks: `next build` route table must show first-load JS per route; fail the build step (a script in CI or the pre-demo checklist) if a budget is exceeded. Lighthouse mobile on `/` and `/check` before submission (target: Performance 90+, Accessibility 100). Screenshots at 390 and 1440 for every changed route before calling it done.

## 8. Landing: ported from NiryatIQ (owner decision D26)
The landing and site shell are reused from the owner's public NiryatIQ repo (github.com/Abhishek222983101/niryatiq), the same way Qorescope did it: **structure, components and motion unchanged; every word, label, icon choice and data source rewritten for Bunker.** Disclosed in the README's "New vs reused".

**Copy:** `src/app/(site)/*`, `components/landing/*`, `components/site/*`, `components/ui/*`, `app/layout.tsx`, `app/globals.css`, `app/not-found.tsx`, `app/error.tsx`, the fonts folder, `components.json`.
**Do not copy:** `app/(app)/*`, `app/api/*`, `components/{app,ask,docs,pack,start}`, `data/`, any NiryatIQ `lib/` domain code.

| # | NiryatIQ section | Bunker content |
|---|---|---|
| 1 | Header links | How it works `/how` · Check `/check` · Threat `/threat` · Proofs `/proofs` · Docs `/docs`; primary button "Run a free check" |
| 2 | Hero (pipeline animation) | Headline: "When the math under the agent economy cracks, Bunker moves first." Sources = advisories, papers, market odds, canary. Destinations = Check, Threat, Notary, Exits. Live level badge |
| 3 | Marquee | What we actually use: Hedera · x402 · HCS · Schedules · SaucerSwap · Bonzo · ENSv2 · ERC-8004 · Bloxchain · ML-DSA · SLH-DSA · MCP |
| 3b | KPI strip (number ticker) | Live: outside revenue · checks sold · decisions on HCS · proofs, each with "source" and "as of" |
| 4 | How it works (4 steps) | Watch · Sell · Move · Approve |
| 5 | How-to | "Check any account in 60 seconds. No wallet." curl, MCP, ENS name |
| 6 | Feature grid | The one rule: pre-committed exits; the Bunker Key; three chains |
| 7 | Explore cards | Docs · Proofs · The drill |
| 8 | Preview frames | Two real Checks side by side (grade F token vs a hollow sealed account) |
| 9 | FAQ | Is this PQ hype? · Is the revenue real? · Can the agent drain the vault? · Why a phone in airplane mode? |

The detailed copy is written by lane D in P9.2 from `docs/OVERVIEW.md` and the kernel; numbers on the landing are live or labelled.
**Leftover grep** (must print nothing after the port): `rg -i "niryatiq|shipment|export|hs code|customs|logithon" apps/web`. Tokens: the copied `globals.css` wins for the site; reconcile §2 to it in the same commit.

