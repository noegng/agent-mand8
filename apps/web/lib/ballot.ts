// Ballot data for display, live (verifier in the browser, A1) or falling back to the local scenario.
// Both sources produce the same BallotView: the rendering does not know where the data comes from,
// it only shows the `source` label.
import ballotsFile from '../../../deployments/ballots.json';
import { loadDirectory, loadMandates, loadVerdicts } from '../../verifier/src/browser.ts';
import { gatherEvidence, readProposal } from '../../verifier/src/sources.ts';
import type { HcsRef, TreasuryReport, Verdict } from '../../../packages/types/src/index.ts';
import { delegateName, local, verdictRows } from './scenario';

/** Short titles of the demo ballots (deployments/ballots.json). */
export const ballotTitle: Record<string, string> = {
  smoke: 'First ballot',
  'divergent-injected': 'Divergent example',
  'after-redelegation': 'After redelegation',
};

/** On-screen notes of the demo ballots; the file's own `note` is the fallback for a label not listed here. */
const ballotNote: Record<string, string> = {
  smoke: 'Reserve against with 60, Growth for with 40',
  'divergent-injected': 'Injected divergent example: Reserve votes for despite its mandate',
  'after-redelegation': 'After redelegation: Growth 100 votes, Reserve 0',
};

export type Ballot = { label: string; proposalId: string; note: string };
export const ballots: Ballot[] = ballotsFile.ballots.map((b) => ({ ...b, note: ballotNote[b.label] ?? b.note }));
export const governor = ballotsFile.governor;

export type MandateView = {
  delegate: string;
  name: string;
  ens?: string;
  mandate: { version: number; minimumMonths: number; published: HcsRef; hash?: string } | null;
};
export type RowView = { verdict: Verdict; name: string; injected: boolean };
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

  // browser.ts does not expose the report: read the one cited by the first delegate rationale that has one.
  let report: TreasuryReport | null = null;
  for (const delegate of dir.delegates) {
    report = (await gatherEvidence(proposal, delegate, dir.reportTopic)).report;
    if (report) break;
  }

  return {
    source: 'live',
    proposal,
    report,
    mandates: mandates.map((m) => ({ delegate: m.delegate, name: nameFromEns(m.ens), ens: m.ens, mandate: m.mandate })),
    rows: verdicts.map((verdict) => ({
      verdict,
      name: nameFromEns(verdict.ens),
      // Only this ballot carries a vote deliberately against the mandate (scripts/smoke-vote.mjs --diverge).
      injected: ballot.label === 'divergent-injected' && verdict.status === 'divergent',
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
      name: verdict.status === 'pending' ? '—' : delegateName(verdict.recorded.delegate),
    })),
  };
}

export function remainingMonths(view: BallotView): string | null {
  if (!view.report) return null;
  const { treasury, monthlyCosts } = view.report;
  return ((BigInt(treasury) - BigInt(view.proposal.allocation)) / BigInt(monthlyCosts)).toString();
}
