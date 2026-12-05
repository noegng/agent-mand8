# What a verdict attests

The verifier (`apps/verifier`) runs in the visitor's browser. It reads public sources only, recomputes the vote each mandate requires, and compares it with the vote recorded on the Governor. It trusts neither the backend nor the delegate's own rationale.

## A faithful verdict, precisely

`faithful` on a ballot for a delegate means all of the following were checked:

1. **Identity.** The delegate is the address that its ENS name (`reserve.mandate-delegates.eth`, `growth.…`) resolves to for Hedera testnet (ENSIP-11 coinType `0x80000128`), and its mandate topic is the one that name publishes (`hedera-mandate-topic`).
2. **Recorded vote.** A `VoteCast` event emitted by the Governor that ENS publishes (`hedera-governor`), from that address, for this proposal ID. Its support and weight are read from the event; the weight is the one the Governor froze at the snapshot.
3. **Mandate in force.** The delegate's last mandate published on its own topic strictly before the snapshot second (HCS consensus time). Only the delegate's key can write to that topic. A mandate published during the snapshot second or later does not count.
4. **Report in force.** The last treasury report published on the report topic (`hedera-report-topic`) strictly before the snapshot second, chosen by the verifier, not taken from the delegate's citation. Its `asOf` is its consensus second. Only the report source's key can write to that topic.
5. **Proposal.** Decoded from the Governor's `ProposalCreated` event: a single `transfer(recipient, amount)` on the treasury token, to a recipient listed in ENS `hedera-beneficiaries`. Anything else is decoded as an unknown action.
6. **Rule.** `packages/mandate` (`expectedVote`) applied to the mandate, proposal and report above gives the expected vote, and it equals the recorded vote.
7. **Rationale.** The vote's on-chain reason cites `hcs:<topic>/<sequence>`; that message is on the delegate's own topic and describes this vote: same Governor, proposal, delegate and vote.

`divergent` means 1–5 and 7 hold, but the recorded vote differs from the expected one. `pending` means a piece is missing or does not match, and lists it: `vote`, `mandate` or `rationale`.

### What it does not attest

- **That the report is true.** It attests that the report was published by the key that controls the report topic, before the snapshot. In this demo that key belongs to the demo holder's account (`0x79600e…9800`), standing in for a treasury accountant or oracle.
- **That the rationale's wording is correct.** The explanation is the model's text. The verdict depends only on the recorded vote; the rationale must exist and describe the same vote, but its figures are not parsed.
- **That the mandate is sensible.** Holders choose delegates by reading their mandates.
- **Historical directory state.** ENS records are read as they are now (see "Current-record lookups" below).

### Bindings checked, and where (A4 review)

| Link | Checked by | Mismatch gives |
|---|---|---|
| Vote ↔ proposal and Governor | `readVote` filters by Governor and proposal ID; `verify` checks them again | `pending: vote` |
| Vote ↔ delegate address | `readVote` filters `VoteCast.voter` = ENS address | not found: `pending: vote` |
| Reason ↔ rationale message | `verify` (`cites`): same topic and sequence | `pending: rationale` |
| Rationale ↔ delegate's own topic | `gatherEvidence`: cited topic must be the ENS mandate topic | `pending: rationale` |
| Rationale ↔ this vote (Governor, proposal, delegate, vote) | `verify` (`describes`) | `pending: rationale` |
| Mandate ↔ delegate | `gatherEvidence`: `mandate.delegate` = ENS address, on the delegate's topic | ignored |
| Mandate ↔ snapshot | `mandateAtSnapshot`: last strictly before the snapshot second | none: `pending: mandate` |
| Report ↔ snapshot and source | `reportAtSnapshot`: last on the report topic strictly before the snapshot second | none: the rule abstains (`missing-report`) |
| Report age, asset, costs | `expectedVote`: ≤ 30 days, same asset as the proposal, positive costs | expected vote becomes an abstention |
| Recipient ↔ allowed beneficiaries | `readProposal`: recipient in ENS `hedera-beneficiaries` | unknown action: expected abstention |

The rationale's own citations of a mandate and a report are **not** used to judge: the verifier picks both itself. A delegate that cites an old report, or none, to escape a constraint is judged with the report in force, and comes out divergent. Regression tests: `apps/verifier/test/bindings.test.ts` (missing or inconsistent evidence, report expiry at exactly 30 days and one second more, snapshot-second boundaries).

## Where each displayed value comes from

| On screen | Source | Lookup |
|---|---|---|
| Delegate name and address | ENS subname, address record for coinType `0x80000128` | current record |
| Mandate topic | ENS text `hedera-mandate-topic` | current record |
| Threshold ("9 months") | `minimumMonths` of the mandate in force at the snapshot (HCS) | as of the snapshot |
| Treasury, monthly costs | Report in force at the snapshot (HCS report topic) | as of the snapshot |
| Commitment ("30,000") | `ProposalCreated` calldata | as of the proposal |
| Votes and weights | `VoteCast` events | as recorded |
| Required reserve, remaining months | Computed: months × monthly costs; (treasury − commitment) / monthly costs | computed |
| Governor, report topic, allowed beneficiaries | ENS text records on `mandate-delegates.eth` | current record |

## Directory API for the web app (A3)

```ts
import { loadDirectory, loadVerdicts, loadMandates, SourceUnavailable, DirectoryIncomplete } from "apps/verifier/src/browser.ts";
```

`loadDirectory()` resolves `mandate-delegates.eth` on Sepolia (two public RPCs that accept browser requests: publicnode, then Tenderly as a fallback). Result on 5 Dec 2026:

```json
{
  "parent": "mandate-delegates.eth",
  "governor": "0xd94acd0193c970aee44a8c6c35d0e59f1fa30224",
  "reportTopic": "0.0.11719662",
  "beneficiaries": ["0x9dbffbbac8a3456815dfff9833ff39888469e474"],
  "delegates": [
    { "ens": "reserve.mandate-delegates.eth", "address": "0xbbc4dcab2b43fe27f6f6b0e4636d4f2f1002b71a", "topic": "0.0.11719659" },
    { "ens": "growth.mandate-delegates.eth", "address": "0x3767efb4c688734db74451842bc8893b417bc622", "topic": "0.0.11719661" }
  ]
}
```

Errors are recoverable and say what failed:
- `SourceUnavailable`: ENS or the mirror node could not be reached. Offer a retry and the historical replay.
- `DirectoryIncomplete` (a `SourceUnavailable`): ENS answered but a record is missing; `missing` names it, for example `reserve.mandate-delegates.eth address or hedera-mandate-topic`.
- Failed lookups are not cached; a successful directory is cached for one minute.

Checked on 5 Dec: the public site resolves both names, topics and the Governor in a fresh headless browser with no console error; with the first RPC unreachable the fallback answers in about 0.5 s; an unknown parent name gives `DirectoryIncomplete` listing all four missing records.

Curated cases with every link: [`deployments/evidence.json`](../deployments/evidence.json), regenerated with `node apps/verifier/src/evidence.ts --write`.

## Current-record lookups, and how to make replay fully historical (A8)

ENS lookups use **current** records. If a delegate's address, its mandate topic, the Governor or the beneficiary list changed in ENS, an old ballot would be re-verified against the new directory. The HCS and Governor lookups are already historical (snapshot-bound).

Design for full historical replay, after the event:
1. **Versioned directory.** Publish each directory change as an HCS message on a directory topic (`{"type":"directory","v":1, delegates, governor, reportTopic, beneficiaries}`), and keep ENS as the pointer to that topic (`hedera-directory-topic`). The verifier then uses the last directory message strictly before the snapshot, exactly as for mandates.
2. **Versioned beneficiaries.** Same mechanism: the allowed recipients become part of the directory message, so a transfer is judged against the list in force at the snapshot.
3. **Cross-checks.** ENS records must equal the latest directory message; a mismatch is shown, not silently resolved.

A second, independent implementation of the rule already exists: [`scripts/reference_rule.py`](../scripts/reference_rule.py), written in Python from this specification. It replays every case of `deployments/evidence.json` and agrees with the TypeScript verifier on all 12 votes (5 Dec). It takes the decoded proposal as given, so the proposal decoding itself is not independently re-implemented.
