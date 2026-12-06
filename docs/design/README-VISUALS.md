---
doc: readme-visuals
status: spec; assets are produced after the UI exists (banner and GIFs) and by hand (SVGs)
---

# README visuals

Everything lives in `docs/assets/`. GitHub constraints that drive the choices:
- GitHub renders **CSS animation inside SVGs loaded through `<img>`** (and `<picture>`). It strips `<script>`, event handlers, external resources and **webfonts**, and does not run `foreignObject` reliably. So: CSS `@keyframes` only, a system font stack, no `@import`, no `<image href="http...">`.
- GIFs are shown as-is, up to 10 MB in a README; keep each under 3 MB for load speed.
- Dark mode: GitHub readers use light and dark themes. Every asset has an opaque white (`#ffffff`) background rect so it looks identical in both (the brand is white and blue).
- Palette (from `DESIGN-SYSTEM.md` §2): ink `#09090b`, muted `#5f6068`, hairline `#e4e4e7`, signal `#1d3cff`, stamp `#1f47b8`, tint `#eef0ff`, good `#0f7b4b`, warn `#92560a`, risk `#c2261b`.
- Font stack in SVG: `font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"` and `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` for data. No Allo or Instrument Serif in SVG (they would fall back anyway).

## 1. File list

| File | Size (px) | Max weight | What |
|---|---|---|---|
| `docs/assets/banner.gif` | 1280 x 400 | 2.5 MB | Animated banner (title, live level changing 0 -> 3 -> 0 labelled "drill", the 4 words Watch / Sell / Move / Approve) |
| `docs/assets/banner-poster.png` | 1280 x 400 | 200 KB | First frame; used as the social preview and the `<img>` fallback |
| `docs/assets/architecture.svg` | 1100 x 560 | 30 KB | System architecture (animated) |
| `docs/assets/threat-flow.svg` | 1100 x 420 | 30 KB | Threat level to action flow (animated) |
| `docs/assets/ceremony.svg` | 1100 x 460 | 30 KB | Offline Bunker Key ceremony (animated) |
| `docs/assets/divider.svg` | 1100 x 24 | 3 KB | Section divider (hairline with one moving tick) |
| `docs/assets/demo-check.gif` | 720 x 450 | 2.5 MB | `/check`: type a target, grade, signed report |
| `docs/assets/demo-threat.gif` | 720 x 450 | 2.5 MB | `/threat` + live map: a drill moves L0 -> L3 |
| `docs/assets/demo-ceremony.gif` | 720 x 450 | 2.5 MB | `/ceremony` + `/key`: request QR, animated QR scan, signed |
| `docs/assets/demo-drill.gif` | 720 x 450 | 2.5 MB | `/drill`: three chains, rejected with proof links |
| `docs/assets/_src/` | n/a | n/a | Source HTML for the banner and the capture scripts (committed, small) |

The README's first screen: banner, one-line pitch, three buttons as plain links (Live demo, Proofs, How it works), then the divider.

## 2. Banner GIF (Playwright + ffmpeg from an HTML page)

**Design:** 1280 x 400, white, left-aligned. Title "Bunker" in a serif system stack (`Georgia, 'Times New Roman', serif`, 84px), under it the one line "When the math under the agent economy starts to crack, Bunker's agents move first." (24px). Right side: a flat gauge with 4 segments L0-L3 whose lit segment steps 0 -> 1 -> 2 -> 3 -> 0 every 1.2 s with the label "drill" in amber. A thin signal-blue line sweeps along the bottom hairline once per loop. No gradients, no glow.

**Source:** `docs/assets/_src/banner.html`, one self-contained page, CSS keyframes driven by a single `--t` timeline (10 s loop) so the capture is deterministic. A `?freeze=<seconds>` query sets `animation-delay: -Ns; animation-play-state: paused`, which the script uses to render exact frames (no real-time recording, no jitter).

**Commands** (run from repo root; Playwright and ffmpeg are installed on the dev machine; write only inside `docs/assets/`):

```bash
mkdir -p docs/assets/_src /tmp/bunker-frames
# 1. render frames: 10 s at 12 fps = 120 frames
node docs/assets/_src/capture-banner.mjs        # loops t=0..9.917, page.goto(`file://.../banner.html?freeze=${t}`), screenshot 1280x400 to /tmp/bunker-frames/f%03d.png
# 2. palette for clean flat colours, then GIF
ffmpeg -y -framerate 12 -i /tmp/bunker-frames/f%03d.png -vf "palettegen=max_colors=64:stats_mode=full" /tmp/bunker-frames/palette.png
ffmpeg -y -framerate 12 -i /tmp/bunker-frames/f%03d.png -i /tmp/bunker-frames/palette.png \
  -lavfi "paletteuse=dither=none" -loop 0 docs/assets/banner.gif
# 3. poster
cp /tmp/bunker-frames/f000.png docs/assets/banner-poster.png
# 4. check weight
ls -l docs/assets/banner.gif    # must be under 2.5 MB; if not: fps 10, width 1100, or max_colors=32
```

`capture-banner.mjs` outline: launch chromium, `deviceScaleFactor: 1`, viewport 1280x400, wait for `document.fonts.ready`, loop over times, `page.screenshot({ path, clip })`. Reduced motion is not relevant to a GIF; the poster is the static alternative for the README (`<img src="banner.gif" alt="Bunker: agents move first, threat level L0 to L3 drill">`).

## 3. Three animated SVGs (hand-written, CSS keyframes only)

Common rules for all three:
- `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 W H" width="W" height="H" role="img" aria-labelledby="t d">` with `<title id="t">` and `<desc id="d">` plus an `aria-label` attribute (both, for screen readers and GitHub's image alt fallback). Alt text in the README `<img alt>` repeats the same sentence.
- Style in one `<style>` block with classes; no JS, no `<foreignObject>`, no external fonts, no filters (no blur, no drop-shadow).
- First rect: full-size white background.
- Text at least 13px at 1100 width so it stays readable when GitHub scales to about 880px.
- A single loop of 8 s (`animation-iteration-count: infinite`), `animation-timing-function: cubic-bezier(.22,1,.36,1)` for moves and `linear` for dashes.
- `@media (prefers-reduced-motion: reduce) { * { animation: none !important } }` shows the final state (elements default to the fully visible state; animation only adds motion).
- Each file validated with `xmllint --noout file.svg` and opened in a browser through an `<img>` test page, not directly (to match GitHub).

### 3.1 `architecture.svg` (1100 x 560)

aria-label: "Bunker architecture: four agents on Hedera sell checks over x402, anchor records on HCS and ENS, and move vault funds only through exits the phone approves."

Layout (left to right, hairline boxes radius 10, no fills except tint on the focus box):
1. Column "Evidence": advisories, papers (classified via Rhizo over x402), Polymarket odds, canary.
2. Column "Agents" (4 boxes stacked): watch, desk, cfo, guard, each with its ENS subname in mono. A tint box "Level 0-3" between evidence and agents.
3. Column "Chains" (3 boxes): Hedera (x402 via Blocky402, HCS topics, schedules, vault), ENS Sepolia (records, EAC roles), Bloxchain on Base Sepolia (vault fleet).
4. Bottom right: phone icon box "Bunker Key (offline)" with a dashed two-way line labelled "QR / animated QR" to the laptop.
Animation: a blue dot travels on dashed wires evidence -> level -> agents -> chains (dash offset animation, 0.9 s linear), then the phone line pulses once at 6 s. Labels never move.

### 3.2 `threat-flow.svg` (1100 x 420)

aria-label: "Threat level to action: level 0 optimises runway, level 1 rotates keys, level 2 de-risks DeFi, level 3 starts the ceremony, the Bloxchain lockdown and ENS evacuating status."

Layout: a horizontal 4-step ladder L0 good (green), L1 signal (blue), L2 warn (amber), L3 risk (red), each a hairline box with the kernel's response in 2 lines (e.g. L3: "ceremony for the pre-signed exit, lockdown across vaults, ENS pq.status=evacuating, owner called"). Under the ladder, a thin rule: "Agents can pull the alarm. They can never pick the exit."
Animation: a marker moves along the ladder (translateX keyframes with `steps` stops, 2 s per level, resets at 8 s); the active box border takes its level colour (CSS `animation` on stroke, delayed per box); label "drill" in amber in the corner while it runs. Final static state (reduced motion): all four boxes visible, L3 outlined.

### 3.3 `ceremony.svg` (1100 x 460)

aria-label: "Offline ceremony: the laptop shows one QR code with the request, the phone checks the destination is an exit it created, then shows an animated QR carrying three signatures of about 11 kilobytes."

Layout: left laptop outline with a static QR (a 21x21 grid of square rects, generated by script, 6 KB budget; a placeholder pattern, not a real code, labelled "request"), right phone outline with an animated QR (3 alternating rect patterns, 3 frames), centre arrows. Under the phone: the three signature sizes as bars in mono ("ECDSA 64 B", "ML-DSA-65 3,309 B", "SLH-DSA-128s 7,856 B", bar widths proportional on a log-ish scale noted in the desc). A caption row: "1 Request  2 Check on the phone  3 Animated QR back  4 Verified, schedule signed".
Animation: step captions light one by one (opacity keyframes, 2 s per step); the phone QR cycles its 3 frames with `steps(1)` at 0.25 s; bars grow once per loop (`transform: scaleX` from 0, origin left). Reduced motion: all steps visible, bars full, QR frame 1.

### 3.4 Authoring checklist (each SVG)

- [ ] Opens with a white background rect.
- [ ] Only system fonts; no `@font-face`, no `@import`.
- [ ] `<title>`, `<desc>`, `role="img"`, `aria-label`.
- [ ] Animation names prefixed `bk-` to avoid collisions.
- [ ] Under 30 KB; `xmllint --noout` passes.
- [ ] Looks right as `<img>` on a local test page and in a local markdown preview (do not push drafts just to test).

## 4. Section divider (`divider.svg`, 1100 x 24)

A 1px hairline (`#e4e4e7`) across the width at y=12, with a 6px square signal-blue tick that slides left to right over 6 s (`transform: translateX`, linear, infinite), pausing at the ends (keyframe holds at 0% and 100%). Corner ticks (4px) at both ends as in the app's `Frame`. White background rect, `role="presentation"` and `aria-hidden="true"` (decorative; the one exception to the alt-text rule). Used between README sections as `<img src="docs/assets/divider.svg" alt="" width="100%">`.

## 5. The 2 x 2 demo GIF table

Capture 4 clips of the running app at 1440 x 900 viewport (shown at 720 x 450 in the README). Use Playwright scripts with real data only: if a view shows drill data it is labelled in the UI already.

| Clip | Script outline | Length | Final file |
|---|---|---|---|
| Check | open `/check`, type a demo target, press Enter, grade appears, click "Get signed report", signature panel fills | 9 s | `demo-check.gif` |
| Threat + map | open `/` with the map, trigger a drill, level L0 -> L3, node colours change | 9 s | `demo-threat.gif` |
| Ceremony | split screen: `/ceremony` (left, request QR then scan progress) and `/key` (right, review, hold to approve, animated QR); recorded from two pages composited side by side | 12 s | `demo-ceremony.gif` |
| Drill | open `/drill`, run, rows stamp in as rejected with proof links | 9 s | `demo-drill.gif` |

**Commands** (script lives in `docs/assets/_src/capture-demos.mjs`; videos go to `/tmp/bunker-clips`, not committed):

```bash
mkdir -p /tmp/bunker-clips
# 1. record: Playwright context with recordVideo { dir, size: {width:1440,height:900} }, reducedMotion 'no-preference'
node docs/assets/_src/capture-demos.mjs        # writes /tmp/bunker-clips/{check,threat,ceremony,drill}.webm
# 2. convert each to a 720-wide, 10 fps GIF with a custom palette (repeat per clip)
for n in check threat ceremony drill; do
  ffmpeg -y -i /tmp/bunker-clips/$n.webm -vf "fps=10,scale=720:-1:flags=lanczos,palettegen=max_colors=96" /tmp/bunker-clips/$n-pal.png
  ffmpeg -y -i /tmp/bunker-clips/$n.webm -i /tmp/bunker-clips/$n-pal.png \
    -lavfi "fps=10,scale=720:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4" -loop 0 docs/assets/demo-$n.gif
done
# 3. weight check (each under 2.5 MB; otherwise fps=8 or max_colors=64)
ls -l docs/assets/demo-*.gif
```

Mark where the clip should skip dead time with `page.waitForTimeout` kept short and by trimming with `-ss` and `-t` on the ffmpeg input.

**README table** (HTML so the images are equal width and keyboard-friendly; each image links to the live page):

```html
<table>
  <tr>
    <td width="50%"><a href="LIVE_URL/check"><img src="docs/assets/demo-check.gif" alt="Check: a target is graded, then a signed report with three signature sizes appears" width="100%"></a><br><sub>Check a target: free grade, signed report over x402</sub></td>
    <td width="50%"><a href="LIVE_URL/"><img src="docs/assets/demo-threat.gif" alt="A drill moves the threat level from 0 to 3 and the economy map recolours" width="100%"></a><br><sub>Threat level and economy map (drill)</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="LIVE_URL/ceremony"><img src="docs/assets/demo-ceremony.gif" alt="The laptop shows a request QR, the phone approves and shows an animated QR, the laptop verifies three signatures" width="100%"></a><br><sub>Offline Bunker Key ceremony</sub></td>
    <td width="50%"><a href="LIVE_URL/drill"><img src="docs/assets/demo-drill.gif" alt="A Q-Day drill: the attacker's attempts on three chains are rejected, each with a proof link" width="100%"></a><br><sub>Q-Day drill on three chains</sub></td>
  </tr>
</table>
```

Replace `LIVE_URL` once the production URL is fixed.

## 6. README layout using the assets

1. `banner.gif` (full width), one-line pitch, three plain links.
2. `divider.svg`.
3. "What it does" (4 steps) with `threat-flow.svg`.
4. `divider.svg`.
5. "How it is built" with `architecture.svg` and links to `/how/hedera`, `/how/ens`, `/how/bloxchain`.
6. `divider.svg`.
7. "Offline approval" with `ceremony.svg`.
8. `divider.svg`.
9. "See it work": the 2 x 2 table.
10. Proof, honest limits (copy from the kernel), UI credits (from `COMPONENTS.md` §4).

## 7. Build order and time box (today, deadline 22:30 IST)

| Step | When | Time |
|---|---|---|
| Dividers and the 3 SVGs (no app needed) | while the UI is being built | 40 min |
| Banner GIF (static art needs only HTML) | after the SVGs | 20 min |
| Demo GIF scripts | after `/check`, `/drill`, `/ceremony`, `/key` render real data | 30 min |
| Weight, alt text and `<img>` test page | last | 15 min |

If time runs out: ship the banner poster PNG, the three SVGs and the divider; demo GIFs can be replaced by one link to the demo video.
