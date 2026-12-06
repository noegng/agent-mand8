# Plan and status

ETHGlobal Agentic Markets, Hedera Smartest DeFi Agent track. Submission Sun 6 Dec 2026, 18:00 Paris (opening ceremony, to be confirmed on the dashboard). Freeze: Sun 6 Dec, 10:00 Paris.

## Before coding (team-rules §0)
- [x] Idea chosen: mandated voting delegates (3 Dec)
- [x] One-sentence pitch + demo flow approved (`demo-flow.md`, Noé, 3 Dec; ENS names added to the first scene)
- [x] Spikes: OpenZeppelin Governor on Hedera testnet, HCS write + mirror node delay, `castVoteWithReason` read by the mirror node
- [x] Stack chosen: Foundry + Hedera Agent Kit JS + Node/TypeScript (`decisions.md` #5-6)
- [x] Contracts v1 (`interfaces.md`, `packages/types`) + mandate rule tested (`spikes/mandate.mjs`, to be ported to `packages/mandate` during the build)
- [x] Local mode (`AM_MODE=local`): fixtures `packages/types/fixtures/local.json` and local Forge Governor (`spikes/a-governor/`)
- [x] Dev A / Dev B (/ Dev C) split + file ownership approved (`team-rules.md` §1-2; ENS to Dev A)
- [x] Freeze time set: Sun 6 Dec 10:00 Paris (`team-rules.md` §7, corrected on the evening of 3 Dec)
- [x] Everyone can draw the demo flow without a screen (approved by Noé on 3 Dec)

## Build tasks (4 Dec, freeze Sun 6 Dec 10:00 Paris)
Order = priority. One PR per task. Tick here when merging. Contracts between tasks: `docs/interfaces.md`, "Deployment".

**Dev A (Noé)**
- [ ] A1. Verifier in the browser: `apps/verifier/src/browser.ts` (`loadDirectory`, `loadVerdicts`, `loadMandates`), without `Buffer` or `node:crypto`. **Unblocks B3.**
- [x] A2. Railway backend `apps/backend`: `POST /api/ballots` (rate-limited), `POST /api/delegation`, `GET /api/status`, agents started through `startDelegates` (B2). (#25)
- [ ] A3. Demo proofs on testnet: labelled divergent example (`smoke-vote.mjs --diverge`), then redelegation and second ballot (weight 100). Everything in `docs/PROOF.md`.
- [x] A4. Railway deployment (environment variables, CORS to Vercel), and the "architecture and proofs" part of the README (#28).

**Dev B (Théo)**
- [x] B1. Real adapters for `apps/agent` (#23):
  - `Chain`: ethers on Hashio, Governor from `deployments/testnet.json`;
  - `Journal`: HCS, envelope from #13, on the delegate's topic;
  - `Model`: Agent Kit / LangChain (until the provider is chosen: `RuleModel`, no LLM);
  - report read from `reportTopic`, with `asOf` = consensus second.

  Reference for the formats: `scripts/smoke-vote.mjs`.
- [x] B2. `apps/agent/src/main.ts`: `startDelegates(config)` (contract in `interfaces.md`), restartable without double voting (`hasVoted`). **Unblocks A2.** (#24)
- [x] B3. Web on Vercel. The `demo-flow.md` screens read `loadVerdicts` and `loadMandates` (A1). "Open a ballot" and "change delegate" buttons call the backend. The screen distinguishes replay, pending transaction and confirmed vote.
- [ ] B4. Optional, cut first: buying the report via x402. **Cut** (cut order, first item).

**Milestones**
- Fri 4 Dec evening: A1, B1, and a Vercel preview URL.
- Sat 5 Dec noon: A2 and B2 deployed on Railway. A ballot opened from the site is voted on by both agents.
- Sat 5 Dec evening: full demo flow on the public URLs, and A3 done.
- Sun 6 Dec 10:00: freeze. Then README, 4-min video, `AI_USAGE.md`, form.

**Cut order**, first cut first: x402 (B4), the "open a ballot" button (we keep ballots opened by script), the Railway backend (agents run locally during the video). **Never cut**: the public site with verdicts read in the browser, the testnet votes, HCS and ENS.

## Team
| Who | Focus |
|---|---|
| Dev A (Noé) | chain and verification: Governor, HCS, verifier (browser), Railway backend, PROOF, ENS |
| Dev B (Théo) | agents and interface: AI delegates, x402, web (Vercel) |
| Dev C (wanted) | web or ENS depending on profile |

## Handoff notes
### Dev A
- Checked on a local EVM: two VoteCast events on the same ballot, weights frozen after redelegation, new weight on the next ballot.
- Governor: checked on Hedera testnet on 3 December. Deployment of both contracts, delegation, proposal and castVoteWithReason. The VoteCast read back from the mirror matches the five expected fields. Gas used: 3.14 M for DemoToken, 4.75 M for DemoGovernor, 80,000 to 97,000 for each of the other three transactions. Total cost: 13.6 test HBAR. Hedera reserves gas limit × 1,750 gwei at precheck: plan about 16 free HBAR per full run. Links in `docs/PROOF.md`.
- Run: follow `spikes/a-governor/README.md`, then `forge test --root . -vv` from that folder.
- HCS: checked on testnet on 3 December (`spikes/a-hcs/`). Topic 0.0.11717338. Message read back from the mirror 1.65 s after the consensus receipt. Topic creation: 0.39 HBAR, message: 0.003 HBAR. Links in `docs/PROOF.md`.
- ENS: checked on Sepolia (ENSv2) on 3 December (`spikes/a-ens/`). Parent name `mandate-delegates.eth`. Subnames `reserve.` and `growth.` held by our Permissioned Resolver (ENSIP-10). Each resolves to a Hedera testnet address (ENSIP-11 coinType 0x80000128), an `agent-context` (ENSIP-26) and the HCS topic of the mandates. The public RPC can return null right after the write: read again after a few seconds. Links in `docs/PROOF.md`.
### Dev B
- 4 Dec — B1 (#23) and B2 (#24) merged. For A2: `npm ci --prefix apps/agent`, then `startDelegates({ governor, reportTopic, delegates: [{ name, accountId, privateKey, topic }] })`, and `await agents.stop()` on shutdown. One pass every 10 s; open ballots resumed at startup, without double vote or double rationale. Tested on testnet: both agents vote on their own 18 s after `propose.mjs --as holder2`, verdicts `faithful` (links in #24). Smoke test of one delegate: `cd apps/agent && node src/cli.ts <reserve|growth> <proposalId>`. Model: `RuleModel` (no LLM) until the provider is chosen.
- 4 Dec — Front end live on Vercel: https://agentic-markets-ten.vercel.app (project `agentic-markets`, Théo's account, deployed by the CLI from the root; Root Directory `apps/web`, files outside the root included for `packages/types` and `apps/verifier`). `.vercelignore` excludes `state/`, `.env*` and unneeded folders. Redeploy: `npx vercel deploy` (preview) or `npx vercel deploy --prod`.
- 3 Dec — Works: `packages/mandate` aligned with the v1 contracts (`packages/types`): for/against at the threshold, 5 reasoned abstentions (unknown action, missing report, other asset, report > 30 days at snapshot, invalid spending), guardrail before signing, `toSupport`. 13 tests, including a cross-check with the verdicts of `fixtures/local.json`, wired into `npm test`. Web: `apps/web` Next 16 + Tailwind v4 + AlignUI on `fixtures/local.json` (separate PR).
- 6 Dec — #47 merged and deployed to production (`dpl_6zQQZgLEktHFg9HR9QRBcFYstibq`). `/` is the landing page (the incident told as a trace), `/verify` is the live verifier that the jury uses: incident, calculation, delegation, "Open a live ballot". B6 smoke test passed on production (`docs/jury-readiness.md`). Rollback if needed: `npx vercel promote dpl_2qzXGk5qnaKUBBkmNzoDHavqr7iP`.
- 6 Dec — #49 merged and deployed (`dpl_2KdoV4RzPRMjqre5uXfRsKKtYaDj`): `/verify` redrawn in the landing page's instrument (Scope layout), B6 re-run on production. Rollback to the previous verifier: `npx vercel promote dpl_6zQQZgLEktHFg9HR9QRBcFYstibq`.
- Remaining after the freeze: the video (`docs/video.md`, script and captions ready, to record). x402 cut, B7 and B8 deferred.
- Run: `npm test` (root); `cd apps/web && npm i && npm run dev`.
### Dev C
- 4 Dec (Dev A) — A2 (#25) and A4 live: **Railway backend `https://backend-production-242101ba.up.railway.app`**. For B3: `NEXT_PUBLIC_BACKEND_URL` = this URL, to be set in Vercel. CORS open to `https://agentic-markets-ten.vercel.app` and `http://localhost:3000`. Give me your preview URL pattern if you want to test them against the backend. Routes match `interfaces.md`; `POST /api/delegation` also returns `to`, `GET /api/status` also returns `governor`. The "open a ballot" button must show `retryAfterSeconds` on a `429`. The agents run on Railway: don't run `startDelegates` locally at the same time (nonce conflict risk). To test a single delegate, tell me first. Proven: a ballot opened through the public API is voted on by both hosted agents, Reserve against with 60 votes and Growth for with 40, verdicts faithful (`docs/PROOF.md`). The holder delegates to Reserve again (demo starting state). Railway deploys through the CLI, not on every merge: ask me for a redeploy if `apps/agent` changes.
- 4 Dec (Dev A) — **Decision #6: Claude Haiku 5.5** (`decisions.md`). Key tested (a real call responds). Railway variables already set: `ANTHROPIC_API_KEY` and `AM_MODEL=claude-haiku-5-5`, not yet redeployed. For Dev B: in `apps/agent/src/adapters/model.ts`, a `ClaudeModel implements Model` (SDK `@anthropic-ai/sdk`, model read from `AM_MODEL`), returning `{ vote, explanation }`, with an English explanation of at most 500 UTF-8 bytes. Export `modelFromEnv(): Model`: `ClaudeModel` if `ANTHROPIC_API_KEY` is present, otherwise `RuleModel`. On an API error, a refusal or an invalid vote, fall back to `RuleModel` for that vote (the delegate always votes); the explanation then says "rule-only". Guardrail: if the model's vote differs from `expectedVote`, sign the rule's vote and say so in the explanation. No LLM in `npm test` (adapter behind the `Model` port). Dev A then wires `model: modelFromEnv()` into `apps/backend/src/server.ts` and redeploys.
