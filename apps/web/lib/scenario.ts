// Display adapter for the shared local scenario (packages/types, v1 contracts).
// In AM_MODE=local, the web reads packages/types/fixtures/local.json; otherwise the verifier API (Dev A).
import scenario from '../../../packages/types/fixtures/local.json';
import type { Clause, LocalScenario, Mandate, MissingEvidence, Verdict, Vote } from '../../../packages/types/src';

export type { Clause, Mandate, MissingEvidence, Verdict, Vote };
export const local = scenario as LocalScenario;

// Names of the local scenario's delegates (the live view resolves them through ENS).
const displayNames: Record<string, string> = {
  '0x000000000000000000000000000000000000000a': 'Reserve',
  '0x000000000000000000000000000000000000000b': 'Growth',
};
export const delegateName = (address: string) => displayNames[address] ?? `${address.slice(0, 6)}…${address.slice(-4)}`;

export type VerdictRow = { verdict: Verdict; injected: boolean };

/** The scenario's verdicts, then the fixture's divergent example, always labelled "injected" (docs/demo-flow.md). */
export function verdictRows(s: LocalScenario): VerdictRow[] {
  return [...s.verdicts.map((verdict) => ({ verdict, injected: false })), { verdict: s.divergentExample, injected: true }];
}

// Labels for the stable identifiers of packages/types (docs/interfaces.md: the interface owns the wording).
export const clauseLabel: Record<Clause, string> = {
  'minimum-reserve': 'minimum reserve',
  'unknown-action': 'unrecognised action',
  'missing-report': 'missing report',
  'asset-mismatch': 'report on another asset',
  'report-after-snapshot': 'report after the snapshot',
  'stale-report': 'report older than 30 days',
  'invalid-report': 'invalid report',
};

export const missingLabel: Record<MissingEvidence, string> = {
  vote: 'vote',
  mandate: 'mandate',
  report: 'report',
  rationale: 'rationale',
};

export function remainingMonths(s: LocalScenario): bigint {
  return (BigInt(s.report.treasury) - BigInt(s.proposal.allocation)) / BigInt(s.report.monthlyCosts);
}

export const fromSeconds = (seconds: string) => new Date(Number(seconds.split('.')[0]) * 1000);
