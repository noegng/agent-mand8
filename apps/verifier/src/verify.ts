// Vérificateur (docs/spec.md étape 5) : rejoue un vote contre le mandat en vigueur au snapshot.
// Fonction pure : les adaptateurs (mirror node, Governor) rassemblent les pièces, verify tranche.

import type { HcsRef, Mandate, Proposal, RecordedVote, TreasuryReport, Verdict, VoteRationale } from "../../../packages/types/src/index.ts";
import { expectedVote } from "../../../packages/mandate/src/index.ts";

/** reportId d'une justification qui ne s'appuie sur aucun rapport (apps/agent). */
export const NO_REPORT = "none";
type MissingEvidence = "vote" | "mandate" | "report" | "rationale"; // packages/types après #10

export type Evidence = {
  proposal: Proposal;
  /** Tous les mandats publiés par le délégué, dans n'importe quel ordre. */
  mandates: Mandate[];
  /**
   * Rapport en vigueur au snapshot, choisi par le vérificateur sur le topic de la source (reportAtSnapshot), et non
   * celui que cite la justification : un délégué ne peut pas écarter un rapport gênant en citant « none » ou un autre.
   */
  report: TreasuryReport | null;
  rationale: VoteRationale | null;
  /** Événement VoteCast, avec la raison passée à castVoteWithReason. */
  vote: { recorded: RecordedVote; reason: string } | null;
};

/**
 * Verdict (contrat : docs/verification.md). Le vérificateur rejoue la règle avec SES pièces : le mandat en vigueur
 * au snapshot (mandateAtSnapshot) et le rapport en vigueur au snapshot. La justification n'entre pas dans le calcul,
 * mais elle doit porter sur ce vote : citée par la raison on-chain, même Governor, même proposition, même délégué,
 * même sens. Sinon le verdict reste en attente (`missing` liste les pièces absentes ou qui ne correspondent pas).
 */
export function verify(evidence: Evidence): Verdict {
  const { proposal, report, rationale } = evidence;
  const vote = evidence.vote && sameVote(evidence.vote.recorded, proposal) ? evidence.vote : null;
  const mandate = mandateAtSnapshot(evidence.mandates, proposal.snapshotSeconds);
  const missing: MissingEvidence[] = [];
  if (!vote) missing.push("vote");
  if (!mandate) missing.push("mandate");
  if (!rationale || (vote && !describes(rationale, vote))) missing.push("rationale");
  if (!vote || !mandate || !rationale || missing.length) return { status: "pending", missing };

  const decision = expectedVote(mandate, proposal, report);
  return {
    status: vote.recorded.vote === decision.vote ? "faithful" : "divergent",
    expected: decision.vote,
    recorded: vote.recorded,
    mandate: mandate.published,
    reportId: report?.id ?? NO_REPORT,
    clause: decision.clause,
  };
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function sameVote(recorded: RecordedVote, proposal: Proposal): boolean {
  return same(recorded.governor, proposal.governor) && recorded.proposalId === proposal.proposalId;
}

/** La justification citée par la raison du vote décrit bien ce vote-là. */
function describes(rationale: VoteRationale, vote: NonNullable<Evidence["vote"]>): boolean {
  const { recorded } = vote;
  return cites(vote.reason, rationale) && same(rationale.governor, recorded.governor)
    && rationale.proposalId === recorded.proposalId && same(rationale.delegate, recorded.delegate)
    && rationale.vote === recorded.vote;
}

/**
 * Convention v1 (docs/interfaces.md) : le dernier rapport publié strictement avant la seconde du snapshot, sur le topic
 * de la source ; son `asOf` est la seconde de son consensus HCS. Même choix que l'agent (apps/agent/src/evidence.ts).
 */
export function reportAtSnapshot(reports: (TreasuryReport & { published: HcsRef })[], snapshotSeconds: string): TreasuryReport | null {
  const cutoff = BigInt(snapshotSeconds) * 1_000_000_000n;
  let best: (TreasuryReport & { published: HcsRef }) | null = null;
  for (const r of reports) {
    const at = nanos(r.published.consensusTimestamp);
    if (at < cutoff && (!best || at > nanos(best.published.consensusTimestamp))) best = r;
  }
  if (!best) return null;
  const { published, ...report } = best;
  return { ...report, asOf: published.consensusTimestamp.split(".")[0]! };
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
