// Ballot data for display, live (verifier in the browser, A1) or falling back to the local scenario.
// Both sources produce the same BallotView: the rendering does not know where the data comes from,
// it only shows the `source` label.
import evidence from '../../../deployments/evidence.json';
import { loadDirectory, loadMandates, loadVerdicts } from '../../verifier/src/browser.ts';
import { gatherEvidence, readProposal } from '../../verifier/src/sources.ts';
import type { HcsRef, TreasuryReport, Verdict, VoteRationale } from '../../../packages/types/src/index.ts';
import { delegateName, local, verdictRows } from './scenario';

/**
 * Where a ballot's votes come from: `injected` (cast on purpose against the mandate, to show the check can fail),
 * `autonomous` (the hosted agents decided and signed), `scripted` (a demo script), `live` (opened from this site).
 */
export type Origin = 'injected' | 'autonomous' | 'scripted' | 'live';
export type Ballot = { label: string; proposalId: string; title: string; note: string; origin: Origin };

// The recorded ballots on show, in order: the incident first (the page opens on it: the verifier catches a broken
// mandate), then the hosted agents deciding on their own with Claude Haiku, the guardrail refusing an unknown
// beneficiary, and last the incident's consequence on the next snapshot. Ids and summaries come from
// deployments/evidence.json, the curated evidence index; the verdicts themselves are recomputed in the browser.
const SHOWN: [id: string, title: string, note?: string][] = [
  [
    'injected-divergence',
    'The incident',
    'Reserve promised to keep 9 months of spending. This proposal leaves 7, so its mandate required Against; it voted For with 60 votes. Cast on purpose, to show that the check catches a delegate breaking its word.',
  ],
  ['live-check', 'An agent decides'],
  ['unknown-beneficiary', 'Unknown beneficiary'],
  ['next-snapshot', 'Next ballot'],
];
export const ballots: Ballot[] = SHOWN.map(([id, title, note]) => {
  const c = evidence.cases.find((x) => x.id === id);
  if (!c) throw new Error(`deployments/evidence.json has no case ${id}`);
  return { label: id, proposalId: c.proposalId, title, note: note ?? c.summary, origin: c.origin as Origin };
});
export const INCIDENT = 'injected-divergence';
export const NEXT_BALLOT = 'next-snapshot';
/** The demo holder's historical move of her 60 votes from Reserve to Growth (4 Dec), between the incident and the next ballot. */
export const redelegation = evidence.redelegation;
export const governor = evidence.governor;
export const reportTopic = evidence.reportTopic;

export type MandateView = {
  delegate: string;
  name: string;
  ens?: string;
  mandate: { version: number; minimumMonths: number; published: HcsRef; hash?: string } | null;
};
/** `rationale`: the HCS message the vote cites, read in the browser (null when missing or local). */
export type RowView = { verdict: Verdict; name: string; injected: boolean; rationale: { explanation: string; published: HcsRef } | null };
export type BallotView = {
  source: 'live' | 'local';
  proposal: { proposalId: string; allocation: string; snapshotSeconds: string };
  report: TreasuryReport | null;
  mandates: MandateView[];
  rows: RowView[];
};

const ensNames: Record<string, string> = { reserve: 'Reserve', growth: 'Growth' };
const nameFromEns = (ens: string) => ensNames[ens.split('.')[0]] ?? ens;

/** Reads a ballot on Hedera testnet and ENS (Sepolia), and recomputes the verdicts in the browser. */
export async function loadBallot(ballot: Ballot): Promise<BallotView> {
  const [dir, proposal, mandates, verdicts] = await Promise.all([
    loadDirectory(),
    readProposal(governor as `0x${string}`, ballot.proposalId),
    loadMandates(governor, ballot.proposalId),
    loadVerdicts(governor, ballot.proposalId),
  ]);
  if (!proposal) throw new Error('proposal not found on the mirror node');

  // browser.ts exposes neither the report nor the rationales: read them from the same evidence the verifier uses.
  const gathered = await Promise.all(dir.delegates.map(async (d) => ({ address: d.address, ...(await gatherEvidence(proposal, d, dir.reportTopic)) })));
  const report: TreasuryReport | null = gathered.find((g) => g.report)?.report ?? null;

  return {
    source: 'live',
    proposal,
    report,
    mandates: mandates.map((m) => ({ delegate: m.delegate, name: nameFromEns(m.ens), ens: m.ens, mandate: m.mandate })),
    rows: verdicts.map((verdict) => ({
      verdict,
      name: nameFromEns(verdict.ens),
      // Only this ballot carries a vote deliberately against the mandate (scripts/smoke-vote.mjs --diverge).
      injected: ballot.origin === 'injected' && verdict.status === 'divergent',
      rationale: rationaleOf(gathered.find((g) => g.address === verdict.delegate)?.rationale ?? null),
    })),
  };
}

/** Local scenario (packages/types/fixtures/local.json), shown when the sources are unavailable. */
export function localView(): BallotView {
  return {
    source: 'local',
    proposal: local.proposal,
    report: local.report,
    mandates: local.mandates.map((m) => ({ delegate: m.delegate, name: delegateName(m.delegate), mandate: m })),
    rows: verdictRows(local).map(({ verdict, injected }) => ({
      verdict,
      injected,
      rationale: null,
      name: verdict.status === 'pending' ? '—' : delegateName(verdict.recorded.delegate),
    })),
  };
}

const rationaleOf = (r: VoteRationale | null) => (r ? { explanation: r.explanation, published: r.published } : null);

/**
 * What the proposal does, in words. The verifier only decodes one action (commit to the growth programme); anything
 * else, such as a transfer to an address outside the ENS record hedera-beneficiaries, comes back as unknown-action.
 */
export function actionLabel(view: BallotView): string {
  const amount = new Intl.NumberFormat('en-US').format(BigInt(view.proposal.allocation));
  const unknown = view.rows.some((r) => r.verdict.status !== 'pending' && r.verdict.clause === 'unknown-action');
  return unknown ? `Transfer ${amount} treasury tokens to an address outside the published beneficiaries` : `Commit ${amount} tokens from the treasury`;
}

export function remainingMonths(view: BallotView): string | null {
  if (!view.report) return null;
  const { treasury, monthlyCosts } = view.report;
  return ((BigInt(treasury) - BigInt(view.proposal.allocation)) / BigInt(monthlyCosts)).toString();
}
