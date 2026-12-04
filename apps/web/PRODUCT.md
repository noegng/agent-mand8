# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: ETHGlobal Agentic Markets judges (crypto-native: they know DAOs, delegation, Governor, ENS, block explorers). They open the public URL with no guide, during judging and the finalist call (Mon 7 Dec 2026), and have a few minutes to understand the mechanism and try it themselves.
Long-term audience (secondary, not the design target for this build): DAO token holders choosing which AI delegate carries their votes, then checking after each ballot.

## Product Purpose
AI voting delegates that commit to a public mandate before each ballot, and a page where anyone checks, in their own browser, that each vote kept that promise. Success: a judge, unaided, sees two delegates vote opposite ways on a treasury proposal, sees each vote checked against its mandate (faithful / divergent), opens a ballot live and watches the agents vote, and understands that changing delegate takes effect at the next snapshot.

## Positioning
Not "an AI that votes for you" (the obvious build). The delegate publishes a dated, versioned mandate on Hedera HCS before the ballot, is identified by an ENS name (reserve.mandate-delegates.eth, growth.mandate-delegates.eth), cites its rationale and the treasury report in every vote, and the verdict is recomputed client-side from ENS, the Hedera mirror node and the Governor: no server to take at its word. Verifiable rather than declarative (cf. SRD II engagement policy, kpk x Balancer mandate retrospective in docs/pitch.md).

## Operating Context
Single public page on Vercel (Next 16, apps/web), Hedera testnet + Sepolia ENS only, test funds. Railway backend opens ballots (rate-limited: one per 10 min, 429 with retryAfterSeconds) and moves the demo holder's delegation. Recorded ballots are shown as "Replay"; a ballot opened from the site is "Live" and refreshes every 8 s until both agents have voted ("Transaction pending"). Every proof links to HashScan (transactions, HCS topics, accounts). If testnet sources fail, a labelled local scenario is shown with a retry.

## Capabilities and Constraints
- Content and functions that must remain: ballot picker (First ballot, Divergent example, After redelegation, Live ballot), mandates in force at the snapshot (ENS name, minimum reserve in months, HCS topic and message), proposal (commitment, treasury, monthly spending, remaining reserve, report source and date, snapshot date), votes table (delegate, vote, weight, expected vote with clause, verdict, receipt link), "Open a ballot", backend status (agents running, HBAR balance), delegation picker with on-chain current delegate.
- Distinct states must stay visible: replay vs pending transaction vs confirmed vote; faithful vs divergent vs verification pending; the injected divergent example is always labelled as injected.
- Terminology: ballot, delegate, mandate, clause, verdict (Faithful to mandate / Divergent / Verification pending), snapshot, receipt.
- Redesign freedom: full visual replacement; AlignUI components optional. Stack fixed: Next 16 App Router, Tailwind v4, deployed by Vercel CLI.
- Freeze: Sun 6 Dec 2026 10:00 Paris. Site must be usable without help before the freeze.
- Open decision: product name and tagline (Noé decides; candidates "Mandate Delegates" / "Agentic Markets", tagline proposal "Delegate to an AI. Verify it kept its word."). Use a neutral placeholder until decided.

## Brand Commitments
Binding constraints from Théo (4 Dec 2026):
- Audience is already familiar with crypto: no onboarding-level explanations of wallets or DAOs.
- Tone: serious and secure; delegating voting power must inspire trust.
- Colour: nothing too bright; monochrome or duochrome, with a gradient or fade.
- Motion: fluid, without needless complexity.
- Craft references: security and blockchain companies such as Trezor and Ledger (the bar for finish and trust, not a look to copy).
- Register (4 Dec 2026, after the first direction round): lean technical; de-emphasise the governance, parliamentary and legal/regulatory register (SRD II stays a pitch argument, not a visual theme).
- Ground and world (4 Dec 2026, after the second round): dark ground only (black, or a very subtle dark-tone gradient), never a white page; no spreadsheet or datasheet look. Chosen world: the particle-detector event display, with the ring made legible enough to read the vote distribution at a glance.
- SaaS dimension (4 Dec 2026, round 4): keep the same base (dark, steel monochrome, technical) but give the page a product/SaaS frame: product navigation, a clear section rhythm below the fold, app-like panels and status chips. The two sides of a vote (Against / For) must be unmistakably demarcated. Never invent customer logos, testimonials, pricing or usage metrics.
- Ring and colour (5 Dec 2026): the ring is the page's wow factor: a neon tube with light flowing inside like a liquid, over an orbiting dot field. Against and For share one design and differ by colour only: amber Against, blue For. The palette shifts slightly to blue (accent = the ring's blue) while the ground stays dark; this supersedes the steel-only duochrome above for the two vote sides and the accent.

## Evidence on Hand
Real testnet proofs in docs/PROOF.md and deployments/ (ballots.json, testnet.json): three recorded ballots with HashScan receipts, two delegates with HCS mandate topics (0.0.11719659, 0.0.11719661), ENS names on Sepolia, live backend status. No customers, users, partners, audits or metrics exist: never invent them.

## Product Principles
1. Show the proof, then the claim: every assertion on the page links to something a judge can open on chain.
2. The browser is the verifier: make it visible that the verdict is computed here, not served.
3. Honest states: never blur replay, pending and confirmed; never hide the injected divergent example's label.
4. The human stays in control: delegation can be moved, and the page says exactly when it takes effect.
