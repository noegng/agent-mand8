// Adaptateur d'affichage du scénario local partagé (packages/types, contrats v1).
// En AM_MODE=local, le web lit packages/types/fixtures/local.json ; ensuite l'API du vérificateur (Dev A).
import scenario from '../../../packages/types/fixtures/local.json';
import type { Clause, LocalScenario, Mandate, MissingEvidence, Verdict, Vote } from '../../../packages/types/src';

export type { Clause, Mandate, MissingEvidence, Verdict, Vote };
export const local = scenario as LocalScenario;

// Noms affichés en attendant la résolution ENS des délégués (Dev A, docs/interfaces.md).
const displayNames: Record<string, string> = {
  '0x000000000000000000000000000000000000000a': 'Réserve',
  '0x000000000000000000000000000000000000000b': 'Croissance',
};
export const delegateName = (address: string) => displayNames[address] ?? `${address.slice(0, 6)}…${address.slice(-4)}`;

export type VerdictRow = { verdict: Verdict; injected: boolean };

/** Verdicts du scénario, puis l'exemple divergent de la fixture, toujours étiqueté « injecté » (docs/demo-flow.md). */
export function verdictRows(s: LocalScenario): VerdictRow[] {
  return [...s.verdicts.map((verdict) => ({ verdict, injected: false })), { verdict: s.divergentExample, injected: true }];
}

// Libellés des identifiants stables de packages/types (docs/interfaces.md : l'interface fait le libellé).
export const clauseLabel: Record<Clause, string> = {
  'minimum-reserve': 'réserve minimale',
  'unknown-action': 'action non reconnue',
  'missing-report': 'rapport absent',
  'asset-mismatch': 'rapport sur un autre actif',
  'report-after-snapshot': 'rapport postérieur au snapshot',
  'stale-report': 'rapport de plus de 30 jours',
  'invalid-report': 'rapport invalide',
};

export const missingLabel: Record<MissingEvidence, string> = {
  vote: 'vote',
  mandate: 'mandat',
  report: 'rapport',
  rationale: 'justification',
};

export function remainingMonths(s: LocalScenario): bigint {
  return (BigInt(s.report.treasury) - BigInt(s.proposal.allocation)) / BigInt(s.report.monthlyCosts);
}

export const fromSeconds = (seconds: string) => new Date(Number(seconds.split('.')[0]) * 1000);
