// Adaptateur Model sans LLM, en attendant le choix du fournisseur (Claude ou Free-pi, decisions.md n°6).
// Le vote est celui de la règle chiffrée ; l'explication est rédigée à partir des mêmes chiffres et dit
// explicitement qu'aucun modèle n'a été appelé. Pur : testé en CI. Un adaptateur LangChain le remplacera
// sans toucher à runDelegate (port Model de ../vote.ts).

import { expectedVote } from "../../../../packages/mandate/src/index.ts";
import type { DelegateInput, Model } from "../vote.ts";
import type { Vote } from "../../../../packages/types/src/index.ts";

export class RuleModel implements Model {
  async decide({ mandate, proposal, report }: DelegateInput): Promise<{ vote: Vote; explanation: string }> {
    const decision = expectedVote(mandate, proposal, report);
    if (decision.clause !== "minimum-reserve" || !report) {
      return { vote: decision.vote, explanation: `Rule-only (no LLM): abstain, ${decision.clause}: ${decision.reason}.` };
    }
    const remaining = (BigInt(report.treasury) - BigInt(proposal.allocation)) / BigInt(report.monthlyCosts);
    return {
      vote: decision.vote,
      explanation:
        `Rule-only (no LLM): ${decision.vote}. Committing ${proposal.allocation} of a ${report.treasury} treasury ` +
        `leaves ${remaining} months of expenses (${report.monthlyCosts}/month); this mandate keeps a minimum ${mandate.minimumMonths} months.`,
    };
  }
}
