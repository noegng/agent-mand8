# Design decisions

For each question: what was decided, why, and what came out of it. See also `../AI_USAGE.md`.

## Session 0: working rules (Thu 3 Dec)

| # | Question | Decision | Output |
|---|---|---|---|
| 1 | Idea | **AI voting delegates with a public mandate** (Noé's choice, 3 Dec, after the feasibility spikes). Provisional pitch | `spec.md`, `demo-flow.md` |
| 2 | Team rules | Carried over from Coherence / VeriPress: file ownership, `dev-*/*` branches, PRs, sync points, targeted TDD | `team-rules.md` |
| 3 | ETHGlobal track | Start from Scratch (Continuity: final, track-specific prizes) | `brief.md` |
| 4 | Work split | Approved by Noé (3 Dec) as in `team-rules.md` §1. ENS goes to Dev A and moves to Dev C if one is recruited | `team-rules.md` §1-2 |
| 5 | Stack | Foundry for the token and the Governor (spike already proven on testnet). Hedera Agent Kit JS for the AI delegates (HCS, scheduled transactions), Node/TypeScript for the verifier and the scripts. Noé's choice, 3 Dec | `spikes/a-governor/` |
| 6 | Delegates' model | **Claude Haiku 5.5 (`claude-haiku-5-5`), Anthropic API**, chosen by Noé on 4 Dec (about $0.0005 per vote; €2 of credit covers about 2,000 ballots). The model reads the mandate, the proposal and the report, then decides and writes the rationale (≤ 500 bytes). The numeric rule in `packages/mandate` is replayed before signing and wins in case of disagreement. Key only on Railway (`ANTHROPIC_API_KEY`, `AM_MODEL`), never in the browser or in git. Without a key, or if the API fails: fallback to `RuleModel`, and the delegate still votes | `interfaces.md` |
| 7 | Proof conventions | SHA-256 JCS. Mandate published strictly before the snapshot second. Report valid for 30 days, authenticated by the submit key of its HCS topic | `interfaces.md` |
| 8 | ENS | Committed as second prize: the delegates' ENS names are part of the demo flow. Owned by Dev A | `demo-flow.md`, `spec.md` |
| 9 | Freeze | ~~Wednesday 9 Dec, 21:00~~ **Sunday 6 Dec, 10:00 Paris time**. Corrected on the evening of 3 Dec: the opening ceremony sets the submission on Sun 6 Dec at 18:00 Paris | `team-rules.md` §7, `brief.md` |
| 10 | Judging mode | Finalist + partner prizes. Requires a deployed site and attendance at the call on Mon 7 Dec, 18:00 Paris | `brief.md` |
| 11 | ENS | Kept, cut last. ENS spike on Sepolia on the morning of Fri 4 Dec; if it fails before noon, ENS is cut | `team-rules.md` §7 |
| 12 | Hosting | **Front end on Vercel** (Dev B) and **backend on Railway** (Dev A): the agents and the route that opens a ballot run there continuously, with the test keys. **The verifier runs in the browser**: it reads ENS, HCS and the mirror node (CORS open, checked on 4 Dec). The site therefore shows verdicts even if Railway goes down. Noé and Théo's choice, 4 Dec | `team-rules.md` §1-2, `interfaces.md`, `plan.md` |
