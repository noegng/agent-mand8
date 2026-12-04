# Railway backend (Dev A, task A2)

A single Node 24 process. It runs the AI delegates (`startDelegates` from `apps/agent`, Dev B) and exposes to the web app the actions that need a key. Contract: `docs/interfaces.md`, "Deployment".

| Route | Effect |
|---|---|
| `POST /api/ballots` | Opens a ballot "commit 30,000 of 100,000". `201 { proposalId, snapshotSeconds, voteEnd, tx }`, or `429 { retryAfterSeconds }` (1 ballot every 10 min). |
| `POST /api/delegation` `{"to":"reserve"\|"growth"}` | The holder moves her votes. `200 { tx, to, effectiveFrom: "next-snapshot" }` |
| `GET /api/status` | `{ agents, lastBallot, hbar, governor }` |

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
- Deployed: `https://backend-production-242101ba.up.railway.app` (Railway project `agentic-markets`, service `backend`), with `railway up -s backend` from the repo root, not on every merge.
- Keys never leave the backend: the browser sees none and the logs print none.
- On redeploy, Railway sends SIGTERM: the agents finish their pass, then the process stops.

## Connect a demo agent over MCP

From the repository root, install the local adapter with Node 24 and run the offline rehearsal.

```sh
npm ci --prefix apps/backend/mcp
node apps/backend/mcp/smoke.mjs
```

### Rehearse with Codex CLI

From the repository root, register the server once, then start a Codex session with enough time for Hedera to confirm the proposal.

```sh
codex mcp add agentic-markets -- "$(command -v node)" "$PWD/apps/backend/mcp/server.mjs"
codex -c 'mcp_servers.agentic-markets.tool_timeout_sec=180'
```

1. Ask “Call `get_status` and show me the delegate status and latest ballot.” Look for `agents: running`.
2. Ask “Call `open_demo_ballot` once. Show me the `proposalId` and `tx`.” Save both values for the pitch.
3. Refresh the [demo site](https://agentic-markets-ten.vercel.app) while the ballot is open, select **Scrutin en direct**, and show how Reserve and Growth voted. Capture the verdict for each delegate alongside the proposal ID.

### Other MCP clients

In a desktop or CLI client that supports MCP over stdio, add the following server entry, replacing the script path with its absolute path on the demo machine. Pick a tool timeout of 180 seconds if the client supports it. The adapter starts locally and uses the existing Railway backend. Set `AM_BACKEND_URL` in the server environment to use a local backend instead.

```json
{
  "mcpServers": {
    "agentic-markets": {
      "command": "node",
      "args": ["/absolute/path/to/repo/apps/backend/mcp/server.mjs"]
    }
  }
}
```

**Presenter cue.** Ask “Are the delegates running? If so, open one demo ballot and show me its proposal ID and creation transaction.” The agent calls `get_status` then `open_demo_ballot`. The latter asks the backend to open the fixed testnet proposal. Treat the returned ID as a string. Refresh the site while the ballot is open and select **Scrutin en direct**. Show the votes and the verifier's verdict as the delegates finish. The creation transaction proves the ballot opened. The verifier supplies the evidence for each vote.

A busy backend or cooldown returns `retryAfterSeconds`. Use `get_status` to see whether a ballot is already open. After a timeout, check the latest proposal and its transaction before considering another opening. For a missed voting window, use a recorded ballot on the site and identify it as a replay.
