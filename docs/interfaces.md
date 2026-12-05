# Shared contracts (v1, conventions frozen on 3 Dec)

**Source of truth, once created: `packages/types/src/index.ts`** (commented types + JSON fixtures). This file summarises its rules.
Changing a contract = dedicated commit, announced in the PR, fixtures and tests updated in the same commit.

## Conventions
- Amounts in the token's smallest unit, as decimal strings (never floats); `bigint` in JS.
- EVM addresses in lowercase with `0x`; Hedera IDs in `0.0.x` format when they come from the mirror node.
- HCS timestamps: the mirror node's `consensus_timestamp`, as is (string).
- Document hash (mandate, report): SHA-256 of the canonical JSON (RFC 8785, JCS), lowercase hex with `0x`. Decided on 3 Dec.
- Mandate in force: the delegate's last mandate published strictly before the start of the snapshot second. A mandate published during that second counts for the next ballot. Decided on 3 Dec.
- Treasury report: valid for 30 days before the snapshot. It is authenticated by its publication on an HCS topic whose submit key only the source holds. The delegate references it by topic, sequence number and hash. An older report leads to a reasoned abstention. A report published at the snapshot second or after is excluded, by the same rule as the mandate, and also leads to a reasoned abstention. Decided on 3 Dec.
- Delegate identity: an ENS name that resolves to the delegate's EVM address and points to the HCS topic of its mandates. Exact format (ENSIP-26, Sepolia) to be checked in the ENS spike.

- On-chain reason of `castVoteWithReason`: `hcs:<topicId>/<sequence> <vote> (<clause>)`. The verifier finds the rationale through this prefix and checks that the topic is the delegate's. Decided on 3 Dec (#6).
- `Verdict.clause`: stable identifier (`minimum-reserve`, `stale-report`, `report-after-snapshot`…, see `packages/mandate`). The interface provides the label.
- `Verdict.missing`: list among `vote`, `mandate`, `report`, `rationale`.

## HCS messages (decided by Noé on 3 Dec)
- **One topic per delegate**, whose submit key is the delegate's key. It publishes its mandates and rationales there. This is the topic its ENS name points to (`hedera-mandate-topic`). A rationale published elsewhere is not recognised by the verifier.
- **One topic for the report source**, whose submit key belongs to the source. It carries the treasury reports.
- Each message is UTF-8 JSON: `{"type": "mandate" | "rationale" | "report", "v": 1, ...}`. The rest of the message is the `packages/types` object **without** `published` (`Mandate`, `VoteRationale`, `TreasuryReport`). `published` is rebuilt by the reader from the mirror node (`topic_id`, `sequence_number`, `consensus_timestamp`).
- The reader ignores an unreadable message, an unknown `type` or a `v` other than 1. It does not treat it as an error.
- Report: `asOf` is the whole second of the `consensus_timestamp` of its publication, not a date declared by the source (decision #7).
- Hash of a document (mandate, report): SHA-256 of the canonical JSON of the message as published (RFC 8785).

## Objects
| Object | Produced by | Read by | Key content |
|---|---|---|---|
| `Mandate` (HCS) | delegate | verifier, web | delegate, version, numeric rule (e.g. minimum reserve in months), abstention rule, effective date |
| `TreasuryReport` | source (x402 optional) | delegate, verifier | treasury, monthly spending, date, source |
| `Proposal` | Governor (`ProposalCreated`) | delegate | id, target, amount decoded from the calldata, snapshot |
| `VoteRationale` (HCS) | delegate | verifier, web | proposalId, vote, mandate ref, report ref, model explanation |
| `Verdict` | verifier | web | recorded vote, weight, expected vote, clause, `faithful` / `divergent` / `pending` |

## Verifier API → web
The web app knows the Governor, the proposalId and the displayed delegate.

`GET /api/governors/{governor}/proposals/{proposalId}/delegates/{delegate}/verdict` returns a `Verdict` object.

`GET /api/governors/{governor}/proposals/{proposalId}/verdicts` returns `Verdict[]`, one per delegate holding votes at the snapshot. This is the "Votes and verification" screen (#5).

`GET /api/governors/{governor}/proposals/{proposalId}/mandates` returns, for each delegate, the mandate in force at the snapshot: address, ENS name (null until ENS is connected), version, threshold, `HcsRef` and hash. This is the "Mandates" screen. The web app never reads the mirror node directly (#5). Both addresses are in EVM format and the proposalId is an unsigned decimal integer. The server sets the network at startup (Hedera testnet for the demo).

| Response | Web behaviour |
|---|---|
| 200, faithful or divergent | Show the clause, the weight and the references to the evidence. |
| 200, pending | Show the missing evidence. This includes a vote that is missing or not yet indexed. |
| 400, invalid parameters | Fix the identifiers before retrying. |
| 404, unknown Governor | Check the configured deployment. |
| 503, source unavailable | Show the outage and allow a retry. |

In local mode, the web app can find the matching verdict in `packages/types/fixtures/local.json` with the same identifiers.

## Deployment: Vercel front end, Railway backend (decision #12)

**Verifier in the browser (Dev A → web).** `apps/verifier/src/browser.ts` depends on neither Node nor a server. It exposes the same shapes as the HTTP API:
- `loadDirectory()` → `{ parent, governor, reportTopic, delegates: { ens, address, topic }[] }`, read from ENS (Sepolia);
- `loadVerdicts(governor, proposalId)` → `(Verdict & { delegate, ens })[]`;
- `loadMandates(governor, proposalId)` → mandate in force at the snapshot, per delegate (ENS name, topic, hash).

The web app imports it directly: there is no verifier URL to configure. The `apps/verifier/src/server.ts` API remains available for tests.

**Agents (Dev B → backend).** `apps/agent/src/main.ts` exports `startDelegates(config): { stop(): Promise<void> }`. The function watches the Governor (mirror polling, about 10 s) and runs `runDelegate` for each delegate on every `ProposalCreated`. `config` contains `governor`, `reportTopic`, `delegates: { name, accountId, privateKey, topic }[]`, and optionally `beneficiaries` and `model`. The backend reads these values from `deployments/testnet.json` and from its environment variables. The model is chosen by decision #6, with its key in a Railway environment variable.

**Railway backend (Dev A → web).** URL given to the web app through `NEXT_PUBLIC_BACKEND_URL`. CORS restricted to the Vercel domain and the preview URLs.

| Route | Effect | Response |
|---|---|---|
| `POST /api/ballots` | Opens a ballot "commit 30,000 of 100,000". **At most 1 ballot every 10 min, shared by all visitors.** | `201 { proposalId, snapshotSeconds, voteEnd, tx }`; `429 { retryAfterSeconds, lastBallot }` (the ballot already open, to show instead); `503 { error, paused: true }` when the demo is paused or the holder is below its HBAR floor |
| `POST /api/delegation` body `{ "to": "reserve" \| "growth" }` | The holder moves her 60 votes (demo scene 5). Shared by all visitors | `200 { tx, to, effectiveFrom: "next-snapshot" }`; `429 { retryAfterSeconds }` while another transaction runs; `503 { error, paused: true }` below the holder floor |
| `GET /api/status` | Agents, last ballot, balances, model budget (`docs/operations.md`) | `200 { agents: "running" \| "stopped", paused: string \| null, lastBallot, hbar, governor, lastVote, lastFailure, balances: { holder, reserve, growth }, balancesAt, model: { name, mode, callsToday, dailyCap, day }, limits }` |

All keys stay on Railway. The browser sees none.

## Local draft

`packages/types/src/index.ts` describes the exchanged objects. For the main flow, import `packages/types/fixtures/local.json` as a LocalScenario. All addresses, HCS references and transactions in that file are fictitious. Both delegates use the same report, expressed in the same unit as the allocation. The sample receipt covers 60 and 40 votes. Matching is done by Governor, proposal ID and delegate address.

## Allowed recipients (4 Dec, security review)
The ENS parent name publishes `hedera-beneficiaries`: the EVM addresses allowed to receive a treasury transfer, comma-separated (demo: `secondHolder`). A `transfer` to any other address is decoded as `asset: "unknown"`, and the rule then expects the `unknown-action` abstention, whatever the amount.
- Agents: `AgentsConfig.beneficiaries`, passed by the backend from `deployments/testnet.json`.
- Verifier: list read from ENS. If the record is missing, no check.
Without this check, anyone could propose a transfer to themselves, and Growth would vote for it if the amount respected its threshold.
