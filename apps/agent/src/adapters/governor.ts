// Lecture du Governor OpenZeppelin sur Hedera testnet : propositions (logs du mirror) et état (Hashio).
// Décodage de la proposition aligné sur readProposal de apps/verifier/src/sources.ts : l'agent et le
// vérificateur doivent lire la même allocation, sinon un vote fidèle paraîtrait divergent.

import { Contract, Interface, JsonRpcProvider, Network, type ContractRunner } from "ethers";
import type { Proposal } from "../../../../packages/types/src/index.ts";
import { contractLogs } from "./mirror.ts";

export const HASHIO = process.env.AM_HEDERA_RPC ?? "https://testnet.hashio.io/api";

export const GOVERNOR_ABI = [
  "function hasVoted(uint256 proposalId, address account) view returns (bool)",
  "function state(uint256 proposalId) view returns (uint8)",
  "function castVoteWithReason(uint256 proposalId, uint8 support, string reason) returns (uint256)",
  "event ProposalCreated(uint256 proposalId, address proposer, address[] targets, uint256[] values, string[] signatures, bytes[] calldatas, uint256 voteStart, uint256 voteEnd, string description)",
  "event VoteCast(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason)",
];
export const governorInterface = new Interface(GOVERNOR_ABI);
const tokenInterface = new Interface(["function transfer(address to, uint256 amount) returns (bool)"]);

/** États du Governor OpenZeppelin (IGovernor.ProposalState). */
export const PROPOSAL_STATE = ["Pending", "Active", "Canceled", "Defeated", "Succeeded", "Queued", "Expired", "Executed"] as const;

/** Un seul fournisseur Hashio : réseau fixé (pas de eth_chainId à chaque appel), pas de lots JSON-RPC. */
export const provider = new JsonRpcProvider(HASHIO, Network.from(296), { staticNetwork: true, batchMaxCount: 1 });

export function governorContract(address: string, runner: ContractRunner = provider) {
  return new Contract(address, GOVERNOR_ABI, runner);
}

export type CreatedProposal = Proposal & { voteEnd: string; description: string };

/**
 * Destinataires autorisés d'un transfert (`beneficiaries`, en minuscules). Un transfert vers une autre adresse
 * est une action inconnue : la règle s'abstient (`unknown-action`). Sans liste, aucun contrôle (test de fumée).
 * Même contrôle dans le vérificateur, qui lit la liste sur ENS (`hedera-beneficiaries`).
 */
function toProposal(governor: string, log: { topics: string[]; data: string }, beneficiaries?: string[]): CreatedProposal | null {
  const parsed = governorInterface.parseLog(log);
  if (parsed?.name !== "ProposalCreated") return null;
  const { proposalId, targets, calldatas, voteStart, voteEnd, description } = parsed.args;
  let call: ReturnType<typeof tokenInterface.parseTransaction> = null;
  try { call = calldatas[0] ? tokenInterface.parseTransaction({ data: calldatas[0] }) : null; } catch { call = null; }
  const transfer = call?.name === "transfer"
    && (!beneficiaries || beneficiaries.includes(String(call.args[0]).toLowerCase()));
  return {
    governor: governor.toLowerCase(),
    proposalId: proposalId.toString(),
    snapshotSeconds: voteStart.toString(),
    // Le MVP ne reconnaît qu'une action : transfer(bénéficiaire, montant) sur le jeton de trésorerie.
    asset: transfer && targets.length === 1 ? String(targets[0]).toLowerCase() : "unknown",
    allocation: transfer ? call!.args[1].toString() : "0",
    voteEnd: voteEnd.toString(),
    description,
  };
}

const PROPOSAL_CREATED = governorInterface.getEvent("ProposalCreated")!.topicHash;

/** Propositions créées sur ce Governor, de la plus récente à la plus ancienne. */
export async function* proposals(governor: string, beneficiaries?: string[]): AsyncGenerator<CreatedProposal> {
  for await (const log of contractLogs(governor)) {
    if (log.topics[0] !== PROPOSAL_CREATED) continue;
    const proposal = toProposal(governor, log, beneficiaries);
    if (proposal) yield proposal;
  }
}

export async function readProposal(governor: string, proposalId: string, beneficiaries?: string[]): Promise<CreatedProposal | null> {
  for await (const p of proposals(governor, beneficiaries)) if (p.proposalId === proposalId) return p;
  return null;
}

export async function proposalState(governor: string, proposalId: string): Promise<(typeof PROPOSAL_STATE)[number]> {
  return PROPOSAL_STATE[Number(await governorContract(governor).state(proposalId))] ?? "Pending";
}

/**
 * Scrutins dont la fenêtre de vote n'est pas finie. Les logs arrivent du plus récent au plus ancien et
 * la durée de vote est fixe : on s'arrête au premier scrutin clos, sans parcourir tout l'historique.
 */
export async function openProposals(governor: string, nowSeconds: number, beneficiaries?: string[]): Promise<CreatedProposal[]> {
  const open: CreatedProposal[] = [];
  for await (const p of proposals(governor, beneficiaries)) {
    if (BigInt(p.voteEnd) <= BigInt(nowSeconds)) break;
    open.push(p);
  }
  return open;
}
