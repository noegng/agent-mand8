// Règle pure du mandat : à partir du mandat publié, de l'action décodée de la proposition
// et du rapport de trésorerie, calcule le vote attendu. Utilisée par le délégué (avant signature)
// et par le vérificateur (pour recalculer le verdict). Aucune E/S, aucun état.
//
// Types locaux en attendant packages/types (contrats partagés, docs/interfaces.md) :
// ils y migreront une fois les contrats figés.

export type Vote = "for" | "against" | "abstain";

export type Mandate = {
  delegate: string;
  version: number;
  /** Mois de dépenses qui doivent rester en trésorerie après l'engagement. */
  minimumReserveMonths: bigint;
  /** Au-delà de cet âge (au moment de la décision), le rapport est périmé : abstention. */
  maxReportAgeDays: number;
};

/**
 * Action de la proposition, décodée depuis les calldata du Governor.
 * Le MVP ne reconnaît qu'un engagement de jetons de test ; tout le reste est "unknown".
 */
export type ProposalAction =
  | { kind: "allocation"; target: string; amount: bigint }
  | { kind: "unknown"; target: string };

export type TreasuryReport = {
  /** Plus petite unité du token. */
  treasury: bigint;
  monthlyCosts: bigint;
  /** Date du rapport, secondes Unix. */
  asOf: number;
  source: string;
};

export type Clause = "minimum-reserve" | "unknown-action" | "missing-report" | "stale-report" | "invalid-report";

export type Decision = { vote: Vote; clause: Clause; reason: string };

const DAY_SECONDS = 86_400;

/**
 * @param at instant de la décision (secondes Unix) : sert à juger si le rapport est périmé.
 *           Le vérificateur passe l'horodatage du VoteCast pour recalculer la même décision.
 */
export function expectedVote(
  mandate: Mandate,
  action: ProposalAction,
  report: TreasuryReport | null,
  at: number,
): Decision {
  // Ordre des abstentions : du plus structurel au plus factuel, pour une clause stable.
  if (action.kind !== "allocation") {
    return abstain("unknown-action", `action non reconnue sur ${action.target}`);
  }
  if (report == null) {
    return abstain("missing-report", "aucun rapport de trésorerie");
  }
  const ageSeconds = at - report.asOf;
  if (ageSeconds > mandate.maxReportAgeDays * DAY_SECONDS) {
    const days = Math.floor(ageSeconds / DAY_SECONDS);
    return abstain("stale-report", `rapport de ${days} j, maximum ${mandate.maxReportAgeDays} j`);
  }
  if (report.monthlyCosts <= 0n) {
    return abstain("invalid-report", `dépenses mensuelles non positives (${report.monthlyCosts})`);
  }

  const remaining = report.treasury - action.amount;
  const required = mandate.minimumReserveMonths * report.monthlyCosts;
  const covered = remaining >= required;
  return {
    vote: covered ? "for" : "against",
    clause: "minimum-reserve",
    reason: `réserve restante ${remaining} ${covered ? ">=" : "<"} seuil ${required} (${mandate.minimumReserveMonths} mois × ${report.monthlyCosts})`,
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
