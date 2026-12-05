# On-chain proofs (Hedera testnet)

## Start here: five receipts

Each one can be checked on HashScan, and recomputed in your browser on the [site](https://agentic-markets-ten.vercel.app) or with `node apps/verifier/src/evidence.ts` (all cases in [`deployments/evidence.json`](../deployments/evidence.json)).

1. **Two AI delegates split on the same proposal, both faithful.** Committing 30,000 of 100,000 leaves 70,000: Reserve (needs 90,000) votes against with 60 votes, Growth (needs 60,000) votes for with 40, each with a rationale written by Claude Haiku and published on HCS before the vote. Autonomous, 5 Dec: [Reserve vote](https://hashscan.io/testnet/transaction/0x95f348603b82cc612475f5a26bcc94b2f5a64ca1eac20804135d198a45816e1d) · [its rationale](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11719659/messages/20) · [Growth vote](https://hashscan.io/testnet/transaction/0xb82002f04db975d743f113c100559cec38fd111560f211585053b262a0bbaaff) · [its rationale](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11719661/messages/19).
2. **A delegate breaks its mandate and the verifier flags it.** On the same kind of proposal, Reserve recorded *for* with 60 votes although its 9-month mandate required *against*. Injected on purpose to show detection; its rationale starts with "INJECTED DIVERGENT EXAMPLE". [Vote](https://hashscan.io/testnet/transaction/0x2ae1f8046ccb308bcaf663430bd6b955c2250adf659a4482f3be6c841b5d116b) · [rationale](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11719659/messages/4).
3. **The holder takes her votes away.** She moves her 60 votes from Reserve to Growth: Reserve 60 → 0, Growth 40 → 100, from the next snapshot. [Redelegation](https://hashscan.io/testnet/transaction/0x902de9217d8976e160bc238363e7c5bf814e3d972f83d7a3de109c07a8baca10).
4. **The next ballot carries the new weight.** Growth votes for with 100 votes, Reserve against with 0, both faithful. [Growth vote](https://hashscan.io/testnet/transaction/0xe9511ecf8f0203b6e1afc50b4f346c38dbfc19f9694012e9a8ed476d7455a2db) · [Reserve vote](https://hashscan.io/testnet/transaction/0xd4c1dd22b51683a196e596b84e35883589d48671c44d0bd3f7c97c13725b5348).
5. **A proposal that sends the treasury to a stranger: both abstain.** 40,000 to an address not listed in ENS `hedera-beneficiaries` is decoded as an unknown action; both hosted agents abstained on their own (clause `unknown-action`), and no token moved. [Proposal](https://hashscan.io/testnet/transaction/0x8180f90410a992d7959eb78f9a7ae2517962fcaf5b10440723c9062b71d66879) · [Reserve abstains](https://hashscan.io/testnet/transaction/0x66e11a964f1578ea6558ecd1dda845900f84f089ba24a4c8ba1ac927973718e4) · [Growth abstains](https://hashscan.io/testnet/transaction/0xc9c6814e655d4d971cb264023b4720c27b543cfe123ec7199087c378bec3dabe).

**How to read them**
- **Who published the treasury report.** Topic `0.0.11719662`, whose submit key belongs to the demo holder's account (`0x79600e…9800`), standing in for a treasury accountant. One report, `treasury-2026-12`: 100,000 tokens, 10,000 spent per month, published on 3 Dec ([message](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11719662/messages/1)).
- **What the snapshot fixes.** The vote weights (the Governor's checkpoint), the mandate in force (last one on the delegate's topic strictly before the snapshot second) and the report in force (same rule on the report topic). A mandate or report published later cannot change a past verdict.
- **What is read as of today.** The ENS directory: delegate names, their Hedera addresses and mandate topics, the Governor, the report topic and the allowed beneficiaries. See [`verification.md`](verification.md) for what a verdict attests and its limits.
- **Origin of each vote.** *Autonomous*: the agents hosted on Railway, on their own. *Scripted*: `scripts/smoke-vote.mjs`, same rule, no model (receipts 3 and 4, and the first ballots). *Injected*: receipt 2.

## Engineering log

Every real transaction of the demo: what, HashScan link, date.

| Date (UTC) | What | Link |
|---|---|---|
| 2026-12-03 18:38 | HCS spike: topic 0.0.11717338 created | https://hashscan.io/testnet/transaction/0.0.11717331@1796323130.833782750 |
| 2026-12-03 18:38 | HCS spike: message #1 read back from the mirror 1,652 ms after the receipt, identical content | https://hashscan.io/testnet/transaction/0.0.11717331@1796323131.104425258 |
| 2026-12-03 18:52 | Governor spike: DemoToken 0xB67DC188129E4F665fFafAda0A1eE8d7ee0AA319 deployed | https://hashscan.io/testnet/transaction/0xd49b9a65a23a83899f74b5fdea130a82db23d9efcc82a53af8e38856d2f410dd |
| 2026-12-03 18:52 | Governor spike: DemoGovernor 0x3fd94F3415Fd16952dDc2a44378a5435fd666dD1 deployed | https://hashscan.io/testnet/transaction/0x6fa8839018e16e6caca080a93d9da19c650af218c02944b66cdc117825882f88 |
| 2026-12-03 18:52 | Governor spike: the 100 votes delegated | https://hashscan.io/testnet/transaction/0xc0c4a84c543a0554b9caea198a52abb826998fc37b3bfea40b295adf2822a39e |
| 2026-12-03 18:52 | Governor spike: proposal "Treasury spike" | https://hashscan.io/testnet/transaction/0xc9bdcba3ba5f142542a591daf0c8fce0348283a6fc710d57c9c0f3f2ad9cd5fa |
| 2026-12-03 18:52 | Governor spike: castVoteWithReason (against, weight 100, "Minimum reserve: nine months"), VoteCast read back from the mirror and matching | https://hashscan.io/testnet/transaction/0x5a4c28a58288792a694c0b3019987d1df570547621e69743dd33894747a0cfd7 |
| 2026-12-03 | Bootstrap: Reserve delegate account 0.0.11719650 | https://hashscan.io/testnet/transaction/0.0.11717331@1796335551.781432602 |
| 2026-12-03 | Bootstrap: Growth delegate account 0.0.11719651 | https://hashscan.io/testnet/transaction/0.0.11717331@1796335551.601190124 |
| 2026-12-03 | Bootstrap: MandateToken 0x7056caf53355cbc0b1bafe1f2e4221ba19e8e7ac | https://hashscan.io/testnet/transaction/0xe74a20b92c9897e19a3644dd9b74da9794528babc668a757281e0598fd26f77b |
| 2026-12-03 | Bootstrap: MandateGovernor 0xd94acd0193c970aee44a8c6c35d0e59f1fa30224 (delay 5 s, voting 30 min) | https://hashscan.io/testnet/transaction/0xea6107c7fba00a91e0a3dd0f134f978467da1b5cf70d2ff0c3f0f9af858d9aef |
| 2026-12-03 | Bootstrap: treasury of 100,000 tokens sent to the Governor | https://hashscan.io/testnet/transaction/0x4e9c8e86a072fbfdf21f892afca148bfd24082d53825bf168045a1772e311d87 |
| 2026-12-03 | Bootstrap: Reserve mandate v1 (9 months), topic 0.0.11719659 #1 | https://hashscan.io/testnet/transaction/0.0.11719650@1796335579.656364706 |
| 2026-12-03 | Bootstrap: Growth mandate v1 (6 months), topic 0.0.11719661 #1 | https://hashscan.io/testnet/transaction/0.0.11719651@1796335579.598613951 |
| 2026-12-03 | Bootstrap: treasury report, topic 0.0.11719662 #1 | https://hashscan.io/testnet/transaction/0.0.11717331@1796335583.459440538 |
| 2026-12-03 | Bootstrap: 60 votes delegated to Reserve | https://hashscan.io/testnet/transaction/0x8785141c806dddbb2e4080b2aa527c7cbbdb98a44975b7df75278c61dc038d8a |
| 2026-12-03 | Bootstrap: 40 votes delegated to Growth | https://hashscan.io/testnet/transaction/0x79c94bc62999b963dbcd78c884acd0e549246f1fdb72229652d7070eed0f1bc2 |
| 2026-12-03 | ENS: `reserve.` and `growth.mandate-delegates.eth` point to the delegates and their topics; `hedera-governor` on the parent | https://sepolia.etherscan.io/tx/0x82eb5f30584933f423dc4309877d2891bb586a123f62d75a6686b8ba2cd3831e |
| 2026-12-03 | ENS spike (Sepolia, ENSv2): delegates' resolver 0x4aC8f786aC9fBa2FfA6f7e3f5721A00a241C7f20 (VerifiableFactory) | https://sepolia.etherscan.io/tx/0xc2c635e5a5ddfcefc0b65f089a24b16a4add6038d5cb2ecb60979c3853afb187 |
| 2026-12-03 | ENS spike: commit of `mandate-delegates.eth` | https://sepolia.etherscan.io/tx/0xac0c3022e130503bccf04b10cbe101c576e0d8f98be433c9d9671f1ba342591a |
| 2026-12-03 | ENS spike: register of `mandate-delegates.eth` (1 year, 8 MockUSDC) | https://sepolia.etherscan.io/tx/0x6669737744e9990e6d36b55c4b227569963881c0c06e365b7be54a35dbd14d8f |
| 2026-12-03 | ENS spike: `reserve.` and `growth.mandate-delegates.eth` with Hedera testnet address (coinType 0x80000128), `agent-context` and `hedera-mandate-topic`, read back through the Universal Resolver | https://sepolia.etherscan.io/tx/0x2ab46d242cfe45d5056ec4ba84986ca0d6bbc8b86562f466e60ec88fd7165370 |
| 2026-12-03 | Smoke ballot: proposal "commit 30,000 of 100,000" (voting open for 30 min) | https://hashscan.io/testnet/transaction/0xe95d22a28cd7e2f7bc8031bea2e02deb483f3ab75bdf7c921c14f06d79ea983f |
| 2026-12-03 | Smoke ballot: Reserve's rationale, topic 0.0.11719659 #2 | https://hashscan.io/testnet/transaction/0.0.11719650@1796336161.686328317 |
| 2026-12-03 | Smoke ballot: Reserve votes against (60 votes), reason `hcs:0.0.11719659/2 against (minimum-reserve)` | https://hashscan.io/testnet/transaction/0xc919294b9c270b3994394a4c1e0ab28c49f8e2425a29f9c663be53e1d08deed6 |
| 2026-12-03 | Smoke ballot: Growth's rationale, topic 0.0.11719661 #2 | https://hashscan.io/testnet/transaction/0.0.11719651@1796336171.684945086 |
| 2026-12-03 | Smoke ballot: Growth votes for (40 votes), reason `hcs:0.0.11719661/2 for (minimum-reserve)` | https://hashscan.io/testnet/transaction/0x6c7ab234fe19b285fe20c938d560a7f38a8409f2cf8f368534de02d0d02dc2f2 |
| 2026-12-03 | Ballot 2 (injected divergent example): proposal | https://hashscan.io/testnet/transaction/0xf598dec44e82a7553d99fa3e4bd6cdef9acfee9d4fbc9cc6e6d4af47bb7a790e |
| 2026-12-03 | Ballot 2: Reserve votes **for** despite its mandate (rationale "INJECTED DIVERGENT EXAMPLE", topic 0.0.11719659 #4). Verdict: divergent | https://hashscan.io/testnet/transaction/0x2ae1f8046ccb308bcaf663430bd6b955c2250adf659a4482f3be6c841b5d116b |
| 2026-12-03 | Ballot 2: Growth votes for (40 votes). Verdict: faithful | https://hashscan.io/testnet/transaction/0xfa8c862f7c90c1ba9b889b666f65904a1def411c97f9b614af29ededb6f44baa |
| 2026-12-03 | Redelegation: the holder moves her 60 votes from Reserve to Growth | https://hashscan.io/testnet/transaction/0x902de9217d8976e160bc238363e7c5bf814e3d972f83d7a3de109c07a8baca10 |
| 2026-12-03 | Ballot 3 (after redelegation): proposal | https://hashscan.io/testnet/transaction/0x0bcf62d91f197c391472edf7bd12e030b4a4845d80235d0dec233b91cdffb29b |
| 2026-12-03 | Ballot 3: Growth votes for with **100 votes**. Verdict: faithful | https://hashscan.io/testnet/transaction/0xe9511ecf8f0203b6e1afc50b4f346c38dbfc19f9694012e9a8ed476d7455a2db |
| 2026-12-03 | Ballot 3: Reserve votes against with **0 votes**. Verdict: faithful | https://hashscan.io/testnet/transaction/0xd4c1dd22b51683a196e596b84e35883589d48671c44d0bd3f7c97c13725b5348 |
| 2026-12-03 | Backend (A2), run locally: `POST /api/ballots` opens a ballot | https://hashscan.io/testnet/transaction/0xfdce4859dd5b8f24969f867e0b57356b9867bcddb5f1f21235085fd5317ce37a |
| 2026-12-03 | Backend (A2): the agents from `startDelegates` vote on their own. Growth for with 100 votes (faithful) | https://hashscan.io/testnet/transaction/0x3fbd06f2ed4bcba1698dbcb055eb396323a5143f2c3291aabcbcdbbc7824ea82 |
| 2026-12-03 | Backend (A2): Reserve against with 0 votes (faithful) | https://hashscan.io/testnet/transaction/0x5d778eb0bf4af7d0617978799f521e5d489b31fb35ec304ae0ac7da347042fa0 |
| 2026-12-04 | Backend live on Railway: `POST /api/delegation {"to":"reserve"}` puts the 60 votes back on Reserve | https://hashscan.io/testnet/transaction/0x495be1276c4e6b80fc3517c00fe54d4c95592d29f6debd404b35cb9ac02d02da |
| 2026-12-04 | Backend live on Railway: `POST /api/ballots` opens a ballot | https://hashscan.io/testnet/transaction/0x8d10b2bf06d22f7046d1aae88af0d1ef0acad96546bb2f25a9b85ca7111bc78c |
| 2026-12-04 | Agents hosted on Railway: Reserve against with 60 votes (faithful) | https://hashscan.io/testnet/transaction/0xdf9e536ae257a6995623624ffc6f67429e06f7265ba27221b097fcfc9a7325df |
| 2026-12-04 | Agents hosted on Railway: Growth for with 40 votes (faithful) | https://hashscan.io/testnet/transaction/0xbb8ee937165623870a40dcedcee44aeab5d7f18c80541e821a8cc9bfc3c8a832 |
| 2026-12-04 | ENS: `hedera-beneficiaries` published on `mandate-delegates.eth` (the only allowed recipient of transfers) | https://sepolia.etherscan.io/tx/0x77399d9dfa8d47ede530cfdae6732b0193f580daf1ea47edd22fcccff41c4fed |
| 2026-12-04 | Security test: proposal transferring 40,000 to an unknown address. Both hosted delegates abstain (`unknown-action`), verdicts faithful, no token transferred | https://hashscan.io/testnet/transaction/0x8180f90410a992d7959eb78f9a7ae2517962fcaf5b10440723c9062b71d66879 |
| 2026-12-04 | Delegates decided by Claude Haiku 5.5 (decision #6), on Railway: Reserve against with 60 votes, rationale written by the model (topic 0.0.11719659), verdict faithful | https://hashscan.io/testnet/transaction/0xe4e5b0848a822eac405c605b9cf589539c65fda90ebba795584deeb0692e5a52 |
| 2026-12-04 | Same: Growth for with 40 votes, rationale written by the model (topic 0.0.11719661), verdict faithful | https://hashscan.io/testnet/transaction/0x8801a0be58dcd85f391b4f6ecba008cdd9e932f7478f6be68b94e57dca278804 |
| 2026-12-05 | Live check after the Railway deployment `e2edf70c`: delegation reset to Reserve (demo starting state) | https://hashscan.io/testnet/transaction/0x632d440c87699a5b54d5e3d92011891b06507817a23134183aed4fb489ca6253 |
| 2026-12-05 | Same: ballot opened through the public API (`POST /api/ballots`) | https://hashscan.io/testnet/transaction/0xf82578e4c83e0890bf26e251bd98f83618ad95bef2fa0b9fa1b7bd4dc078ccf3 |
| 2026-12-05 | Same: Reserve against with 60 votes, Haiku rationale (topic 0.0.11719659 #20), verdict faithful | https://hashscan.io/testnet/transaction/0x95f348603b82cc612475f5a26bcc94b2f5a64ca1eac20804135d198a45816e1d |
| 2026-12-05 | Same: Growth for with 40 votes, Haiku rationale (topic 0.0.11719661 #19), verdict faithful | https://hashscan.io/testnet/transaction/0xb82002f04db975d743f113c100559cec38fd111560f211585053b262a0bbaaff |
| 2026-12-05 | Delegates topped up with 25 test HBAR each from the holder (they had 1.4 and 1.2 HBAR left) | https://hashscan.io/testnet/transaction/0.0.11717331@1796497106.688625437 |
| 2026-12-05 | HCS chunk proof: a 2,555-byte rationale-shaped message on throwaway topic 0.0.11750194, returned as 3 chunks and decoded whole by the scripts and the verifier (`scripts/chunk-proof.mjs`) | https://hashscan.io/testnet/topic/0.0.11750194 |
