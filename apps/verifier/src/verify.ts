// Vérificateur (docs/spec.md étape 5) : rejoue un vote contre le mandat en vigueur au snapshot.
// Fonction pure : les adaptateurs (mirror node, Governor) rassemblent les pièces, verify tranche.

import type { Mandate, Proposal, RecordedVote, TreasuryReport, Verdict, VoteRationale } from "../../../packages/types/src/index.ts";
import { expectedVote } from "../../../packages/mandate/src/index.ts";

/** reportId d'une justification qui ne s'appuie sur aucun rapport (apps/agent). */
export const NO_REPORT = "none";
type MissingEvidence = "vote" | "mandate" | "report" | "rationale"; // packages/types après #10

export type Evidence = {
  proposal: Proposal;
  /** Tous les mandats publiés par le délégué, dans n'importe quel ordre. */
  mandates: Mandate[];
  report: TreasuryReport | null;
  rationale: VoteRationale | null;
  /** Événement VoteCast, avec la raison passée à castVoteWithReason. */
  vote: { recorded: RecordedVote; reason: string } | null;
};

export function verify(evidence: Evidence): Verdict {
  const { proposal, report, rationale, vote } = evidence;
  const mandate = mandateAtSnapshot(evidence.mandates, proposal.snapshotSeconds);
  const missing: MissingEvidence[] = [];
  if (!vote) missing.push("vote");
  if (!mandate) missing.push("mandate");
  if (!rationale || (vote && !cites(vote.reason, rationale))) missing.push("rationale");
  // Le rapport n'est attendu que si la justification en cite un.
  else if (rationale.reportId !== NO_REPORT && !report) missing.push("report");
  if (!vote || !mandate || !rationale || missing.length) return { status: "pending", missing };

  const decision = expectedVote(mandate, proposal, report);
  return {
    status: vote.recorded.vote === decision.vote ? "faithful" : "divergent",
    expected: decision.vote,
    recorded: vote.recorded,
    mandate: mandate.published,
    reportId: rationale.reportId,
    clause: decision.clause,
  };
}

/** Raison on-chain convenue (#8) : `hcs:<topicId>/<sequence> <vote> (<clause>)`. */
export function parseReason(reason: string): { topicId: string; sequence: string } | null {
  const match = /^hcs:(\d+\.\d+\.\d+)\/(\d+) /.exec(reason);
  return match ? { topicId: match[1]!, sequence: match[2]! } : null;
}

function cites(reason: string, rationale: VoteRationale): boolean {
  const ref = parseReason(reason);
  return !!ref && ref.topicId === rationale.published.topicId && ref.sequence === rationale.published.sequence;
}

/** Horodatage HCS « secondes.nanosecondes » en nanosecondes, pour comparer sans flottant. */
function nanos(consensusTimestamp: string): bigint {
  const [seconds, fraction = ""] = consensusTimestamp.split(".");
  return BigInt(seconds!) * 1_000_000_000n + BigInt(fraction.padEnd(9, "0").slice(0, 9));
}

/** Convention v1 : le dernier mandat publié strictement avant le début de la seconde du snapshot. */
export function mandateAtSnapshot(mandates: Mandate[], snapshotSeconds: string): Mandate | null {
  const cutoff = BigInt(snapshotSeconds) * 1_000_000_000n;
  let best: Mandate | null = null;
  for (const m of mandates) {
    const at = nanos(m.published.consensusTimestamp);
    if (at < cutoff && (!best || at > nanos(best.published.consensusTimestamp))) best = m;
  }
  return best;
}
