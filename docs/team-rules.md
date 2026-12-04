# Team rules — every agent reads this before coding

ETHGlobal Agentic Markets (online, 3 → 6 Dec 2026; finalist call on the 7th). Target track: **Hedera — Smartest DeFi Agent** (+ ENS as second, committed on 3 Dec).
Network: Hedera testnet only. **Feature freeze: Sun 6 Dec 10:00 Paris. Submission: Sun 6 Dec 18:00 Paris (12:00 ET). Finalist call: Mon 7 Dec 18:00 Paris.**
Two devs today (a third one wanted: with 3, the finalist prize goes from 250 to 1,000 USDC per person), one Claude agent per dev,
in parallel. The purpose of these rules: never step on each other's toes.

## 0. Before coding (method, non-negotiable)
No product code until these items are ticked in `docs/plan.md`: idea chosen, one-sentence pitch,
demo flow with the "wow" moment, contracts (`docs/interfaces.md`) written, work split approved, each dev can
draw the demo flow without a screen. **Spikes (`spikes/` folder) are allowed before**: they remove risk, they don't build the product.

## 1. Who does what (approved by Noé on 3 Dec)
Idea: **mandated voting delegates** (`docs/spec.md`, `docs/demo-flow.md`).
- **Dev A, "chain and verification"**: ERC20Votes token + Governor on Hedera EVM (testnet), deployment and bootstrap scripts
  (accounts, delegations, proposals), event reading (mirror node), HCS topics (mandates, rationales), verifier
  (replays VoteCast + mandate at snapshot + report → verdict), `docs/PROOF.md` (every testnet transaction), ENS (delegate names that resolve to their address and mandate topic; moves to Dev C if one joins).
- **Dev B, "agents and interface"**: AI delegates (reading the proposal, matching it against the mandate, model rationale,
  numeric rule before signing, reasoned abstention), buying the report via x402 (optional), web interface (mandates, proposal, votes,
  verification, delegation change).
- **Dev C (if recruited)**: takes over Dev B's web interface, or ENS (delegate identity, ENSIP-26) instead of Dev A, depending on their profile.
- **Hosting (decision #12)**: front end on Vercel (Dev B), backend on Railway (Dev A, `apps/backend`). The backend runs Dev B's agents (`startDelegates` from `apps/agent`) and opens the ballots. The verifier runs in the browser.
- Build tasks, in order: `docs/plan.md`, "Build tasks".
- Pitch, video, README: everyone, from the freeze.

## 2. File ownership
An agent **only modifies its own dev's files**. If it needs a change on the other side, it tells its human instead of making it.
(Proposed tree, created at the start of the build.)

| Dev A | Dev B | Dev C (if recruited) | Shared (dedicated commit, announced in the PR) |
|---|---|---|---|
| `contracts/**` | `apps/agent/**` | `apps/web/**` (otherwise Dev B) | `docs/interfaces.md`, `packages/types/**` (types + JSON fixtures) |
| `apps/verifier/**`, `apps/backend/**`, `apps/ens/**` | `packages/mandate/**` (pure rule) | `apps/ens/**` (if they take ENS) | `docs/spec.md`, `docs/demo-flow.md` |
| `scripts/**`, `docs/PROOF.md` | | | |
| `spikes/a-*` | `spikes/b-*` | `spikes/c-*` | |

## 3. Git
- Short branches: `dev-a/<topic>`, `dev-b/<topic>`, `dev-c/<topic>`. Never `push --force` on `main`.
- **Merge into `main` through a GitHub PR**, including shared contract changes: a dedicated commit in the PR, announced in its description.
- **Dependencies** in a separate commit (on `main` or in their own PR), to avoid lockfile conflicts.
- **Sync points** (merge into `main`, everyone rebases on `main` first): every day at **13:00 and 21:00 Paris** (proposal),
  plus the freeze. Between two sync points, merge more often if green.
- Before merging: `npm test` must pass (CI runs it again).
- **Never commit** private keys, mnemonics, `.env`, account files (`*.key`, `accounts/`, `state/`). Only `.env.example`
  is versioned. The repo becomes public at submission: the history must be clean.
- No AI attribution line in commit messages (AI usage is documented in `AI_USAGE.md`).

## 4. Working without waiting for each other
- The contracts (`docs/interfaces.md`, `packages/types`) and a **local mode** (Governor on a local chain or fake client)
  are written **before** splitting up.
- Variable `AM_MODE=local|testnet`: everyone develops against local, and switches to `testnet` when the real component is ready.
- The interface is built against the JSON fixtures of `packages/types` until the verifier exposes its API.
- Every real testnet transaction (vote, delegation, HCS message): its HashScan link goes into `docs/PROOF.md`.

## 5. Method (mattpocock-skills plugin, hackathon mode)
- Design or interface question → `prototype` skill (throwaway, several variants).
- Stuck on a bug for more than 20 min → `diagnosing-bugs` skill.
- **TDD (`tdd` skill) only** on: the mandate rule (expected vote, abstention), the verifier (mandate at snapshot,
  verdict), the delegate's crash recovery (`hasVoted` before any new attempt). Everything else: by hand or smoke test.
- Not to be used: `/implement` with TDD everywhere, `/to-spec`, `/to-tickets`, `/triage`, `/wayfinder`, `/improve-codebase-architecture`.
- Before the freeze: `/security-review` on keys, signing and transactions.
- Every friction with Hedera / ENS tooling → one line in `docs/dx-notes.md`.
- End of session or handoff: 3 lines at the bottom of your section in `docs/plan.md` (what works, what remains, how to run it).

## 6. Demo scope
Hedera track requirements: an AI agent that decides and executes at least one on-chain action on Hedera; README (setup, architecture,
**how it decides**); video ≤ 4 min (ETHGlobal rule). Target bonus points: decision log on HCS, guardrails / human approval,
multiple agents, data paid with x402.
Must work (`docs/demo-flow.md`): two delegates vote in opposite directions on the same proposal, each with its testnet receipt;
the verifier links each vote to the mandate and the report; a divergent vote is detected; a second ballot shows the effect of the
delegation change.

## 7. Cut order and freeze
- Freeze: Sun 6 Dec 10:00 Paris (corrected on 3 Dec). After the freeze: fixes, README, video (4 min max), `AI_USAGE.md`, form. The public site is deployed before the freeze.
- ENS: Sepolia spike on the morning of Fri 4 Dec; if it fails before noon, ENS is cut.
- Cut order (first cut first): public debate between delegates → executing the allocation → ERC-8004 identity
  → buying the report via x402 → ENS (committed, cut last). **Never cut:** the two testnet votes with receipts, the HCS log, the verifier, the detected divergent vote.
- Video shot scene by scene as soon as the flow works, not on the night of the deadline.
