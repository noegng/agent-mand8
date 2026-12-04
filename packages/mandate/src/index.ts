// Règle pure du mandat : à partir du mandat publié, de la proposition décodée et du rapport
// de trésorerie, calcule le vote attendu. Utilisée par le délégué (avant signature) et par le
// vérificateur (pour recalculer le verdict). Aucune E/S, aucun état, aucune horloge : tout se
// juge au snapshot de la proposition, donc agent et vérificateur obtiennent la même décision.
//
// Formats : packages/types (contrats v1, docs/interfaces.md, figés le 3 déc.).

import type { Clause, Mandate, Proposal, TreasuryReport, Vote } from "../../types/src/index.ts";

export type { Clause, Vote };

/** Convention v1 : un rapport est valable 30 jours avant le snapshot (docs/interfaces.md). */
export const REPORT_VALIDITY_SECONDS = 30 * 86_400;


export type Decision = { vote: Vote; clause: Clause; reason: string };

/**
 * @param proposal `null` quand l'action du Governor n'a pas pu être décodée comme une
 *                 allocation reconnue (cible inconnue) : abstention motivée.
 * @param report   `null` quand aucun rapport valide n'est disponible.
 */
export function expectedVote(
  mandate: Mandate,
  proposal: Proposal | null,
  report: TreasuryReport | null,
): Decision {
  // Ordre des abstentions : du plus structurel au plus factuel, pour une clause stable.
  // « unknown » : le décodage n'a pas reconnu l'action prévue (autre fonction, plusieurs cibles, ou
  // transfert vers un destinataire hors de la liste publiée sur ENS, `hedera-beneficiaries`).
  if (proposal == null || proposal.asset === "unknown") {
    return abstain("unknown-action", "action de la proposition non reconnue");
  }
  if (report == null) {
    return abstain("missing-report", "aucun rapport de trésorerie");
  }
  if (report.asset !== proposal.asset) {
    return abstain("asset-mismatch", `rapport sur ${report.asset}, allocation sur ${proposal.asset}`);
  }
  // Convention v1 : comme le mandat, le rapport doit précéder strictement la seconde du snapshot.
  const ageSeconds = BigInt(proposal.snapshotSeconds) - BigInt(report.asOf);
  if (ageSeconds <= 0n) {
    return abstain("report-after-snapshot", `rapport daté de ${report.asOf}, snapshot à ${proposal.snapshotSeconds}`);
  }
  if (ageSeconds > BigInt(REPORT_VALIDITY_SECONDS)) {
    return abstain("stale-report", `rapport de ${ageSeconds / 86_400n} j au snapshot, maximum 30 j`);
  }
  const monthlyCosts = BigInt(report.monthlyCosts);
  if (monthlyCosts <= 0n) {
    return abstain("invalid-report", `dépenses mensuelles non positives (${monthlyCosts})`);
  }

  const remaining = BigInt(report.treasury) - BigInt(proposal.allocation);
  const months = BigInt(mandate.minimumMonths);
  const required = months * monthlyCosts;
  const covered = remaining >= required;
  return {
    vote: covered ? "for" : "against",
    clause: "minimum-reserve",
    reason: `réserve restante ${remaining} ${covered ? ">=" : "<"} seuil ${required} (${months} mois × ${monthlyCosts})`,
  };
}

function abstain(clause: Clause, reason: string): Decision {
  return { vote: "abstain", clause, reason };
}

export type Guard = { allowed: true; vote: Vote } | { allowed: false; reason: string };

/**
 * Garde-fou avant signature : le vote proposé par le modèle n'est signé que s'il
 * coïncide avec la règle chiffrée. Sinon le délégué ne signe pas et journalise le refus.
 */
export function guardVote(proposed: Vote, decision: Decision): Guard {
  if (proposed === decision.vote) return { allowed: true, vote: proposed };
  return {
    allowed: false,
    reason: `modèle "${proposed}" ≠ règle "${decision.vote}" (clause ${decision.clause} : ${decision.reason})`,
  };
}

/** Paramètre `support` de castVoteWithReason (GovernorCountingSimple). */
export function toSupport(vote: Vote): 0 | 1 | 2 {
  return vote === "against" ? 0 : vote === "for" ? 1 : 2;
}
