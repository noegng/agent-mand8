# Jury readiness work plan

Target Hedera Smartest DeFi Agent and ENSv2. The visitor should be able to answer three questions unaided within 30 seconds. Which delegate broke its mandate? What evidence proves it? Where did the holder's 60 votes go?

Feature freeze 6 December at 10:00 Paris. Submission 18:00 Paris. P0 is the critical path. Take P1 only when the public walkthrough works. P2 is the post-event backlog. Check off items with a commit, URL, receipt or observed result. Existing receipts are sufficient for historical examples.

## Dev A · evidence, verifier and Railway

Work on `dev-a/jury-evidence`. Own apps/verifier, apps/backend, scripts, deployments and docs/PROOF.md.

- [x] **A1 · P0 · establish the release baseline.** Compare current main, open PRs, Vercel and Railway revisions. Confirm whether the HCS chunk reassembly fix reached the verifier being served. Record both deployed revisions and one decoded multi-part rationale.
  Done 5 Dec: `docs/operations.md` (release baseline). Railway `e2edf70c` from `266bab6`; Vercel bundle `3uyl01g3xz3l3.js` contains the chunk reassembly; 2,555-byte message in 3 chunks decoded by scripts and verifier (topic 0.0.11750194). Vercel deployment ID to be recorded by B (Théo's account).
- [x] **A2 · P0 · curate the evidence.** Give B the existing proposal IDs, ENS names and public links for the faithful split, injected divergence, redelegation, next snapshot and unknown-beneficiary abstention. For each, record expected vote, observed vote and weight. Label each as historical, injected or autonomous as applicable.
  Done: `deployments/evidence.json` (6 cases, regenerate with `node apps/verifier/src/evidence.ts --write`), summary at the top of `docs/PROOF.md`.
- [x] **A3 · P0 · resolve the directory.** Verify that a fresh browser can resolve the names, addresses, mandate topics and Governor. Give B the existing browser API and example result. Identify the source of each displayed threshold. Show a recoverable error when resolution fails.
  Done: `docs/verification.md` (directory API, example result, source of each value). Fresh headless browser resolves names, topics and Governor; second Sepolia RPC as fallback; `DirectoryIncomplete` names the missing record.
- [x] **A4 · P0 · check the verdict contract.** Trace the vote, citation, proposal, delegate, mandate effective at snapshot and report used in replay. Review which bindings the adapters check. Add regression cases for missing or inconsistent evidence, report expiry, and boundary timestamps wherever coverage is missing. Document precisely what a faithful verdict attests.
  Done: `docs/verification.md` (what faithful attests, binding table). The rationale must describe this vote; the report is chosen by the verifier at the snapshot. 13 regression cases in `apps/verifier/test/bindings.test.ts`; historical verdicts unchanged.
- [x] **A5 · P0 · check demo availability.** Read Railway status, account balances for each signer, latest successful voting pass and active ballot. Verify how simultaneous visitors share state and what the cooldown response returns. Give B the active-ballot link or ID where available. Record recovery steps and one working historical replay.
  Done: `docs/operations.md`. Delegates were at 1.4 and 1.2 HBAR, topped up to 26; delegation reset to Reserve; live ballot after deploy voted by both agents (faithful); 429 now returns `lastBallot`.
- [x] **A6 · P1 · contain demo operating costs.** Check existing limits on signer spending, model calls and ballot processing. Cap or pause work at a documented budget and expose a readable degraded status. Verify limits locally. Preserve access to historical evidence when agents pause.
  Done: `apps/backend/src/limits.ts` + tests. Model 200 calls/day then rule only; agents pause below 2 HBAR per delegate; holder actions refused below 5 HBAR; `AM_AGENTS_PAUSED`; status exposes `paused`, `balances`, `model`. Verified locally and on Railway.
- [x] **A7 · P1 · make the proof index judge-readable.** Put the five relevant receipts above the engineering log, with one sentence per receipt. Document who published the report, what the snapshot fixes and which lookups use current directory records.
  Done: `docs/PROOF.md` starts with five receipts, report publisher, snapshot and current-record lookups.
- [x] **A8 · P2 · extend historical reproducibility.** Design versioned directory and beneficiary lookups and a second independent implementation of a reference rule. Validate historical replay across mandate, directory and policy changes.
  Design and second implementation done: `docs/verification.md` (versioned directory), `scripts/reference_rule.py` agrees on all 12 curated votes. Versioned directory not built (post-event).

## Dev B · agent, web and Vercel

Work on `dev-b/jury-experience`. Own apps/agent, apps/web and packages/mandate. Start the interface immediately with existing ballot IDs and fixtures. Use A's evidence to validate the release.

- [ ] **B1 · P0 · open on the incident in English.** Default to the injected historical ballot. Show the promise of nine months, seven remaining, expected Against and recorded For. Keep the injected-example label adjacent to the verdict. Translate the full journey including errors, tooltips and document language.
- [ ] **B2 · P0 · make the consequence visible.** Link the incident to the holder's redelegation receipt and next ballot. Show Reserve 60 → 0 and Growth 40 → 100. Distinguish the historical holder action from the visitor's shared testnet demo action.
- [ ] **B3 · P0 · expose verification.** Let visitors expand the calculation and open the mandate, report, rationale and VoteCast. Render delegate identity from A's directory and threshold from the applicable mandate. Distinguish resolving, verified, missing evidence, unavailable and local example in the interface.
- [ ] **B4 · P0 · demonstrate the agent.** Show a real proposed vote, model rationale, deterministic guard and signed receipt. Include the documented autonomous abstention for an unknown beneficiary. Explain the difference between signing an abstention and blocking a model proposal before signing.
- [ ] **B5 · P0 · finish the public flow.** Self-host or remove the Google font dependency. Build in a restricted network environment. Check keyboard navigation, narrow viewport and a fresh browser. On cooldown, surface the existing ballot when available. On a failed status request, offer retry and historical replay. Suppress indefinite loading once failure is known.
- [ ] **B6 · P0 · deploy and smoke-test.** Record the Vercel revision. From a private window follow incident → evidence → redelegation → new weight, then open the live flow. Repeat with a second visitor during cooldown. Check the fallback label with a source unavailable. Save timings and observed outcomes.
- [ ] **B7 · P1 · validate with a user.** Ask a DAO voter to choose a delegate and identify the supporting evidence without coaching. Capture time, wrong turns and their exact words with permission. Fix the biggest obstacle and repeat.
- [ ] **B8 · P2 · evaluate model value.** Compare the model-assisted agent with a deterministic baseline on previously unseen proposal descriptions. Measure correct rationale, unsafe recommendation blocked, latency and cost. Expand beyond one treasury action only if the evidence supports it.

## Integration, submission and cut line

1. **Parallel start.** Branch from refreshed main in independent checkouts. A posts A2/A3 samples on the coordination PR. B builds against existing browser exports and fixtures. A owns any necessary shared interface/type change in a dedicated commit and alerts B. Each dev opens their implementation PR against main.
2. **Before freeze.** A runs root npm test and Foundry. B runs frontend lint, production build and B6 on the exact candidate. Both record commit IDs and distinguish local checks from public checks. If time runs short, defer P1/P2 and retain the working replay, ENS resolution and autonomous vote.
3. **Dev A owns submission text.** Update README first screen with the incident, working demo, setup, architecture and decision logic. Map sponsor requirements to a short scene and a public receipt. Check public repository visibility, AI_USAGE, actual team contributions and pre-existing work. Present buyer and pricing as hypotheses unless validated.
4. **Dev B owns video and walkthrough.** Deliver an English video under four minutes with captions. Suggested timing: incident and stake 0:00–0:30, browser replay and ENS 0:30–1:30, autonomous agent and guard 1:30–2:30, redelegation and next snapshot 2:30–3:20, user evidence and close 3:20–3:50. Remove absolute claims about participation or guaranteed outcomes.
5. **Noé owns final submission.** Verify team confirmations, selected track, live/demo/repo/video URLs from a signed-out browser and availability for the finalist call. Record dashboard confirmation before the 18:00 Paris deadline.

[Partner requirements](https://ethglobal.com/events/agenticmarkets/prizes) · [Event information](https://ethglobal.com/events/agenticmarkets/info/details)
