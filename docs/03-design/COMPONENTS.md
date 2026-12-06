---
doc: components
status: 5 of a cap of 14 fetched on 6 Dec 2026; the rest come from free sources
---

# Bunker components

Rule: free sources first (shadcn, Radix, lucide, Magic UI patterns written by hand), 21st.dev only where it saves real time. Every 21st piece is raw material: re-token it to `DESIGN-SYSTEM.md` §2 (no gradients, glows or shadows; radius 10; lucide 18px / 1.5 stroke; focus ring `--signal`; 44px targets) and check it at 390 and 1440.

Library files live in the local 21st library cache, outside the repo (`<id>.md`) (first line has author, source, date). Each holds the component code, a demo and notes, not helper files. Licences are not shown by the CLI: "check the source page before publishing" applies to every row.

## 1. Shortlist (21st.dev)

Fetched with `21st-pool fetch docs/03-design/21st-wishlist.txt` on 6 Dec 2026: 5 of 5 saved. Count is far below the cap of 14 on purpose (Hick: only what earns its place).

| 21st id | Component | Author | Source URL | What for | Page | Re-token notes | Status |
|---|---|---|---|---|---|---|---|
| 21515 | Number Ticker Real-Time Metrics Counter | shadcnspace | https://21st.dev/@shadcnspace/components/number-ticker-05 | `Stat` / `StatStrip`: large numbers with a live pulse; digits roll only when the value changes | `/`, `/books`, `/proofs` | Needs `@number-flow/react`. Replace its pulse colour with `--signal`; set `tabular-nums`; remove any count-up-from-zero on mount (rule: numbers render at real value); add `DataTag` and source link; honour reduced motion by turning NumberFlow `animated` off | fetched |
| 25163 | Audit Log | corr | https://21st.dev/@corr/components/audit-log | Base for `Timeline` / `DecisionCard` list and the ceremony log: timestamp, actor (agent name), type and status tags | `/decisions`, `/threat`, `/ceremony` | lucide only; 9 registry dependencies come from shadcn (add via `npx shadcn@latest add`, free) and Radix menu. Drop the per-row context menu (not needed); map tag colours to good / warn / risk and `signal`; actor = agent ENS name; add the `drill` tag; keep keyboard rows | fetched |
| 23604 | Records Table | theshanelevine | https://21st.dev/@theshanelevine/components/records-table | Base for `LedgerTable`, `EnsRecordTable`, `ProofWall`: sticky first column, sortable columns, tag chips, footer totals | `/books`, `/fleet`, `/proofs` | No dependencies. Remove checkboxes and CRM "connection strength"; chips to our status tokens; footer row becomes the totals (outside / ours); make header `surface-2`, rows hairline-only; at 390 collapse to card rows (a second layout, not horizontal squeeze) | fetched |
| 35184 | QR Code (SVG, server-renderable) | kevingirelli | https://21st.dev/@kevingirelli/components/qr-code | `QrShow`: static request QR with an SVG output (crisp on camera); source of the SVG renderer pattern | `/ceremony` | Needs `qrcode`. It imports a helper (`qr-code-utils/qr-code-reveal`) that the library file does not contain: drop the reveal animation (use none: the QR must be instantly readable). Use square modules only, black on white, quiet zone >= 4 modules, EC level M, no logo, no rounded or dotted variants. The animated stream (`QrStream`) is custom, built on bc-ur frames, rendered to canvas | fetched (use reduced) |
| 769 | Stepper | originui | https://21st.dev/@originui/components/stepper | `Stepper`: ceremony steps, pay -> signed -> anchored on `/check`, "how it works" steps | `/ceremony`, `/check`, `/drill`, `/` | Needs Radix `Slot`, lucide; imports shadcn `Button` (free). Re-colour active step to `--signal`, complete to `--good`; add a progress fill per step (CSS width keyframe, linear); steps are labelled with a word, not just a number | fetched |

Credits: after the fetch `21st-pool keys` showed 8 free retrievals left today across 7 keys (names only, no key values in docs).

## 2. Searched and not fetched (free alternative chosen)

| Need | 21st candidate seen | Why not fetched | Used instead |
|---|---|---|---|
| Hero live status | 2549 Hud Status (isaiahbjork) | glowing sci-fi HUD, breaks anti-slop rule 1 | own `ThreatGauge` (4 segments, hairline frame) |
| Force graph | 47752 Force Directed Network Chart (paceui); 36176 Note Graph | pulls `@tanstack/charts` (heavy), owns the layout | `d3-force` + canvas (§8 of the design system) |
| Data table (generic) | 28327 Data Table (ephraimduncan) | checkbox/pagination pattern not needed | shadcn `Table` + the fetched records table |
| QR animation | 6170 / 6172 QR Code (anubra266) | Ark UI dependency; static only | `qrcode` + custom canvas stream |
| Scanner overlay | 8350 ScannerCardStream (rahil1202) | three.js, decorative | own `ScanFrame`: corner brackets (CSS), progress ring (SVG), `BarcodeDetector` or `jsQR` |
| Bento features | 9594 bento grid 01 (avanishverma4); 4517 Bento Grid | dark, framer-motion, decorative; the landing has no feature grid | plain 4-step row and a 2-column "for agents" panel |
| FAQ accordion | 23530 Accordion (ddoemonn, `motion` dep) | shadcn accordion is enough | shadcn `Accordion` (Radix) |
| Logo strip | 18221 / 23537 Logo Marquee | only 3 partners; a marquee for 3 logos is slop | static row of three marks linking to `/how/*` |
| Footer | 646 Footer (nevsky118); 1614 Footer | simple enough to write | hand-written footer (links: proofs, llms.txt, repo, sponsors) |
| Tabs | 4086 Tabs (ReUI); 11641 Tabs (coss) | shadcn tabs identical | shadcn `Tabs` (Radix) |
| Toast | 46222 Toast (ghaerdi); 24297 Toast | sonner already covers it | shadcn `Sonner`, restyled |
| Code block + copy | 4228 Code (ReUI); 1095 Script Copy Button (Magic UI, shiki) | shiki is heavy for 3 snippets | hand-written `CodeBlock` with a copy button (lucide `Copy` / `Check`), Plex Mono |

Not found as a ready-made piece (built by hand): threat gauge, QR animated stream and bc-ur reassembly UI, webcam scan overlay with fragment progress, economy map, press-and-hold approve button, size bars for signatures.

## 3. Free alternatives in use

| Piece | Source | Note |
|---|---|---|
| Primitives: Button, Input, Tabs, Accordion, Tooltip, Popover, Dialog/Sheet, Table, Sonner, Skeleton | shadcn/ui (MIT) on Radix (MIT) | restyled via the `@theme` block; nothing ships with the stock look |
| Icons | lucide-react (ISC) | 18px, stroke 1.5, few and meaningful |
| Number roll | `@number-flow/react` (MIT) | live values only |
| Force layout | `d3-force`, `d3-quadtree` (ISC) | canvas renderer, §8 |
| QR encode | `qrcode` (MIT) | static and fragments |
| QR decode | `BarcodeDetector` where available; `jsqr` (Apache-2.0) fallback | lazy-loaded on `/ceremony` and `/key` |
| Animated QR frames | `@ngraveio/bc-ur` (MIT), fountain codes | kernel: bc-ur |
| PQ signatures | `@noble/post-quantum` 0.7.1 (MIT) | measured in the kernel |
| Patterns by hand (Magic UI / Origin UI style, no code copied) | marquee not used; border-beam not used; number ticker via NumberFlow | |
| Fonts | Allo (SIL OFL), Instrument Serif (SIL OFL), IBM Plex Mono (SIL OFL) | self-hosted through `next/font` |

## 4. Attribution (paste into the README)

```markdown
## UI credits

Bunker's interface is built on open-source parts. Thank you to the authors.

- [shadcn/ui](https://ui.shadcn.com) and [Radix UI](https://www.radix-ui.com): primitives (MIT)
- [lucide](https://lucide.dev): icons (ISC)
- [NumberFlow](https://number-flow.barvian.me): number animation (MIT)
- [d3-force](https://github.com/d3/d3-force): economy map layout (ISC)
- Fonts: Allo, Instrument Serif, IBM Plex Mono (SIL Open Font License)
- Components adapted from [21st.dev](https://21st.dev), re-styled to the Bunker design system:
  - [Number Ticker](https://21st.dev/@shadcnspace/components/number-ticker-05) by shadcnspace
  - [Audit Log](https://21st.dev/@corr/components/audit-log) by corr
  - [Records Table](https://21st.dev/@theshanelevine/components/records-table) by theshanelevine
  - [QR Code](https://21st.dev/@kevingirelli/components/qr-code) by kevingirelli
  - [Stepper](https://21st.dev/@originui/components/stepper) by Origin UI (originui)
```

Before publishing: open each 21st source page and confirm its licence; if a licence disallows reuse, delete that row's code and use the free alternative in section 3. Log every integrated component (id, name, author, URL, changes) in `docs/04-build/DECISIONS.md`.
