# Operating the demo

Release baseline, availability, budget and recovery for the public demo (docs/jury-readiness.md, A1, A5, A6). Hedera testnet and Sepolia only.

## Release baseline (5 Dec 2026, 19:00 UTC)

| Piece | Revision | How it was checked |
|---|---|---|
| `main` | `eb3e205` (#44, jury-readiness plan) | `git log origin/main` |
| Railway backend (agents + API) | deployment `e2edf70c`, 5 Dec 19:00 UTC, from `dev-a/jury-evidence` at `266bab6` (= `main` plus this PR's backend budget) | `railway deployment list`; `GET /api/status` returns the new `limits` and `model` fields |
| Previous Railway deployment | `ae5f6ed0`, 4 Dec 09:51 UTC, CLI upload; agent and backend code equal to `main` since (only docs changed) | `git log -- apps/backend apps/agent packages` |
| Vercel site | Théo's account; served bundle `3uyl01g3xz3l3.js`, ETag `7f37e1b3c2c7c6d6bfaba0b49fd007e2` | the bundle contains the chunk reassembly (`chunk_info`) and the beneficiary check (`hedera-beneficiaries`); the deployment ID is recorded by Dev B (B6) |

**HCS chunk reassembly** reached both the scripts and the verifier served by Vercel. Proof: `scripts/chunk-proof.mjs` published a 2,555-byte rationale-shaped message on a throwaway topic ([0.0.11750194](https://hashscan.io/testnet/topic/0.0.11750194)); the mirror node returned it as 3 chunks (sequences 1–3), and both `scripts/lib.mjs` and `apps/verifier` decoded it whole, referenced by sequence 1. No demo rationale has needed chunking so far: the longest Haiku explanations stay under 1,024 bytes.

## Availability (A5)

`GET https://backend-production-242101ba.up.railway.app/api/status` gives everything at once:

```json
{
  "agents": "running", "paused": null,
  "lastBallot": { "proposalId": "2387…7291", "snapshotSeconds": "1796497335", "voteEnd": "1796499135", "tx": "0xf825…", "openedAt": 1796497335624 },
  "hbar": 54.9, "governor": "0xd94acd0193c970aee44a8c6c35d0e59f1fa30224",
  "lastVote": { "at": "2026-12-05T19:02:…Z", "message": "growth sur 238725…7291 : voted" }, "lastFailure": null,
  "balances": { "holder": 54.9, "reserve": 26.2, "growth": 26.0 }, "balancesAt": "…",
  "model": { "name": "claude-haiku-5-5", "mode": "model", "callsToday": 2, "dailyCap": 200, "day": "2026-12-05" },
  "limits": { "ballotCooldownSeconds": 600, "minDelegateHbar": 2, "minHolderHbar": 5, "modelDailyCalls": 200 }
}
```

Checked on 5 Dec at 19:00 UTC:
- **Balances before:** Reserve 1.39 HBAR and Growth 1.20 HBAR, about 8 votes each. Topped up with 25 HBAR each from the holder ([transfer](https://hashscan.io/testnet/transaction/0.0.11717331@1796497106.688625437)). After: holder 55.2, Reserve 26.4, Growth 26.2, second holder 11.2.
- **Demo starting state restored:** the holder delegated to Growth (a visitor had moved it); moved back to Reserve ([tx](https://hashscan.io/testnet/transaction/0x632d440c87699a5b54d5e3d92011891b06507817a23134183aed4fb489ca6253)).
- **Live ballot after the deployment:** opened through the public API ([proposal](https://hashscan.io/testnet/transaction/0xf82578e4c83e0890bf26e251bd98f83618ad95bef2fa0b9fa1b7bd4dc078ccf3), ID `23872511119823970626445954673352447127173665420632483894004855036909748987291`). Within a minute both agents voted with Haiku rationales: Reserve against with 60 ([vote](https://hashscan.io/testnet/transaction/0x95f348603b82cc612475f5a26bcc94b2f5a64ca1eac20804135d198a45816e1d)), Growth for with 40 ([vote](https://hashscan.io/testnet/transaction/0xb82002f04db975d743f113c100559cec38fd111560f211585053b262a0bbaaff)). Both verdicts faithful.
- **Historical replay:** `node apps/verifier/src/evidence.ts` recomputes all six curated cases from testnet in about a minute, with the expected verdicts ([`deployments/evidence.json`](../deployments/evidence.json)).

### Shared state between visitors

- **One ballot at a time for everyone.** The 10-minute cooldown and `lastBallot` live in the backend's memory and are shared by all visitors. During the cooldown, `POST /api/ballots` answers `429 { retryAfterSeconds, lastBallot }`: show that ballot instead of an error. A restart forgets `lastBallot` and resets the cooldown.
- **One delegation for everyone.** The holder's delegation is on-chain: a visitor who moves it moves it for every other visitor, from the next snapshot. Ballots already open keep their weights.
- **One holder transaction at a time.** A second ballot or delegation request during a transaction gets `429 { retryAfterSeconds: 10 }`.
- **Votes are independent of visitors.** The agents vote on every open ballot on the Governor, whoever opened it.

## Budget (A6)

| Resource | Cost | Limit | What happens at the limit |
|---|---|---|---|
| Delegate HBAR | about 0.15 HBAR per vote (HCS rationale + `castVoteWithReason`) | `AM_MIN_DELEGATE_HBAR` = 2 | Agents pause; `agents: "stopped"`, `paused` gives the reason. They resume within a minute of a top-up |
| Holder HBAR | about 0.1 HBAR per ballot or delegation | `AM_MIN_HOLDER_HBAR` = 5 | `POST /api/ballots` and `/api/delegation` answer `503 { error, paused: true }` |
| Model calls | about $0.0005 per vote (Claude Haiku 5.5) | `AM_MODEL_DAILY_CALLS` = 200 per UTC day (about $0.10) | Delegates keep voting, rule only; `model.mode` = `rule-only (daily cap reached)`. The vote is the same: the rule guard decides either way |
| Ballots from the site | — | 1 every 10 min (`AM_BALLOT_COOLDOWN_SECONDS`) | `429` with the open ballot |
| Manual stop | — | `AM_AGENTS_PAUSED=1` | Agents and holder actions stop; verdicts stay readable |

With 26 HBAR per delegate, the agents can cast about 160 votes each before pausing. Pausing never hides evidence: the verifier runs in the browser and needs neither the backend nor a key. A ballot proposed directly on the Governor by a third party is voted on like any other, so it consumes the same budget; the floors bound that cost.

Limits are tested in `apps/backend/test/limits.test.ts` and were checked against the running backend: with the floors raised above the real balances, the agents stayed paused with the reason in `/api/status`, and a delegation request got `503`.

## Recovery

| Symptom | Action |
|---|---|
| `paused: "low balance…"` | `node --env-file=/path/to/holder.env scripts/topup.mjs 25`; agents resume within a minute |
| Holder below 5 HBAR | Top up the holder from the [Hedera faucet](https://portal.hedera.com/faucet) (account 0.0.11717331) |
| `agents: "stopped"` without `paused`, or no `/api/status` | `railway up -s backend --ci` from the repo root (or restart in the Railway dashboard). Agents resume open ballots without double voting |
| `lastFailure` keeps changing | Mirror node or Hashio slow: agents retry every 10 s. Check `railway logs -s backend` |
| Holder delegates to Growth before a recording | `POST /api/delegation {"to":"reserve"}` or `node scripts/delegate.mjs reserve` |
| Model errors or spend | Automatic fallback to the rule for that vote; lower `AM_MODEL_DAILY_CALLS` or remove `ANTHROPIC_API_KEY` in Railway |
| Need to freeze the demo | Set `AM_AGENTS_PAUSED=1` in Railway variables and redeploy |
| ENS or mirror unreachable | The site shows the error and the local example; the verifier falls back to a second Sepolia RPC automatically |
