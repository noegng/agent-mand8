// Adaptateur d'affichage du scénario local partagé (packages/types, contrats v1).
// En AM_MODE=local, le web lit packages/types/fixtures/local.json ; ensuite l'API du vérificateur (Dev A).
import scenario from '../../../packages/types/fixtures/local.json';
import type { LocalScenario, Mandate, Verdict, Vote } from '../../../packages/types/src';

export type { Mandate, Verdict, Vote };
export const local = scenario as LocalScenario;

// Noms affichés en attendant la résolution ENS des délégués (Dev A, docs/interfaces.md).
const displayNames: Record<string, string> = {
  '0x000000000000000000000000000000000000000a': 'Réserve',
  '0x000000000000000000000000000000000000000b': 'Croissance',
};
export const delegateName = (address: string) => displayNames[address] ?? `${address.slice(0, 6)}…${address.slice(-4)}`;

export type VerdictRow = { verdict: Verdict; injected: boolean };

/**
 * Verdicts du scénario, plus un exemple divergent dérivé du premier verdict fidèle
 * (vote enregistré inversé). Exigé par docs/demo-flow.md, toujours étiqueté « injecté » à l'écran.
 */
export function verdictRows(s: LocalScenario): VerdictRow[] {
  const rows: VerdictRow[] = s.verdicts.map((verdict) => ({ verdict, injected: false }));
  const source = s.verdicts.find((v) => v.status === 'faithful');
  if (source && source.status === 'faithful') {
    const flipped: Vote = source.expected === 'for' ? 'against' : 'for';
    rows.push({
      verdict: { ...source, status: 'divergent', recorded: { ...source.recorded, vote: flipped } },
      injected: true,
    });
  }
  return rows;
}

export function remainingMonths(s: LocalScenario): bigint {
  return (BigInt(s.report.treasury) - BigInt(s.proposal.allocation)) / BigInt(s.report.monthlyCosts);
}

export const fromSeconds = (seconds: string) => new Date(Number(seconds.split('.')[0]) * 1000);
