---
name: Agent Mand8
description: AI delegates publish a mandate before each ballot; your browser checks every vote against it.
colors:
  ground: "#05080e"
  ground-2: "#0c1524"
  panel: "#0a111b"
  panel-2: "#0d1622"
  line: "#18253a"
  hair: "#33496a"
  steel: "#8fa6c6"
  ink: "#e8eef6"
  live: "#6fa3e0"
  accent: "#6fa3e0"
  cta: "#e8eef6"
  cta-ink: "#05080e"
  for: "#6fa3e0"
  against: "#e0a84f"
  diverge: "#f24054"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    letterSpacing: "-0.01em"
  body-lead:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
  readout-label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
  figure-xl:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "52px"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "\"tnum\""
  figure-lg:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "44px"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "\"tnum\""
  figure-md:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "\"tnum\""
  mono-id:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    fontFeature: "\"tnum\""
rounded:
  tag: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  panel: "16px"
  full: "9999px"
spacing:
  gutter-sm: "20px"
  gutter-md: "32px"
  gutter-lg: "48px"
  stack-sm: "12px"
  stack-md: "24px"
  stack-lg: "40px"
  section: "80px"
  container: "1440px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "48px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "48px"
  segmented-option:
    backgroundColor: "transparent"
    textColor: "{colors.steel}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "40px"
  segmented-option-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "40px"
  chip-faithful:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "28px"
  chip-divergent:
    backgroundColor: "{colors.diverge}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "28px"
  chip-pending:
    backgroundColor: "transparent"
    textColor: "{colors.steel}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "28px"
  instrument-panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
  card:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.xl}"
    padding: "20px"
  delegate-row:
    backgroundColor: "{colors.panel-2}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  nav:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.steel}"
    height: "64px"
---

# Design System: Agent Mand8

## Overview

**Creative North Star: "The Event Display"**

The page is a particle-detector readout, not a dashboard: one calorimeter ring sits in an app panel and shows where the votes went, while a dashed ghost ring inside it shows where the published mandates said they should go. Faithful means the two rings align; a vote that broke its mandate shows as a red scan sweeping the tube over its votes, with a fading red tick at each end. The ring is the page's wow factor: a neon tube with light flowing inside it, over a slowly orbiting dot field. Everything else on the page (nav, chips, cards, section prose) is a quiet SaaS frame around that instrument and defers to it.

The world is a dark, slightly blue-shifted steel: a near-black ground with a faint radial fade toward a cooler dark at the top right and a soft blue glow behind the ring, panels one step lighter, hairlines in two strengths, and a single light ink for figures, primary actions and the strongest marks. One blue, the same as the For side of the ring, is the accent. The two sides of a vote share one design and differ by colour only: blue For, amber Against. Density is moderate: large figures, generous section rhythm, compact rows inside the panel.

Motion lives in the instrument only: the dot field orbits slowly, light flows inside the neon tube, the inner ring's dashes run, and when the ballot changes every boundary sweeps to its new place in one long ease-out. The rest of the page is still. Nothing bounces.

**Key Characteristics:**
- Dark ground always; the page never turns white, not even in a section band.
- Blue For, amber Against, steel Abstain: same design on every side, told apart by colour; blue is also the only UI accent.
- Figures, ids and hashes in JetBrains Mono with tabular numerals; interface in Archivo.
- One ease, one sweep, reduced motion respected.
- Every claim sits next to a receipt link; no invented metrics, logos or testimonials.

## Colors

A cool, slightly blue near-black ladder with one light ink, one blue accent that echoes the ring, and amber reserved for the Against side.

### Primary
- **Instrument Ink** (`ink`, `cta`): figures, headings, the 50 % mark, seams, primary buttons (`cta` fill, `cta-ink` text), the active segmented option and text selection. The strongest mark on the page is always ink.

### Secondary
- **Signal Blue** (`accent`, `for`): the For side of the ring and its swatches, focus rings, link underline on hover, step numbers, the faithful chip border and icon, the selected radio dot, the glow behind the ring (`glow`, 14 % alpha).
- **Against Amber** (`against`): the Against side of the ring and its swatches, nothing else.
- **Steel** (`steel`): secondary text, the Abstain side, readout labels, the orbiting dot field, the pending chip border.

### Tertiary
- **Live Signal** (`live`, same blue as `accent`) reserved for liveness: the agents-running dot, the Live ballot dot, and the Live state chip border (60 % alpha). Never used for text blocks, buttons or the ring.

### Neutral
- **Ground** (`ground`): page background and the base of the body gradient; also the text colour on ink fills.
- **Ground Fade** (`ground-2`): the radial fade at the top of the page (1200 x 800 px ellipse at 70 % 0 %, fading out by 70 %).
- **Panel** (`panel`): the instrument panel, cards, the segmented control track, the How-it-works band (60 % alpha).
- **Panel Raised** (`panel-2`): delegate rows inside the panel and the error notice.
- **Line** (`line`): default 1px borders, section dividers, the faint ring track.
- **Hair** (`hair`): stronger hairlines: secondary button border, link underline colour, scrollbar thumb, idle radio rings.

### Named Rules
**The No White Ground Rule.** The ground is `ground` fading to `ground-2`. No section, card or modal may use a light background; light fills are reserved for small ink controls (buttons, active segment).

**The Same Design, Two Colours Rule.** Against and For are drawn identically (same tube, same glow, same swatch shape) and differ only by colour: amber Against, blue For, steel Abstain. The pair keeps a clear lightness gap so it still reads for colour-blind visitors. Verdicts never use these colours: faithful and pending stay ink/steel chips.

**The One Red Rule.** `diverge` (#f24054, a vivid red that never reads as the amber of Against) means one thing only: a vote that broke its mandate. It marks the scan in the tube over that delegate's votes, the off-mandate line in the readout of the side it voted for, the verdict caption, the legend key, the divergent row border and the filled "Broke its mandate" chip. The tube keeps its side's colour under the scan, so the ring always shows the true split; on a ballot where every vote is faithful, no red appears anywhere. No green.

**The Live Is Rare Rule.** `live` marks only something happening now (agents running, a live ballot). If nothing is live, the colour is absent from the screen.

## Typography

**Display Font:** Archivo (with ui-sans-serif, system-ui)
**Body Font:** Archivo
**Label/Mono Font:** JetBrains Mono (with ui-monospace) for every figure, id, hash, version and percentage

**Character:** A tight, engineered grotesque for language, a precise mono for anything you could check on chain. Tabular numerals are set on the body, so all numbers align by default.

### Hierarchy
- **Display** (600, 38 / 52 / 56px across breakpoints, line-height 1.04, -0.035em, balanced): the single page headline.
- **Headline** (600, 32px mobile / 40px desktop, tight, -0.03em): section titles ("How verification works", "What the verdict was computed from").
- **Title** (600, 15–19px, -0.01em): step titles, card and sub-section titles, delegate names.
- **Body lead** (400, 17–18px, relaxed 1.625, steel, max 46–52ch): section intros and the hero subhead.
- **Body** (400, 13–15px, steel): status lines, notes, card body, captions.
- **Label** (500, 12px): chip text, fact terms.
- **Readout label** (500, 14px, sentence case, steel): only the side names (Against / For / Abstain) attached to the ring readouts, always with a flat swatch (no glow).
- **Figures** (JetBrains Mono 400): ring total 52px, side readouts 44px, mandate months 34px, proposal facts 26px, inline weights at body size; ids, ENS names, HCS topics and receipts at 11–13px.

### Named Rules
**The Checkable Is Mono Rule.** If a value could be verified on chain or recomputed (weight, percentage, proposal id, ENS name, topic, receipt, version), it is set in JetBrains Mono. Prose never is.

**The Uppercase Is A Legend Rule.** Uppercase tracking exists only as the side legend of the instrument readouts. It is not a section label, eyebrow or kicker.

## Layout

A centred container of 1440px max with side gutters of 20px (mobile), 32px (sm) and 48px (lg). The first viewport is a two-column grid (5fr / 7fr, 48px column gap): left holds the headline, actions, ballot segmented control, then the ballot note and delegation line; right holds the instrument panel spanning both rows. On phones the order is headline, actions, ballot picker, panel, note.

Below the fold the rhythm is full-width sections separated by `line` borders, with 64–80px vertical padding and a headline block (max ~48rem) above the content. "How verification works" is a three-column ordered list divided by vertical hairlines; "What the verdict was computed from" is a 1 : 1.15 grid of mandate cards and the proposal card; "Choose who carries the votes" is a 0.82 : 1 grid of prose and the delegation picker. Stack gaps step 12 / 24 / 40px.

The ring sits in a 760 x 580 viewBox whose top corners are kept free for the readouts. On phones the ring is widened to 148 % and cropped by the panel, and the readouts move below it, centred, in the order For, Against, Abstain.

**The Fixed Anchors Rule.** The For readout is always top-left, Against always top-right, Abstain bottom-left and only when someone abstained or was expected to. A side never changes corner between ballots.

## Elevation & Depth

Depth is tonal: ground, then panel, then panel-raised, each step separated by a 1px `line` border. Two exceptions exist. The instrument panel carries one long soft ambient shadow so it lifts off the ground, and the sticky nav uses 85 % ground with a 12px backdrop blur so content scrolls under it.

### Shadow Vocabulary
- **Instrument lift** (`box-shadow: 0 24px 60px -30px rgba(0,0,0,0.8)`): the instrument panel only.

### Named Rules
**The One Lifted Object Rule.** Only the instrument panel casts a shadow. Cards, rows and chips are flat and bordered.

## Shapes

Gently rounded rectangles with a strict radius ladder: 6px for buttons and segmented options, 8px for rows, notices and the segmented track, 12px for cards, 16px for the instrument panel, full pills for chips and status, 4px for the small "Injected example" tag. The recurring silhouette is the ring itself: a glowing tube split into arcs, a 50 % majority mark at six o'clock, a radial ink seam at the start of each arc, and a 14-thousandths gap between adjacent arcs. The brand mark is the same ring in miniature (an amber arc, a blue arc, a seam).

## Components

### Calorimeter Ring (signature)
The instrument, drawn on a canvas (`components/neon-ring.tsx`) under HTML text. Outer ring (r 212, width 30) is the recorded split as a neon tube: two glow passes (blur 46 and 18, additive) for the fade, then a body of three lanes whose brightness comes from slow travelling waves rendered as conic gradients, so light flows through it like a liquid, with a whiter core lane. No dots are visible in the tube. The inner ring (r 168, width 6, dashes 10/6 flowing) is laid out delegate by delegate under the tube: under each delegate's votes it shows the side that delegate's mandate required. Arcs run clockwise from twelve o'clock in the fixed order Against, For, Abstain; the ring never rotates, so the start seam stays at twelve and the 50 % mark at six. Behind it, a field of steel dots orbits on concentric circles in alternating directions, kept clear of the tube and dimmed in the centre. Inside each side the broken votes are laid first, so each side's broken stretch sits against its own seam. A vote that broke its mandate is shown as a scan inside the tube over that delegate's votes: a `diverge` film (34 %, feathered to 10 % over 0.03 rad at each end); a pulse that sweeps the stretch every 2.4s (easeOutQuart), red at its head with a 0.6 rad trail in the colour the mandate required, so the scan shows what the delegate should have done; and at each end a 2.5px `diverge` tick across the tube, faded at both rims and brightest in the middle, that brightens (glow 6 to 18) as the pulse leaves or reaches it. It all fades in once the ring has filled (900ms easeOutQuart from twelve o'clock), so the split reads first and the problem second. The inner dashes under that stretch, in the expected side's colour, are drawn at full strength, the rest at 60 %. Nothing is drawn outside the tube. The tube is never split inside a side and keeps its colour under the scan. The readout of each side shows, in `diverge`, "N off-mandate" over "P % of <side>" (weight recorded on that side against a mandate, and its share of the side; the caption names who), then "expected N" in steel. The centre shows the total weight in mono over a steel caption (HTML). The figcaption carries the verdict sentence and a legend. The wrapper has the full text summary as its accessible label; the canvas is hidden from assistive tech.
- **Motion:** on ballot change every boundary sweeps to its new place over 900ms (ease-out quart). The flow, the dashes and the orbit run continuously while the ring is on screen and pause off screen. Under reduced motion the ring is drawn once, still, and changes apply instantly.

### Buttons
- **Shape:** gently rounded (6px).
- **Primary:** ink fill, ground text, semibold, 48px tall with 24px side padding in the hero (40px / 16px in the nav, 44px / 20px in the delegation picker). Hover drops opacity to 90 %; busy state shows a spinning line icon and 70 % opacity with a progress cursor.
- **Secondary:** transparent with a `hair` border and ink text; hover moves the border to `steel`.
- **Disabled (delegation):** transparent, `hair` border, steel text, not-allowed cursor.
- **Focus:** a 2px ink outline offset 3px, radius 4px, everywhere.

### Segmented Control (ballot picker)
A `panel` track with a `line` border, 8px radius and 4px padding holding 40px options. Idle options are steel text that turns ink on hover; the active option is an ink fill with ground text. The Live ballot option carries a `live` dot. Exposed as a radiogroup.

### Chips
- **Verdict, faithful:** pill, 28px, steel border at 60 %, ink text, check icon.
- **Verdict, divergent:** "Broke its mandate", pill, `diverge` fill and border, ground text, warning icon. The only filled chip.
- **Verdict, pending:** pill, dashed steel border at 60 %, steel text, clock icon.
- **State (Replay / Live / Transaction pending / Local demo data):** pill, 28px; `hair` border and steel text, or `live` border at 60 % and ink text with a `live` dot when live.
- **Status (agents):** pill, 32px, `line` border, steel text, a dot in `live` (running), `hair` (stopped) or `line` (connecting).
- **Meta tags (version, Current delegate, Injected example):** small outline pills or a 4px tag in steel; never filled.

### Cards / Containers
- **Instrument panel:** `panel`, 16px radius, `line` border, the instrument lift shadow, a header strip (mono proposal id, state chip) separated by a `line` rule.
- **Cards:** `panel`, 12px radius, `line` border, 20px padding, no shadow (mandate cards, proposal card, delegate options).
- **Delegate rows:** `panel-2`, 8px radius, 12px / 16px padding, `line` border; a divergent row's border turns `diverge` at 70 % over a faint `diverge` wash from the left, and its "expected" side is written in `diverge`; a pending row is dashed on 60 % panel-2.
- **Notices:** loading notices are dashed `line` boxes with a spinner; the sources-down notice is `panel-2` with a steel border at 40 % and a Retry secondary button.

### Inputs / Fields
The delegation picker is a pair of selectable cards: `panel`, 12px radius, `line` border turning `hair` on hover and ink when selected, with a custom 20px radio ring (ink dot when selected). Focus shows the ink outline on the whole card.

### Navigation
Sticky, 64px, 85 % ground with backdrop blur and a `line` bottom border. Wordmark (mark + semibold 16px) on the left; section links in 14px steel turning ink on hover (hidden below lg); agents status chip and the primary button on the right.

### Links
Underlined with a `hair` decoration and a 3px offset; external links add a 14px line external icon and move to ink text with a steel decoration on hover. Every proof (topic, contract, transaction, account) is such a link.

## Do's and Don'ts

### Do:
- **Do** keep every surface on the ground / panel / panel-2 ladder with 1px `line` borders.
- **Do** distinguish Against, For and Abstain by colour only (amber, blue, steel), with identical shapes, in that fixed clockwise order from twelve o'clock.
- **Do** keep the For readout top-left and the Against readout top-right on every ballot.
- **Do** flag a broken mandate with the scan over that delegate's votes (film, pulse with the mandate's colour as its trail, a fading red tick at each end), give each side's off-mandate weight and share in its readout, name it in the caption, and keep the tube's own colour underneath.
- **Do** keep motion inside the instrument (orbit, flow, a 900ms sweep on ballot change), pause it off screen, and honour `prefers-reduced-motion`.
- **Do** set every checkable value in JetBrains Mono with tabular numerals.
- **Do** put a HashScan or GitHub link beside every claim of proof.
- **Do** keep the three verdict chips exactly as specified: faithful outline, divergent filled red, pending dashed.

### Don't:
- **Don't** use a white or light page, section or card background.
- **Don't** introduce an accent hue, or a red/green pair, for sides or verdicts.
- **Don't** use `live` for anything that is not happening now.
- **Don't** add shadows to anything but the instrument panel.
- **Don't** use uppercase tracked text as an eyebrow, kicker or section label.
- **Don't** invent metrics, customer logos, testimonials or pricing.
- **Don't** blur replay, pending and confirmed states, or drop the "Injected example" tag from the injected divergent row.
