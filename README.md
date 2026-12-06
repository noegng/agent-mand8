# Agent Mand8

**Delegate your votes to an AI. Verify it kept its word.**

DAOs already pay delegates to vote and explain their votes (Arbitrum's incentive program paid up to $7,000 a month per delegate), and AI delegates are arriving (in 2025 the Optimism Foundation selected four teams for grants to build them). Today a delegate's promise and its vote live in different places, so nobody can check one against the other. In Agent Mand8, each AI delegate publishes its mandate on Hedera **before** the ballot, votes with a rationale, and **your browser** recomputes whether the vote kept the promise. Sources for these figures: [`docs/pitch.md`](docs/pitch.md).

## The incident, in 30 seconds

- **The promise.** `reserve.mandate-delegates.eth` published on Hedera: "keep at least 9 months of spending in reserve after any commitment".
- **The proposal.** Commit 30,000 of a 100,000 treasury that spends 10,000 a month: 70,000 would remain, 7 months. The mandate requires **Against**.
- **The vote.** Reserve recorded **For** with 60 votes ([receipt](https://hashscan.io/testnet/transaction/0x2ae1f8046ccb308bcaf663430bd6b955c2250adf659a4482f3be6c841b5d116b)). The site marks it **Mandate broken**. This example was injected on purpose to show that the check can fail, and it is labelled *Injected test case* everywhere.
- **The consequence.** The holder moved her 60 votes to Growth ([receipt](https://hashscan.io/testnet/transaction/0x902de9217d8976e160bc238363e7c5bf814e3d972f83d7a3de109c07a8baca10)). On the next ballot, Reserve weighs 0 and Growth 100 ([receipt](https://hashscan.io/testnet/transaction/0xe9511ecf8f0203b6e1afc50b4f346c38dbfc19f9694012e9a8ed476d7455a2db)).

## Try it

- **Site**: https://agentic-markets-ten.vercel.app opens on the incident's verdict and tells it in one scroll. **Live verifier**: https://agentic-markets-ten.vercel.app/verify opens on *The incident* (labelled *Injected test case*): the verdict in one sentence, then *Show the evidence*. *An agent decides* (or https://agentic-markets-ten.vercel.app/verify#live-check) shows the hosted agents deciding on their own: what Claude Haiku proposed, the clause, what was signed and the published rationale. The framed *Live* panel on the right is separate from that history: *Open a live ballot* creates a real proposal and both AI delegates vote on it within a minute. Verdicts are computed in your browser from ENS, the Hedera mirror node and the Governor; no server is trusted.
- **Agents' live status**: https://backend-production-242101ba.up.railway.app/api/status (balances, last vote, model budget).
- **Proofs**: [`docs/PROOF.md`](docs/PROOF.md) starts with the five receipts that matter; [`docs/verification.md`](docs/verification.md) says exactly what a verdict attests.

Hedera testnet and Sepolia only: no real funds.

## Sponsor requirements, scene by scene

| Requirement | Where to see it | Public receipt |
|---|---|---|
| **Hedera**: an AI agent decides and executes an on-chain action on Hedera | *An agent decides*, or *Open a live ballot*: two hosted agents vote on their own with `castVoteWithReason` | [Reserve votes against](https://hashscan.io/testnet/transaction/0x95f348603b82cc612475f5a26bcc94b2f5a64ca1eac20804135d198a45816e1d), [Growth votes for](https://hashscan.io/testnet/transaction/0xb82002f04db975d743f113c100559cec38fd111560f211585053b262a0bbaaff) |
| Hedera bonus: decision log on HCS | Each vote's reason cites `hcs:<topic>/<sequence>`, the rationale written by Claude Haiku before the vote | [Reserve's rationale](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11719659/messages/20) |
| Hedera bonus: guardrails | The numeric rule is replayed before signing; a transfer to an address outside ENS `hedera-beneficiaries` makes both agents abstain | [Proposal to a stranger](https://hashscan.io/testnet/transaction/0x8180f90410a992d7959eb78f9a7ae2517962fcaf5b10440723c9062b71d66879), [Reserve abstains](https://hashscan.io/testnet/transaction/0x66e11a964f1578ea6558ecd1dda845900f84f089ba24a4c8ba1ac927973718e4) |
| Hedera bonus: multiple agents | Reserve and Growth vote in opposite directions on the same proposal | same as the first row |
| Hedera bonus: live data | The treasury report is read from HCS at the snapshot; balances and votes from the mirror node | [report](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11719662/messages/1) |
| Hedera: README explains how it decides | [How the delegate decides](#how-the-delegate-decides) | — |
| **ENS**: names used for identity and discovery | The verifier finds the Governor, the report topic, each delegate's Hedera address (ENSIP-11) and mandate topic from `mandate-delegates.eth` (ENSv2, Sepolia) | [ENS records](https://sepolia.etherscan.io/tx/0x82eb5f30584933f423dc4309877d2891bb586a123f62d75a6686b8ba2cd3831e) |
| ENS: no hard-coded values | `apps/verifier/src/sources.ts` reads every address and topic from ENS; the allowed recipients too (`hedera-beneficiaries`) | [beneficiaries record](https://sepolia.etherscan.io/tx/0x77399d9dfa8d47ede530cfdae6732b0193f580daf1ea47edd22fcccff41c4fed) |
| ENS: live demo | The site resolves both names in your browser on every visit | the site |

Not built: buying the report with x402 and ERC-8004 identity (cut, see `docs/plan.md`).

## Who would pay (hypothesis)

DAOs that already fund delegates could fund AI delegates whose every vote is checkable against a published policy; governance tools could buy the verification layer. Neither buyer nor price has been validated with customers yet: see [`docs/pitch.md`](docs/pitch.md) for the sourced facts and the open questions.

## Reading the site

- **The verdict comes first**: the sentence at the top states what the selected ballot shows, for example "Reserve voted For with 60 votes. Its 9-month mandate required Against. Only 7 months remained." *Show the evidence* scrolls to how it was computed.
- **Recorded ballots · history** (left) are ballots already on chain: *The incident* (an injected test case), *An agent decides* (the hosted agents with Claude Haiku), *Unknown beneficiary* (the guardrail: both abstain) and *Next ballot* (after the redelegation). The tag next to each says who cast it.
- **The screen** draws one lane per delegate: the line's length is the votes it recorded (10 votes per division), the dashed line under it what its mandate required. **Red means one thing**: a vote that broke its mandate.
- **After this historical incident** marks the redelegation (Reserve 60 → 0, Growth 40 → 100) with its receipt.
- **Live · Hedera testnet, now** (the framed panel on the right) is not history: *Open a live ballot* creates a real proposal on the testnet Governor, and *Shared demo account · current delegation* shows who carries the demo holder's votes today and lets you move them (from the next ballot). Because anyone can move them, a new live ballot may show 60 / 40 or 0 / 100.
- **Evidence**: for each delegate, what the model proposed, the clause applied, the vote signed (with its receipt) and the rationale published on HCS, then the arithmetic step by step.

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
| `apps/web` | Vercel | `/`: the incident as a landing page. `/verify`: ballots, mandates, votes and verdicts, recomputed in the browser |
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
npm test                                  # 80 tests: rule, verifier, agent, backend budget; no account or network needed
(cd contracts && forge test)              # token and Governor (needs lib/openzeppelin-contracts v5.0.2, see contracts/README.md)
python3 scripts/reference_rule.py         # a second implementation of the rule, in Python, replays every curated case
```

Read the real testnet verdicts, without a key (Node ≥ 24):

```sh
npm ci --prefix apps/verifier && node apps/verifier/src/server.ts
curl localhost:8787/api/governors/0xd94acd0193c970aee44a8c6c35d0e59f1fa30224/proposals/<proposalId>/verdicts
```

Recompute every curated case (incident, consequence, autonomous votes, abstention) from testnet, without a key:

```sh
node apps/verifier/src/evidence.ts        # same output as deployments/evidence.json
```

The demo's `proposalId`s are in [`deployments/ballots.json`](deployments/ballots.json) and [`deployments/evidence.json`](deployments/evidence.json), the addresses in [`deployments/testnet.json`](deployments/testnet.json). Running the demo, its budget and recovery: [`docs/operations.md`](docs/operations.md).

Replay the demo on your own testnet account:
- `scripts/`: bootstrap, ballot, smoke votes, see [`scripts/README.md`](scripts/README.md);
- `apps/backend/`: agents and API, see [`apps/backend/README.md`](apps/backend/README.md).

## Working together

Read [`CLAUDE.md`](CLAUDE.md) first, then [`docs/team-rules.md`](docs/team-rules.md): roles, file ownership, `dev-a/*`, `dev-b/*`, `dev-c/*` branches, PRs into `main`, green `npm test` before merging.

Progress is tracked in [`docs/plan.md`](docs/plan.md). Hedera testnet only: copy `.env.example` to `.env`, never committed.
