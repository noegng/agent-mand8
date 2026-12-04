// Un délégué sur un scrutin, avec les adaptateurs réels : rassemble les pièces au snapshot puis
// lance runDelegate. Utilisé par le test de fumée (cli.ts) et par startDelegates (main.ts).

import { currentMandate, latestReport } from "./evidence.ts";
import { runDelegate, type DelegateInput, type Model, type Outcome } from "./vote.ts";
import { EthersChain } from "./adapters/chain.ts";
import { HcsJournal } from "./adapters/journal.ts";
import { RuleModel } from "./adapters/model.ts";
import { topicMessages } from "./adapters/mirror.ts";
import type { CreatedProposal } from "./adapters/governor.ts";

/** Contrat docs/interfaces.md, « Agents (Dev B → back) ». */
export type DelegateConfig = { name: string; accountId: string; privateKey: string; topic: string };
export type AgentsConfig = {
  governor: string; reportTopic: string; delegates: DelegateConfig[]; model?: Model;
  /** Destinataires autorisés des transferts (adresses EVM). Hors liste : abstention `unknown-action`. */
  beneficiaries?: string[];
};

export type DelegateResult = Outcome | { status: "no-mandate"; delegate: string };

/** Pièces du vote au snapshot : mandat en vigueur de cette adresse et dernier rapport, ou null sans mandat. */
export async function gatherInput(config: AgentsConfig, delegate: DelegateConfig, address: string, proposal: CreatedProposal): Promise<DelegateInput | null> {
  const [own, reports] = await Promise.all([topicMessages(delegate.topic), topicMessages(config.reportTopic)]);
  const mandate = currentMandate(own, address, proposal.snapshotSeconds);
  if (!mandate) return null;
  return { mandate, proposal, report: latestReport(reports, proposal.snapshotSeconds) };
}

export async function voteOn(config: AgentsConfig, delegate: DelegateConfig, proposal: CreatedProposal): Promise<DelegateResult> {
  const chain = new EthersChain(config.governor, delegate.privateKey);
  const journal = new HcsJournal(delegate.topic, delegate.accountId, delegate.privateKey);
  try {
    // L'adresse vient de la clé : un mandat publié pour une autre adresse ne s'applique pas à ce compte.
    const input = await gatherInput(config, delegate, chain.address, proposal);
    if (!input) return { status: "no-mandate", delegate: chain.address };
    return await runDelegate(input, { chain, journal, model: config.model ?? new RuleModel() });
  } finally {
    journal.close();
  }
}
