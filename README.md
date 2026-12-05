# Agent Mand8

AI delegates vote on treasury proposals according to a public mandate. Any token holder can check their delegate's vote before trusting it again. Built for ETHGlobal Agentic Markets.

- **Site**: https://agentic-markets-ten.vercel.app. Verdicts are computed in the visitor's browser, from public sources (ENS, Hedera mirror node, Governor).
- **Backend**: https://backend-production-242101ba.up.railway.app/api/status. The agents run there continuously.
- **Proofs**: [`docs/PROOF.md`](docs/PROOF.md) lists every transaction of the demo with its HashScan or Etherscan link.

Hedera testnet and Sepolia only: no real funds.

## Reading the site

- **The ring** shows where the votes went: blue for For, amber for Against. The dashed inner ring shows, under each delegate's votes, what that delegate's mandate required. When every vote is faithful, the two rings match.
- **Red means one thing**: a vote that broke its mandate. A red scan sweeps the ring over that delegate's votes, its trail in the colour the mandate required. The readout of the side it voted for gives the off-mandate weight and its share of that side. The caption names the delegate, its weight and the expected vote, and its row is marked "Broke its mandate". *Divergent example* is a vote forced on purpose to show that the check can fail.
- **Open a ballot** creates a real proposal on the testnet Governor; both AI delegates vote on their own within a minute and the ring fills as their votes are confirmed.
- **Choose who carries the votes** moves the demo holder's votes to the other delegate; it applies from the next ballot.

## Architecture

```
 Sepolia (ENS)                           Hedera testnet
 mandate-delegates.eth                   ┌──────────────────────────────────────────┐
  ├ hedera-governor ───────────────────▶ │ MandateGovernor (OZ 5, timestamp clock)   │
  ├ hedera-report-topic ─────────────┐   │  ▲ castVoteWithReason                     │
  ├ reserve.  → Hedera address       │   │  │ "hcs:<topic>/<seq> <vote> (<clause>)"  │
  │            + hedera-mandate-topic│   │ HCS: 1 topic per delegate (mandate,       │
  └ growth.   → same                 └─▶ │      rationales) + 1 report topic         │
                                         └──────────────▲───────────────┬────────────┘
                                                        │ signs         │ mirror node
   Railway: apps/backend ──────────────────────────────┘               │ (read only)
    ├ startDelegates (apps/agent): 2 delegates, 1 pass / 10 s          │
    └ POST /api/ballots · POST /api/delegation · GET /api/status       │
                                                                        ▼
   Vercel: apps/web ── verifier in the browser (apps/verifier/src/browser.ts)
                        ENS → delegates; HCS + Governor → evidence; verify() → verdict
```

| Component | Where | Role |
|---|---|---|
| `contracts/` | Hedera testnet | `MandateToken` (ERC20Votes) and `MandateGovernor`: 100 votes, a treasury of 100,000 tokens |
| `packages/mandate` | shared | Pure rule: mandate + proposal + report → expected vote. The same function is used by the agent before signing and by the verifier afterwards |
| `apps/agent` | Railway | The delegate: reads its mandate and the report on HCS, decides, publishes its rationale on HCS, then votes citing it |
| `apps/backend` | Railway | Runs the agents; opens a ballot and moves the delegation for the demo. Keys stay here |
| `apps/verifier` | browser | Recomputes every verdict without trusting the backend: *faithful*, *divergent* or *pending* (missing evidence) |
| `apps/web` | Vercel | Ballots, mandates, votes and verdicts |
| ENS (Sepolia, ENSv2) | `mandate-delegates.eth` | Directory: the Governor, the report topic, and for each delegate its Hedera address (ENSIP-11) and mandate topic |

## How the delegate decides

Each delegate publishes its **mandate** on its HCS topic, for example "keep at least 9 months of spending in reserve". The mandate in force is the last one published strictly before the ballot's snapshot.

The same goes for the **treasury report** (topic `0.0.11719662`): only a report published before the snapshot and less than 30 days old counts. The demo report states 100,000 tokens in the treasury and 10,000 of spending per month.

For a proposal to "commit 30,000", 70,000 would remain:

| Delegate | Mandate | Threshold | Vote |
|---|---|---|---|
| `reserve.mandate-delegates.eth` | 9 months | 90,000 | **against** (70,000 < 90,000) |
| `growth.mandate-delegates.eth` | 6 months | 60,000 | **for** (70,000 ≥ 60,000) |

The delegate abstains, citing the clause, if the action is not recognised, if there is no report, if the report is too old or dated after the snapshot, or if the report covers another asset.

**Model**: Claude Haiku 5.5 reads the mandate, the proposal and the report, then decides and writes the rationale. The proposal's free-text description is never sent to the model.

**Guardrail**: the rule is replayed before signing, and the delegate never votes against it. If the model disagrees with the rule, the rule's vote is signed. What the delegate publishes always follows the same order:
1. its rationale on HCS (mandate, report, vote, explanation);
2. its vote with `castVoteWithReason`, whose reason cites that rationale (`hcs:<topic>/<sequence>`).

**Allowed recipients**: a transfer from the treasury to an address not listed in the ENS record `hedera-beneficiaries` makes both delegates abstain, whatever the amount.

On restart, the delegate resumes open ballots without voting twice (`hasVoted`) or republishing a rationale.

**Verification**: the verifier reads the same evidence from public sources (ENS, HCS, mirror node) and replays the same rule. It compares the result with the vote recorded on the Governor. A vote that contradicts the mandate is marked *divergent*. The demo contains one, injected on purpose (ballot 2 in `deployments/ballots.json`).

## Getting started

```sh
npm test                                  # 62 tests: rule, verifier, agent; no account or network needed
```

Read the real testnet verdicts, without a key (Node ≥ 24):

```sh
npm ci --prefix apps/verifier && node apps/verifier/src/server.ts
curl localhost:8787/api/governors/0xd94acd0193c970aee44a8c6c35d0e59f1fa30224/proposals/<proposalId>/verdicts
```

The demo's `proposalId`s are in [`deployments/ballots.json`](deployments/ballots.json), the addresses in [`deployments/testnet.json`](deployments/testnet.json).

Replay the demo on your own testnet account:
- `scripts/`: bootstrap, ballot, smoke votes, see [`scripts/README.md`](scripts/README.md);
- `apps/backend/`: agents and API, see [`apps/backend/README.md`](apps/backend/README.md).

## Working together

Read [`CLAUDE.md`](CLAUDE.md) first, then [`docs/team-rules.md`](docs/team-rules.md): roles, file ownership, `dev-a/*`, `dev-b/*`, `dev-c/*` branches, PRs into `main`, green `npm test` before merging.

Progress is tracked in [`docs/plan.md`](docs/plan.md). Hedera testnet only: copy `.env.example` to `.env`, never committed.
