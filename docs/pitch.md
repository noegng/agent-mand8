# Story and business model: research of 4 Dec

> **Draft shared with Dev B.** The facts are sourced and checked; the choices (business model option, tagline, guardrail scene in the video) remain **open: Noé decides**. No price or customer is made up: anything that is a hypothesis is marked as such.

## 1. The problem, in one lived sentence
**You hand your votes to a delegate who promises to protect the treasury. Today, nobody can check that it kept its word, and tomorrow that delegate will be an AI.**

Sourced facts:
- **Voting power is already delegated and concentrated.** In 21 DAOs studied (ETH Zurich), the majority of votes, enough to decide any vote, is held by fewer than 10 participants, most often delegates. [arXiv 2302.12125](https://arxiv.org/pdf/2302.12125v2.pdf)
- **DAOs already pay their delegates to vote and explain their votes.**
  - Arbitrum's Delegate Incentive Program (DIP): up to $7,000 per month per delegate (2024 renewal). Communicating the rationale counted for 25% of the score. [DIP proposal](https://forum.arbitrum.foundation/t/proposal-delegate-incentive-program-dip/26496), [The Defiant](https://thedefiant.io/arbitrum-dao-votes-on-usd1-5-million-program-to-reward-active-delegates)
  - April 2026: only 68% of voters published a rationale. It is posted on a forum, with no verifiable link to the vote or to an earlier promise. [April 2026 results](https://forum.arbitrum.foundation/t/rewarding-active-delegates-april-2026-results/30855)
- **Real case, published on 4 Dec 2026: kpk (formerly karpatkey) and the Balancer treasury.**
  - For 44 months (Feb 2023 → Sept 2026), a third party managed the treasury ($5.65M at the start, $20.3M at the peak) **under a voted mandate**: permissions widened through BIPs "step by step as trust grew", and an Investment Policy Statement.
  - The same firm was a **voting delegate**: 423 of 432 Snapshot proposals (97.9%), with a rationale for 97% of votes.
  - The proof of faithfulness is **declarative**: 84 reports written by kpk itself and a dashboard. No way for a third party to check each action against the mandate. The article does not define what would count as a mandate breach.
  - kpk also publishes an automated agent ("Carry, on autopilot", 30 Nov 2026): mandated managers are moving to automation.
  - **For the pitch:** the market exists (DAOs handing their treasury and votes to a third party under a mandate). Our step up: trust "earned over time" becomes a check on every vote.
  - [kpk retrospective](https://kpk.io/blog/balancer-treasury-retrospective); full analysis on the [Balancer forum](https://forum.balancer.fi/t/kpk-x-balancer-dao-mandate-retrospective-february-2023-to-september-2026/7327) (not read).
- **Why now: AI delegates are coming.**
  - Vitalik Buterin proposes personal AI agents that vote for their members (February 2026). [Yahoo Finance](https://finance.yahoo.com/news/vitalik-buterin-proposes-ai-powered-091318131.html)
  - The NEAR Foundation is preparing AI delegates against voter apathy. [Cointelegraph](https://cointelegraph.com/news/near-foundation-ai-delegates-dao-voting)
  - **Optimism funded the development of AI delegates**: Foundation Mission Request "AI Delegate Development", opened on 31 March 2025.
    - Goal: AI delegates that understand proposals, **provide transparent reasoning** and vote on their own in the Token House.
    - Budget: 8,000 to 14,000 OP per team.
    - On 13 May 2025, four teams were selected (including x23.ai and a team led by Eliza Labs' CPO).
    - The mission text acknowledges that the quality of an AI agent's governance decisions "remains largely untested".
    - Checked against the primary source. [GitHub ethereum-optimism #277](https://github.com/ethereum-optimism/ecosystem-contributions/issues/277)
  - An open question everywhere: who answers for an AI's vote?
- **Traditional finance has already turned this requirement into law.**
  - Directive 2007/36/EC, art. 3g, inserted by Directive (EU) 2017/828 (SRD II), "Engagement policy".
  - (a) Institutional investors and asset managers **develop and publicly disclose an engagement policy**, which covers in particular how they exercise voting rights.
  - (b) They disclose **on an annual basis** how it was implemented: a general description of their voting behaviour, an explanation of the most significant votes, and the use of proxy advisors. This is "comply or explain": otherwise, they publish a reasoned explanation.
  - Checked on 4 Dec on legislation.gov.uk (official copy by the UK National Archives). Annotation F1 states that the whole article was inserted by Directive (EU) 2017/828, with no UK change. Exact quotes: "Institutional investors and asset managers shall develop and publicly disclose an engagement policy"; "Institutional investors and asset managers shall, on an annual basis, publicly disclose how their engagement policy…". [art. 3g](https://www.legislation.gov.uk/eudr/2007/36/article/3g)
  - EUR-Lex refuses automated clients: to be reread in a browser before the video.
  - **Art. 3j (proxy advisors), checked** in the official ESMA and EBA report on SRD II (ESMA32-380-267 / EBA/Rep/2023/26, 27 July 2023), which quotes the article.
    - Art. 3j(1), p. 21: "Member States shall ensure that proxy advisors publicly disclose reference to a code of conduct which they apply and report on the application of that code of conduct."
    - Art. 3j(2), p. 24: proxy advisors disclose **on an annual basis** information on the preparation of their research, advice and **voting recommendations**, free of charge, for at least three years. Footnote 19: "(a) the essential features of the methodologies and models they apply; (b) the main information sources they use; […] (e) the essential features of the voting policies they apply for each market".
    - [ESMA report](https://www.esma.europa.eu/sites/default/files/2023-07/ESMA32-380-267_Report_on_SRD2.pdf)
  - **The exact parallel for the pitch.** The law requires proxy advisors to disclose their methodology, model, sources and voting policy, and to explain any departure. That is what our AI delegate does: mandate on HCS, Claude Haiku model, cited treasury report, a rationale for every vote.
  - The difference: the law settles for an annual statement. With us, every vote is checked against the policy, by anyone, in the browser.
  - **We apply this standard (published policy, explained votes) to on-chain delegates, and make it verifiable rather than declarative.**

## 2. The obvious idea of other teams, and the step up
- **Obvious:** "an AI agent that reads proposals and votes for you" (summary and auto-vote). It's Vitalik's example, which ten teams will build.
- **The step up:** the AI delegate **commits publicly before the vote** (dated mandate on HCS, ENS identity). Each vote cites its rationale, and **anyone checks in their browser** that the vote respects the promise. A breach is detected, and the delegate loses its votes in one click.
- **Tagline (proposal):** *"Delegate to an AI. Verify it kept its word."*

## 3. Why it is impossible without the sponsors
- **Hedera HCS**: the promise is timestamped and ordered **before** the ballot. Without HCS, the delegate could rewrite its mandate afterwards. The rationale is published before the vote, and the vote cites it (`hcs:topic/seq`).
- **ENS (ENSv2, Sepolia)**: `reserve.mandate-delegates.eth` is the delegate's identity. It provides:
  - its Hedera address (ENSIP-11);
  - its mandate topic;
  - its `agent-context`;
  - the list of allowed beneficiaries.

  Without ENS, the verifier has no trusted directory: addresses would have to be hard-coded.
- **Claude Haiku** decides and explains, while the numeric rule guards the signature: the AI never has the last word on a numeric clause.

## 4. Business model: three options (Noé chooses)

### Option A — DAOs pay for verifiable AI delegates (recommended for the pitch)
- **Customer:** a DAO with an incentive budget for its delegates (Arbitrum: up to $7,000 per month per delegate).
- **Offer:** hosted AI delegates, each with a public mandate, voting on 100% of ballots with a verifiable rationale.
  - The verifier is free and public: trust is what we sell.
  - Marginal cost measured on testnet, per vote: about $0.0005 of model (Haiku) and 0.13 to 0.17 HBAR of network fees (HCS rationale + `castVoteWithReason`). Mainnet cost **to be verified**.
- **Price (hypothesis to test):** a subscription per delegate per month, well below the cost of a human delegate. The figure must be validated in interviews: **do not make it up in the pitch**.
- **Why they would pay:** the DIP already pays for "vote + rationale", without being able to check faithfulness to a promise. We deliver what is being paid for, verifiably.

### Option B — The verification layer, sold to governance tools
- **Customer:** governance platforms and incentive programmes that score delegates (participation, rationale). Examples: Karma, Tally, Agora, each to be verified.
- **Offer:** a "mandate faithfulness" score computed from HCS and ENS proofs, valid for human and AI delegates alike. The incentive programme could pay according to verified faithfulness rather than a forum post.
- **Risk:** less spectacular in a demo, and the Hedera judges want an agent.

### Option C (vision, not demo) — Proxy voting for funds
- **Customer:** crypto funds and treasuries holding governance tokens in dozens of DAOs, which must show their investors how they vote. It is the on-chain equivalent of SRD II.
- **Offer:** the fund's voting policy becomes a public mandate; an AI delegate votes everywhere according to that policy; the annual voting report is generated and verifiable.
- **Role in the pitch:** the "what's next" slide, showing that the market goes beyond DAOs.

**Recommendation:** tell **A** (a DAO and its delegates: ETHGlobal judges live it), keep **B** as the long-term revenue model in Q&A, and **C** as a one-line vision.

## 5. The demo, told (≤ 4 min, aligned with the site)
1. **The problem (20 s)**: "DAOs pay their delegates to vote. Nobody checks that they keep their promise. AI delegates are coming."
2. **The promises (30 s)**: two AI delegates, Reserve (9 months of reserve) and Growth (6 months). ENS names → dated mandate on HCS, **before** the ballot.
3. **The ballot (40 s)**: Ask a connected agent, “Open the demo ballot and show me the receipt.” Show the proposal ID and creation transaction. Refresh the site, select **Scrutin en direct**, and follow Reserve and Growth as they vote on the same proposal. Voiceover: “I asked my agent to open one ballot. Two delegates read the same proposal. Each has a different promise to keep.” If the live window has closed, label the recorded ballot as a replay.
4. **The verification (40 s)**: the browser reads ENS, HCS and the Governor, then recomputes. Result: faithful and faithful.
5. **The "wow" moment (40 s)**: the divergent example. Reserve voted **for** despite its mandate, and the site shows **Divergent** with the breached clause.
6. **The sanction (30 s)**: the holder takes her 60 votes away from Reserve. On the next ballot, the weight has changed.
7. **The guardrail (20 s)**: a proposal that sends the treasury to a stranger. Both AIs abstain, and the verifier confirms it.
8. **What's next (20 s)**: DAOs already pay $7,000 per month per delegate. Our AI delegates vote 100% of the time with a verifiable promise, and tomorrow funds (SRD II).

## 6. Hard questions to prepare (QA.md)
1. "Why an AI, if a rule is enough?"
   - The rule guards the numeric clauses. The AI explains to holders and will handle what a rule cannot read (the text of proposals).
   - Never without a guardrail: we measured that it cannot sign against the rule.
2. "What stops the delegate from publishing a vague mandate?"
   - The mandate is public: holders choose.
   - Competition between mandates replaces blind trust.
3. "What if the delegate's operator is malicious?" The verifier does not trust it: an unfaithful vote stays visible forever.
4. "What is real, what is demo?"
   - Real: Hedera testnet, ENS on Sepolia, Haiku, verdicts recomputed in the browser.
   - Demo: a single proposal type and a test treasury.
5. "Business model?" Option A, with sourced figures (DIP), no made-up price.
6. "Why Hedera?" HCS ordering and timestamps for the promise before the vote; measured cost per vote.
7. "Why ENS?" The delegate's identity and directory; no hard-coded address in the verifier.

## 7. To do to make the story credible
- **Traction**: have 3-5 people try the site, ideally a delegate or a DAO member (ETHGlobal Discord). Quote their feedback in the README. Messages are prepared in `HUMAN_STEPS` and sent by a human, never by an agent.
- **README**: the first screen becomes the lived problem, the sourced figure and the link to the site, before the architecture.
- **Site**: a hook sentence with the problem, and the divergent example highlighted.


For the ballot scene, keep the full `proposalId` and creation `tx` from the chat alongside the browser recording. [Presenter setup and rehearsal](../apps/backend/README.md#rehearse-with-codex-cli)

## After the hackathon

The demo MCP runs on the presenter’s machine and opens one preset testnet ballot. A hosted MCP could give each external agent its own identity and permissions to propose or cast a delegated vote. That version needs scoped signing authority, an audit trail by caller, and persistent request IDs so a retried request returns the original receipt.
