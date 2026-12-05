# AI usage

Two developers, each working with a Claude Code agent. The product itself also uses a model at runtime: Claude Haiku 5.5 writes each delegate's rationale (decision #6), under a numeric rule that decides the vote.

## Human decisions

Taken by the developers, recorded with their date in [`docs/decisions.md`](docs/decisions.md):
- **Noé (Dev A)**: the idea (AI voting delegates with a public mandate), the demo flow and its "wow" moment, the work split and file ownership, the stack (Foundry, Hedera Agent Kit JS, Node/TypeScript), the HCS message conventions, the delegates' model (Claude Haiku 5.5), the freeze time and the cut order; the business model and the pitch.
- **Noé and Théo**: hosting (Vercel front end, Railway backend, verifier in the browser).
- **Théo (Dev B)**: the interface design of the public site (the vote ring and the red flag for a broken mandate).

The agents proposed options and wrote code and documents; they did not choose between options. Every change reached `main` through a pull request reviewed and merged by a developer.

## Agent workflow

**Dev A (Noé)**: Claude Code.
- Delegated: the contracts and their Foundry tests, testnet bootstrap and demo scripts, the verifier (TDD on the rule replay and the evidence bindings), the Railway backend, the ENS setup on Sepolia, the proof index, the security review, the documentation and its English translation, and the sourced research behind the pitch.
- Reviewed and corrected by Noé: the architecture and the contracts before the build, every pull request, the security findings (Noé chose which to fix), and the facts of the pitch (unverified claims were checked against primary sources or removed).
- Rules the agent worked under: testnet only, keys never displayed or committed, no message, form or submission sent on the team's behalf.

**Dev B (Théo)**: Claude Code. *To be completed by Dev B: tasks delegated (agents, web interface), what was reviewed and corrected.*

## Verification

- **Tests**: 80 unit tests run in CI on every pull request (`npm test`): the mandate rule, the verifier's evidence bindings, the agent's scheduler and recovery, the backend's budget. Foundry tests for the token and the Governor.
- **On testnet**: every demo transaction is listed in [`docs/PROOF.md`](docs/PROOF.md); the curated cases are recomputed from public sources by `node apps/verifier/src/evidence.ts`, and a second implementation of the rule in Python (`scripts/reference_rule.py`) agrees on all of them.
- **Browser**: the public site was opened in a fresh headless browser to check that ENS resolution and the verdicts work without errors.
- **Security review** of keys, signing and transactions before the freeze. It led to the allowed-recipients check (a transfer to an unlisted address makes the delegates abstain), to keeping the proposal's free text away from the model, and to the demo's spending limits.

## Pre-existing work

- Research and feasibility checks of public endpoints (Hedera mirror node, Hedera Agent Kit, the Blocky402 x402 facilitator) were done on 2–3 December; the code starts with the repository's first commit on 3 December 2026.
- The team rules are adapted from the developers' earlier hackathon projects (documents only).
- Third-party code: OpenZeppelin Contracts 5.0.2, AlignUI base components (MIT, copied into `apps/web/components/ui/`), and the libraries listed in each `package.json`.
