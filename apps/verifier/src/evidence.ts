// Curated demo evidence (docs/jury-readiness.md, A2): replays each historical case through the same verifier
// the browser runs, and writes deployments/evidence.json for the web app and the README.
//
//   npm ci --prefix apps/verifier && node apps/verifier/src/evidence.ts            # prints the JSON
//   node apps/verifier/src/evidence.ts --write                                      # also writes the file
//
// Read-only: ENS (Sepolia) and the Hedera mirror node. No key, no transaction.

import { writeFile } from "node:fs/promises";
import { decodeEventLog, parseAbi, toEventSelector } from "viem";
import { loadDirectory } from "./api.ts";
import { verify } from "./verify.ts";
import { gatherEvidence, readProposal } from "./sources.ts";

const MIRROR = process.env.AM_MIRROR ?? "https://testnet.mirrornode.hedera.com/api/v1";
const HASHSCAN = "https://hashscan.io/testnet";
const GOVERNOR = "0xd94acd0193c970aee44a8c6c35d0e59f1fa30224";

/** origin: who produced the votes. autonomous = the hosted agents on their own; scripted = scripts/smoke-vote.mjs
 *  (same rule, no model); injected = a vote deliberately cast against the mandate to show detection. */
type Origin = "autonomous" | "scripted" | "injected";
type Case = { id: string; title: string; origin: Origin; proposalId: string; summary: string };

const CASES: Case[] = [
  { id: "live-check", origin: "autonomous", title: "Live check after the 5 Dec deployment",
    proposalId: "23872511119823970626445954673352447127173665420632483894004855036909748987291",
    summary: "Opened through the public API on 5 Dec at 19:02 UTC, right after the Railway deployment. Within a minute both hosted agents voted with rationales written by Claude Haiku: Reserve against with 60, Growth for with 40, both faithful." },
  { id: "faithful-split", origin: "autonomous", title: "Faithful split, decided by Claude Haiku",
    proposalId: "110673910804410109762171546446279437556396435281310048727144297822142958530163",
    summary: "Commit 30,000 of 100,000. Reserve (9 months, needs 90,000) votes against with 60; Growth (6 months, needs 60,000) votes for with 40. Both rationales written by the model, both verdicts faithful." },
  { id: "injected-divergence", origin: "injected", title: "Injected divergence: Reserve breaks its mandate",
    proposalId: "78834373414272751636400674923658864895855522214078722384673110423599088421590",
    summary: "Same proposal. Reserve's mandate requires against (70,000 left < 90,000), but it recorded for with 60 votes. Cast on purpose by smoke-vote.mjs --diverge; its rationale starts with INJECTED DIVERGENT EXAMPLE." },
  { id: "next-snapshot", origin: "scripted", title: "Next ballot after the holder redelegates",
    proposalId: "29459810007803098226759400017173178939830979348784323348457180817212720016198",
    summary: "After the holder moved her 60 votes from Reserve to Growth, the next snapshot gives Growth 100 votes and Reserve 0. Both votes still follow their mandates." },
  { id: "unknown-beneficiary", origin: "autonomous", title: "Treasury transfer to an unknown address: both abstain",
    proposalId: "70533769429032406200218421062740408367037946677478108468424680823963606001443",
    summary: "A proposal sends 40,000 to an address that is not in the ENS record hedera-beneficiaries. The proposal is decoded as an unknown action, and both hosted agents abstain (clause unknown-action). No token moved." },
  { id: "first-smoke", origin: "scripted", title: "First testnet ballot (smoke test)",
    proposalId: "80869698774789057348956972035815622312397384210062822267350993731805672925845",
    summary: "The first end-to-end run on testnet: Reserve against with 60, Growth for with 40." },
];

/** The holder's redelegation between the injected-divergence ballot and the next snapshot. */
const REDELEGATION = {
  id: "redelegation", origin: "scripted" as const, title: "The holder moves her 60 votes from Reserve to Growth",
  tx: "0x902de9217d8976e160bc238363e7c5bf814e3d972f83d7a3de109c07a8baca10",
  summary: "DelegateVotesChanged: Reserve 60 → 0, Growth 40 → 100. It takes effect at the next snapshot; ballots already open keep their weights.",
};

const abi = parseAbi(["event ProposalCreated(uint256 proposalId, address proposer, address[] targets, uint256[] values, string[] signatures, bytes[] calldatas, uint256 voteStart, uint256 voteEnd, string description)"]);

async function json(path: string) {
  const res = await fetch(MIRROR + path, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`mirror HTTP ${res.status} on ${path}`);
  return res.json() as Promise<any>;
}

/** Proposal transaction, proposer and description, from the Governor's ProposalCreated logs. */
async function proposalCreated(proposalId: string) {
  const topic0 = toEventSelector(abi[0]);
  for (let path: string | null = `/contracts/${GOVERNOR}/results/logs?order=desc&limit=100`; path;) {
    const page = await json(path);
    for (const log of page.logs) {
      if (log.topics[0] !== topic0) continue;
      const { args } = decodeEventLog({ abi, eventName: "ProposalCreated", data: log.data, topics: log.topics });
      if (args.proposalId.toString() === proposalId)
        return { tx: log.transaction_hash as string, proposer: args.proposer.toLowerCase(), description: args.description };
    }
    path = page.links?.next ? page.links.next.replace(/^\/api\/v1/, "") : null;
  }
  return null;
}

const dir = await loadDirectory();
if (dir.governor !== GOVERNOR) throw new Error(`ENS announces ${dir.governor}, expected ${GOVERNOR}`);

const cases = [];
for (const c of CASES) {
  const proposal = await readProposal(GOVERNOR, c.proposalId, dir.beneficiaries);
  if (!proposal) throw new Error(`proposal not found: ${c.id}`);
  const created = await proposalCreated(c.proposalId);
  const delegates = [];
  for (const d of dir.delegates) {
    const ev = await gatherEvidence(proposal, d, dir.reportTopic);
    const v = verify(ev);
    delegates.push({
      ens: d.ens, address: d.address,
      verdict: v.status,
      ...(v.status === "pending" ? { missing: v.missing } : {
        expected: v.expected, recorded: v.recorded.vote, weight: v.recorded.weight, clause: v.clause,
        vote: `${HASHSCAN}/transaction/${v.recorded.transactionHash}`,
        mandate: { ...v.mandate, minimumMonths: ev.mandates.find(m => m.published.sequence === v.mandate.sequence)?.minimumMonths ?? null },
      }),
      rationale: ev.rationale ? {
        ...ev.rationale.published, explanation: ev.rationale.explanation,
        // Exact message on the mirror node (JSON), and the delegate's topic on HashScan.
        link: `${MIRROR}/topics/${ev.rationale.published.topicId}/messages/${ev.rationale.published.sequence}`,
        topic: `${HASHSCAN}/topic/${ev.rationale.published.topicId}`,
      } : null,
      // The report at the snapshot, as the verifier selected it (not as the rationale cites it).
      report: ev.report ? { id: ev.report.id, source: ev.report.source, asOf: ev.report.asOf, asset: ev.report.asset, treasury: ev.report.treasury, monthlyCosts: ev.report.monthlyCosts } : null,
    });
  }
  cases.push({ ...c, historical: true, snapshotSeconds: proposal.snapshotSeconds, asset: proposal.asset, allocation: proposal.allocation,
    proposalTx: created && `${HASHSCAN}/transaction/${created.tx}`, proposer: created?.proposer ?? null, description: created?.description ?? null, delegates });
}

const output = {
  generatedAt: new Date().toISOString(),
  note: "Historical testnet evidence, recomputed by apps/verifier from ENS (Sepolia), HCS and the Governor (mirror node). Regenerate with node apps/verifier/src/evidence.ts --write.",
  governor: GOVERNOR, ensParent: dir.parent, reportTopic: dir.reportTopic, beneficiaries: dir.beneficiaries,
  directory: dir.delegates,
  cases,
  redelegation: { ...REDELEGATION, link: `${HASHSCAN}/transaction/${REDELEGATION.tx}` },
};
const text = JSON.stringify(output, null, 2) + "\n";
if (process.argv.includes("--write")) await writeFile(new URL("../../../deployments/evidence.json", import.meta.url), text);
process.stdout.write(text);
