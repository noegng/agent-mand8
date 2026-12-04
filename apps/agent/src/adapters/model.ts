// Adaptateurs du port Model (../vote.ts) : décision n°6, Claude Haiku 5.5, contrat dans docs/plan.md (4 déc.).
//
// - RuleModel : sans LLM. Vote de la règle chiffrée, explication rédigée à partir des mêmes chiffres.
// - ClaudeModel : le modèle lit les faits (mandat, proposition, rapport) et les règles, puis propose un vote
//   et l'explique. Garde-fou avant signature : si son vote diffère de la règle, on signe la règle et
//   l'explication le dit. Erreur d'API, refus ou réponse invalide : repli sur RuleModel pour ce vote.
// - modelFromEnv : ClaudeModel si ANTHROPIC_API_KEY est présente, sinon RuleModel.
//
// Le SDK n'est chargé qu'au premier appel réel : npm test (CI sans dépendances) n'appelle jamais le modèle.

import { expectedVote, type Decision } from "../../../../packages/mandate/src/index.ts";
import type { DelegateInput, Model } from "../vote.ts";
import type { Vote } from "../../../../packages/types/src/index.ts";
import { fitExplanation } from "../envelope.ts";

type Proposed = { vote: Vote; explanation: string };

export class RuleModel implements Model {
  async decide({ mandate, proposal, report }: DelegateInput): Promise<Proposed> {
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

/** Envoie le prompt au modèle et renvoie son texte JSON, ou null s'il n'a rien produit (refus, coupure). */
export type Ask = (prompt: string) => Promise<string | null>;

export type ClaudeModelOptions = {
  /** Identifiant du modèle (AM_MODEL), claude-haiku-5-5 par défaut. */
  model?: string;
  /** Appel au modèle ; par défaut le SDK Anthropic. Injecté dans les tests. */
  ask?: Ask;
  /** Raison d'un repli sur la règle seule (journal du back). */
  onFallback?: (reason: string) => void;
};

export const DEFAULT_MODEL = "claude-haiku-5-5";
const VOTES: Vote[] = ["for", "against", "abstain"];

const SYSTEM =
  "You are a DAO voting delegate bound by a public mandate. Decide how to vote on a treasury proposal " +
  "using only the facts given, then explain the decision to token holders in plain English.";

const SCHEMA = {
  type: "object",
  properties: {
    vote: { type: "string", enum: VOTES },
    explanation: { type: "string", description: "2 or 3 sentences, under 450 characters, citing the figures." },
  },
  required: ["vote", "explanation"],
  additionalProperties: false,
};

/** Faits et règles du mandat ; le modèle ne reçoit pas la réponse attendue, il la calcule. */
export function votePrompt({ mandate, proposal, report }: DelegateInput): string {
  const reportLines = report
    ? [
        `- id: ${report.id}, source: ${report.source}`,
        `- asset: ${report.asset}`,
        `- treasury balance: ${report.treasury}`,
        `- monthly costs: ${report.monthlyCosts}`,
        `- published at (unix seconds): ${report.asOf}`,
      ]
    : ["- none available"];
  return [
    "Mandate:",
    `- keep at least ${mandate.minimumMonths} months of expenses in the treasury after any commitment`,
    `- on missing or invalid evidence: ${mandate.onMissingEvidence}`,
    "",
    "Proposal:",
    `- commit ${proposal.allocation} of asset ${proposal.asset} from the treasury`,
    `- snapshot (unix seconds): ${proposal.snapshotSeconds}`,
    "",
    "Treasury report:",
    ...reportLines,
    "",
    "Rules, in order:",
    "1. Abstain if there is no report, if the report asset differs from the proposal asset, if the report was not published strictly before the snapshot, if it is older than 30 days at the snapshot, or if monthly costs are not positive.",
    "2. Otherwise compute remaining = treasury balance - commitment. Vote for if remaining >= minimum months x monthly costs, else against.",
    "",
    "Answer with the vote and a short explanation that cites the figures you used.",
  ].join("\n");
}

function parse(text: string | null): Proposed | null {
  if (!text) return null;
  try {
    const body = JSON.parse(text);
    if (!VOTES.includes(body?.vote) || typeof body.explanation !== "string" || !body.explanation.trim()) return null;
    return { vote: body.vote, explanation: body.explanation.trim() };
  } catch {
    return null;
  }
}

/** Appel par défaut : SDK officiel, sortie structurée, 30 s par tentative, une seule nouvelle tentative. */
function anthropicAsk(model: string): Ask {
  let client: Promise<import("@anthropic-ai/sdk").default> | null = null;
  return async (prompt) => {
    client ??= import("@anthropic-ai/sdk").then(({ default: Anthropic }) => new Anthropic({ timeout: 30_000, maxRetries: 1 }));
    const response = await (await client).messages.create({
      model,
      max_tokens: 4_000,
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
      output_config: { format: { type: "json_schema", schema: SCHEMA } },
    });
    if (response.stop_reason !== "end_turn") return null; // refusal, max_tokens… : pas de réponse exploitable
    const text = response.content.find((block) => block.type === "text");
    return text?.type === "text" ? text.text : null;
  };
}

export class ClaudeModel implements Model {
  readonly model: string;
  private readonly ask: Ask;
  private readonly onFallback: (reason: string) => void;
  private readonly rule = new RuleModel();

  constructor(options: ClaudeModelOptions = {}) {
    this.model = options.model || DEFAULT_MODEL;
    this.ask = options.ask ?? anthropicAsk(this.model);
    this.onFallback = options.onFallback ?? ((reason) => console.warn(`[model] repli sur la règle seule : ${reason}`));
  }

  async decide(input: DelegateInput): Promise<Proposed> {
    const decision: Decision = expectedVote(input.mandate, input.proposal, input.report);
    let proposed: Proposed | null;
    try {
      proposed = parse(await this.ask(votePrompt(input)));
      if (!proposed) this.onFallback(`réponse inexploitable de ${this.model} (refus, coupure ou format invalide)`);
    } catch (e) {
      proposed = null;
      this.onFallback(`${this.model} : ${e instanceof Error ? e.message : String(e)}`);
    }
    if (!proposed) return this.rule.decide(input);

    if (proposed.vote !== decision.vote) {
      // Garde-fou avant signature : la règle chiffrée tranche, l'explication le dit.
      const rule = await this.rule.decide(input);
      return {
        vote: decision.vote,
        explanation: fitExplanation(
          `Rule guard: the model proposed ${proposed.vote}, but clause ${decision.clause} requires ${decision.vote}. ` +
            rule.explanation.replace(/^Rule-only \(no LLM\): /, ""),
        ),
      };
    }
    return { vote: proposed.vote, explanation: fitExplanation(proposed.explanation) };
  }
}

/** ClaudeModel si ANTHROPIC_API_KEY est présente (non vide), sinon RuleModel. */
export function modelFromEnv(env: Record<string, string | undefined> = process.env): Model {
  return env.ANTHROPIC_API_KEY ? new ClaudeModel({ model: env.AM_MODEL }) : new RuleModel();
}
