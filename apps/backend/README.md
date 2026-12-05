# Railway backend (Dev A, task A2)

A single Node 24 process. It runs the AI delegates (`startDelegates` from `apps/agent`, Dev B) and exposes to the web app the actions that need a key. Contract: `docs/interfaces.md`, "Deployment".

| Route | Effect |
|---|---|
| `POST /api/ballots` | Opens a ballot "commit 30,000 of 100,000". `201 { proposalId, snapshotSeconds, voteEnd, tx }`; `429 { retryAfterSeconds, lastBallot }` (1 ballot every 10 min, shared by all visitors); `503 { error, paused }` when paused. |
| `POST /api/delegation` `{"to":"reserve"\|"growth"}` | The holder moves her votes. `200 { tx, to, effectiveFrom: "next-snapshot" }` |
| `GET /api/status` | `{ agents, paused, lastBallot, hbar, governor, lastVote, lastFailure, balances, balancesAt, model, limits }` |

Operating budget, pause and recovery: [`docs/operations.md`](../../docs/operations.md).

## Run locally
```sh
npm ci --prefix apps/agent && npm ci --prefix apps/backend
PORT=8794 AM_CORS_ORIGINS="http://localhost:3000" node --env-file=/path/to/.env apps/backend/src/server.ts
```
Locally, the delegates' keys are read from `state/testnet.json`.

## Railway
- Service linked to the repo, with the repo root as its directory. The config file is `railway.json` at the root, read by Railway by default (build: `npm ci` of `apps/agent` and `apps/backend`; start: `node apps/backend/src/server.ts`; healthcheck on `/api/status`).
- Variables:
  - `HEDERA_PRIVATE_KEY`: the holder's key, checked against `deployments/testnet.json`;
  - `AM_ACCOUNTS_JSON`: the content of `state/testnet.dev-b.json` (delegate accounts);
  - `AM_CORS_ORIGINS`: allowed origins, comma-separated. `*` matches letters, digits and dashes only, so `https://agentic-markets-*.vercel.app` accepts the project's previews. Avoid `*.vercel.app` alone, which would allow any Vercel site;
  - `ANTHROPIC_API_KEY`, `AM_MODEL` (`claude-haiku-5-5`): the delegates' model (decision #6). Without a key, rule only.
  - `AM_MODEL_DAILY_CALLS` (200), `AM_MIN_DELEGATE_HBAR` (2), `AM_MIN_HOLDER_HBAR` (5), `AM_AGENTS_PAUSED` (`1` to pause): demo budget, see `docs/operations.md`.
- Deployed: `https://backend-production-242101ba.up.railway.app` (Railway project `agentic-markets`, service `backend`), with `railway up -s backend` from the repo root, not on every merge.
- Keys never leave the backend: the browser sees none and the logs print none.
- On redeploy, Railway sends SIGTERM: the agents finish their pass, then the process stops.
