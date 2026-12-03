// Wire format for the local demo. Amounts and vote weights use decimal integer strings.
export type Vote = "against" | "for" | "abstain";
export interface HcsRef {
  topicId: string;
  sequence: string;
  consensusTimestamp: string;
}
export interface Mandate {
  delegate: string;
  version: number;
  minimumMonths: number;
  onMissingEvidence: "abstain";
  published: HcsRef;
}
export interface TreasuryReport {
  id: string;
  source: string;
  asOf: string;
  asset: string;
  treasury: string;
  monthlyCosts: string;
}
export interface Proposal {
  governor: string;
  proposalId: string;
  snapshotSeconds: string;
  asset: string;
  allocation: string;
}
export interface VoteRationale {
  governor: string;
  proposalId: string;
  delegate: string;
  vote: Vote;
  mandate: HcsRef;
  reportId: string;
  explanation: string;
  published: HcsRef;
}
export interface RecordedVote {
  governor: string;
  proposalId: string;
  delegate: string;
  vote: Vote;
  weight: string;
  transactionHash: string;
}
/** Identifiants stables des clauses (règle dans packages/mandate) ; l'interface fait le libellé. */
export type Clause =
  | "minimum-reserve"
  | "unknown-action"
  | "missing-report"
  | "asset-mismatch"
  | "report-after-snapshot"
  | "stale-report"
  | "invalid-report";
/** Pièce manquante d'un verdict en attente. */
export type MissingEvidence = "vote" | "mandate" | "report" | "rationale";
export type Verdict =
  | { status: "pending"; missing: MissingEvidence[] }
  | { status: "faithful" | "divergent"; expected: Vote; recorded: RecordedVote;
      mandate: HcsRef; reportId: string; clause: Clause };
export interface LocalScenario {
  mode: "local";
  proposal: Proposal;
  report: TreasuryReport;
  mandates: Mandate[];
  rationales: VoteRationale[];
  verdicts: Verdict[];
  /** Vote divergent fictif pour la démo : toujours affiché avec l'étiquette « exemple injecté ». */
  divergentExample: Verdict;
}
