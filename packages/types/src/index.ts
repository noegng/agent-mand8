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
export type Verdict =
  | { status: "pending"; missing: string[] }
  | { status: "faithful" | "divergent"; expected: Vote; recorded: RecordedVote;
      mandate: HcsRef; reportId: string; clause: string };
export interface LocalScenario {
  mode: "local";
  proposal: Proposal;
  report: TreasuryReport;
  mandates: Mandate[];
  rationales: VoteRationale[];
  verdicts: Verdict[];
}
