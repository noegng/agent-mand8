// Données d'un scrutin pour l'affichage, en direct (vérificateur dans le navigateur, A1) ou en repli
// sur le scénario local. Les deux sources produisent la même BallotView : le rendu ne sait pas d'où
// viennent les données, il affiche seulement l'étiquette `source`.
import ballotsFile from '../../../deployments/ballots.json';
import { loadDirectory, loadMandates, loadVerdicts } from '../../verifier/src/browser.ts';
import { gatherEvidence, readProposal } from '../../verifier/src/sources.ts';
import type { HcsRef, TreasuryReport, Verdict } from '../../../packages/types/src/index.ts';
import { delegateName, local, verdictRows } from './scenario';

export type Ballot = { label: string; proposalId: string; note: string };
export const ballots: Ballot[] = ballotsFile.ballots;
export const governor = ballotsFile.governor;

/** Libellés courts des scrutins de démonstration (deployments/ballots.json). */
export const ballotTitle: Record<string, string> = {
  smoke: 'Premier scrutin',
  'divergent-injected': 'Exemple divergent',
  'after-redelegation': 'Après redélégation',
};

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

const ensNames: Record<string, string> = { reserve: 'Réserve', growth: 'Croissance' };
const nameFromEns = (ens: string) => ensNames[ens.split('.')[0]] ?? ens;

/** Lit un scrutin sur Hedera testnet et ENS (Sepolia), et recalcule les verdicts dans le navigateur. */
export async function loadBallot(ballot: Ballot): Promise<BallotView> {
  const [dir, proposal, mandates, verdicts] = await Promise.all([
    loadDirectory(),
    readProposal(governor as `0x${string}`, ballot.proposalId),
    loadMandates(governor, ballot.proposalId),
    loadVerdicts(governor, ballot.proposalId),
  ]);
  if (!proposal) throw new Error('proposition introuvable sur le mirror node');

  // Le rapport n'est pas exposé par browser.ts : on lit celui que cite la justification du premier délégué qui en a une.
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
      // Seul ce scrutin porte un vote volontairement contraire au mandat (scripts/smoke-vote.mjs --diverge).
      injected: ballot.label === 'divergent-injected' && verdict.status === 'divergent',
    })),
  };
}

/** Scénario local (packages/types/fixtures/local.json), affiché quand les sources sont indisponibles. */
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
