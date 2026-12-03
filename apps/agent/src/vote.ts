// Cycle de vote d'un délégué IA (docs/spec.md étapes 3-4), indépendant du fournisseur de modèle
// et du client Hedera : la chaîne, le journal HCS et le modèle sont injectés.

import type { Mandate, Proposal, RecordedVote, TreasuryReport, Vote, VoteRationale } from "../../../packages/types/src/index.ts";
import { expectedVote, guardVote, toSupport } from "../../../packages/mandate/src/index.ts";

/** Governor sur Hedera EVM. */
export interface Chain {
  hasVoted(proposalId: string, delegate: string): Promise<boolean>;
  findReceipt(proposalId: string, delegate: string): Promise<RecordedVote | null>;
  castVoteWithReason(proposalId: string, support: 0 | 1 | 2, reason: string): Promise<RecordedVote>;
}

export type DraftRationale = Omit<VoteRationale, "published">;

/** Topic HCS des justifications. */
export interface Journal {
  findRationale(governor: string, proposalId: string, delegate: string): Promise<VoteRationale | null>;
  publishRationale(draft: DraftRationale): Promise<VoteRationale>;
}

/** Le modèle propose un vote et l'explique ; la règle chiffrée tranche avant signature. */
export interface Model {
  decide(input: DelegateInput): Promise<{ vote: Vote; explanation: string }>;
}

export type DelegateInput = { mandate: Mandate; proposal: Proposal; report: TreasuryReport | null };

export type Outcome =
  | { status: "voted"; receipt: RecordedVote; rationale: VoteRationale }
  | { status: "already-voted"; receipt: RecordedVote | null }
  | { status: "blocked"; reason: string };

/**
 * Un passage du délégué sur une proposition. Idempotent : relancé après un crash, il ne vote
 * jamais deux fois (hasVoted d'abord) et ne republie pas une justification déjà sur HCS.
 */
export async function runDelegate(
  input: DelegateInput,
  { chain, journal, model }: { chain: Chain; journal: Journal; model: Model },
): Promise<Outcome> {
  const { mandate, proposal, report } = input;
  const delegate = mandate.delegate;

  // 1. Reprise : un vote déjà enregistré clôt le passage, sans nouvelle transaction.
  if (await chain.hasVoted(proposal.proposalId, delegate)) {
    return { status: "already-voted", receipt: await chain.findReceipt(proposal.proposalId, delegate) };
  }

  const decision = expectedVote(mandate, proposal, report);

  // 2. Reprise après un crash entre publication et vote : la justification publiée fait foi.
  let rationale = await journal.findRationale(proposal.governor, proposal.proposalId, delegate);
  if (rationale && rationale.vote !== decision.vote) {
    return { status: "blocked", reason: `justification publiée "${rationale.vote}" ≠ règle "${decision.vote}"` };
  }

  // 3. Sinon : le modèle propose et explique, la règle chiffrée tranche avant toute publication.
  if (!rationale) {
    const proposed = await model.decide(input);
    const guard = guardVote(proposed.vote, decision);
    if (!guard.allowed) return { status: "blocked", reason: guard.reason };
    rationale = await journal.publishRationale({
      governor: proposal.governor,
      proposalId: proposal.proposalId,
      delegate,
      vote: guard.vote,
      mandate: mandate.published,
      reportId: report?.id ?? "none",
      explanation: proposed.explanation,
    });
  }

  // 4. Vote on-chain, la raison cite la justification HCS pour que le vérificateur les relie.
  const receipt = await chain.castVoteWithReason(proposal.proposalId, toSupport(rationale.vote), voteReason(rationale, decision.clause));
  return { status: "voted", receipt, rationale };
}

/** Raison courte passée à castVoteWithReason (lue dans l'événement VoteCast). */
export function voteReason(rationale: VoteRationale, clause: string): string {
  return `hcs:${rationale.published.topicId}/${rationale.published.sequence} ${rationale.vote} (${clause})`;
}
