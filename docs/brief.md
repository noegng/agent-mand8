# Brief — ETHGlobal Agentic Markets

> Summary for the team (research of 2 Dec 2026). Any unverified information is marked "to be verified".

## Format
| | |
|---|---|
| Dates | 3 Dec 2026 → **submission Sun 6 Dec 12:00 ET (18:00 Paris)**, online, asynchronous. Finalist call Mon 7 Dec 12:00 ET (18:00 Paris). Source: opening ceremony (https://www.youtube.com/live/Yyd6BGh3c-E), to be confirmed on the dashboard |
| Team | 1 to 5 people; up to 3 sponsor SDKs (to be verified) |
| ETHGlobal track | **Start from Scratch** (Continuity ruled out: final, its own prizes) |
| Deliverables | Public repo, README, **video of 4 min max (ETHGlobal rule, stricter than Hedera's 5 min)**, explanation of AI usage and plan files in the repo; live demo for ENS |
| Judging mode | **Finalist + partner prizes** (Noé's choice, 3 Dec). To be a finalist: start from scratch, auditable repo (PRs, branches, small commits), **a deployed site that anyone can try without help**, attendance at the Monday Zoom call |
| Mentor feedback | Fri 4 Dec 13:00-15:00 ET (19:00-21:00 Paris), Zoom |
| Overall rubric, judges | Not published. Finalist round 1: "interesting, unique, polished" ideas, with a demo or live site. Partner prizes: judged on the description, the code, the video and the demo, hence a very detailed description |

## Target prizes
| Prize | Amount | Qualification | Bonus points |
|---|---|---|---|
| **Finalist** (top 10) | 250 USDC/person for 1-2; **1,000 USDC/person for 3-5** | — | — |
| **Hedera — Smartest DeFi Agent** (main) | $7k (4/2/1) | AI agent that decides and executes ≥ 1 on-chain action on Hedera (testnet ok); README (setup, architecture, **how it decides**); video ≤ 5 min (4 min for ETHGlobal) | Live data; guardrails / human approval; **decision log on HCS**; multiple agents; data paid with x402; ERC-8004 / HCS-14 identity |
| ENS — AI Agents × ENSv2 (second, to be decided) | $5k | ENS useful for identity / discovery; names that resolve; no hard-coded values; **live demo** | Mainnet |

"Judged on how smart and useful, not how much it makes." Rule from our lessons: one main track + at most one more.

## Hedera primitives used
- **HCS** (Consensus Service): ordered, timestamped messages; mandates and rationales published before the vote.
- **Hedera EVM**: ERC20Votes + Governor (OpenZeppelin), `castVoteWithReason`, `VoteCast` events.
- Public testnet **mirror node**, no key; HashScan links for the proofs.
- x402 via the Blocky402 facilitator (advertises `hedera:testnet`), scheduled transactions (native human approval).

## Proven facts (spikes, 2-3 Dec)
- Testnet mirror node readable without a key; Hedera Agent Kit JS 3.8.2 (HCS, schedule, plugins).
- Blocky402 responds and advertises `hedera:testnet`.
- `spikes/mandate.mjs`: the mandate rule gives the two expected votes and detects a divergent vote.
- To be verified: HCS write + mirror node delay; OpenZeppelin Governor deployed on Hedera testnet; ENSv2 Sepolia.
