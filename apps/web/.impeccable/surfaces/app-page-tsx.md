---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["components/live-ballot.tsx","components/ballot-sections.tsx","components/delegation-picker.tsx"]
---

# Surface brief: public site (apps/web/app/page.tsx)

Scope: the single public page judges open unaided. Mode: Persuade (the visitor understands the mechanism and acts: opens a ballot, checks a verdict, moves delegation). All existing functions stay (see PRODUCT.md Capabilities).

## Direction contract

THESIS: The vote split is an instrument, not a table. A calorimeter ring shows where the votes went, and a ghost ring inside it shows where the mandates said they should go; faithful means the two align. Refuses the category default: a hero, then cards, then a data table.

OWN-WORLD: Near-black ground (#06080B fading to #0E131A), steel monochrome (#E8ECF1 ink, #8FA3BA secondary, #3A4A5E hairlines, #0B1016 panels with #1C2633 borders). Against is solid, For is hatched with an outline; every split has a radial or vertical seam and a 50 % mark. Archivo for UI, JetBrains Mono for figures, ids and hashes. SaaS frame: product nav, status chip, app panel, verdict chips.

STORY: In one viewport the judge sees two AI delegates split 60/40 on a treasury proposal and sees each vote checked against a mandate published before the snapshot, in their own browser. They switch ballot (divergent, redelegation), open a live ballot and watch it fill, move delegation, and follow every proof to HashScan.

FIRST VIEWPORT: Product nav (wordmark, How it works, Delegates, Ballots, Verify, GitHub, agents status chip, Open a ballot). Left column: headline "Every vote, verified in your browser.", subhead, Open a ballot (primary) and How verification works, ballot segmented control with Replay/Live state, and the delegation line. Right: the app panel (proposal header and state chip) holding the ~500px ring, with the AGAINST and FOR readouts at their arcs, then one row per delegate with its verdict chip and receipt. The top of "How it works" shows at the fold.

FORM: Calorimeter ring, revised, with a SaaS frame. seed: none (pinned): "Garde l'idée de calorimeter ring et rend le démarquage des 2 côtés plus lisible" (Théo, 4 Dec 2026, after the earlier rounds seed:d4b7494dde1ffbcf and seed:38bd2fe3d0a731f8). Signature interaction: switching ballots re-sweeps both rings in one fluid motion, and a live vote fills its arc as it is confirmed.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
