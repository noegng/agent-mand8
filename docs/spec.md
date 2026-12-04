# Mandated voting delegates

Proposed scope for the hackathon. Main target: Hedera Smartest DeFi Agent.

## Flow and responsibilities

1. Each delegate publishes its address, its versioned mandate and an abstention rule on HCS. Its ENS name resolves to that address and points to the topic of its mandates. The holder calls delegate on the ERC20Votes token before the Governor's snapshot.
2. The service detects ProposalCreated on the configured Governor. The MVP recognises a single treasury action, a commitment of test tokens. It decodes the target and the amount from the calldata.
3. Each agent matches the action against its mandate and the dated treasury report. The model explains the trade-off and cites the evidence used. A rule checks the numeric limits before signing. An unknown target, a missing source or a stale report lead to a reasoned abstention.
4. The delegate publishes its rationale and the reference to its mandate on HCS, then calls castVoteWithReason. On restart, check hasVoted and look for the receipt before any new attempt.
5. The verifier reads VoteCast, the mandate in force at the snapshot and the referenced report. It recomputes the expected result and shows vote, weight, clause and verdict. Missing evidence gives "verification pending".
6. The human can change delegate. The current ballot keeps the snapshot weights. The interface shows that the change takes effect at the next snapshot.

## Demo criteria

Two delegates, each holding votes, vote in opposite directions on the same proposal. Each verdict links to the mandate, the report and the receipt. A divergent example is detected. A second ballot shows the effect of the delegation change. Funds and tokens are test-only.

## Proposed build order

First connect a local Governor to the mandate reader and to the votes. Then move this loop to Hedera testnet and check the receipts, then connect HCS and the model. Add buying the report via x402 if the voting loop is reproducible. ERC-8004 identity, public debate and executing the allocation come after. Freeze: Sunday 6 Dec, 10:00 Paris time. Submission the same day at 18:00. The demo must run on a public site.
