// Adaptateur Chain : le Governor via ethers sur Hashio, signé par la clé ECDSA du délégué.
// Pas de TDD (team-rules §5) : test de fumée sur testnet (src/cli.ts).

import { Wallet, zeroPadValue } from "ethers";
import type { RecordedVote, Vote } from "../../../../packages/types/src/index.ts";
import type { Chain } from "../vote.ts";
import { contractLogs } from "./mirror.ts";
import { governorContract, governorInterface, provider } from "./governor.ts";

/** Plafond de gaz d'un vote : un castVoteWithReason consomme 80 à 97 k gaz sur la démo. */
export const VOTE_GAS_LIMIT = 150_000n;
const SUPPORT: Vote[] = ["against", "for", "abstain"];
const VOTE_CAST = governorInterface.getEvent("VoteCast")!.topicHash;

export class EthersChain implements Chain {
  readonly governor: string;
  readonly wallet: Wallet;

  constructor(governor: string, privateKeyHex: string) {
    this.governor = governor.toLowerCase();
    this.wallet = new Wallet(privateKeyHex.trim().startsWith("0x") ? privateKeyHex.trim() : `0x${privateKeyHex.trim()}`, provider);
  }

  get address(): string {
    return this.wallet.address.toLowerCase();
  }

  async hasVoted(proposalId: string, delegate: string): Promise<boolean> {
    return governorContract(this.governor).hasVoted(proposalId, delegate);
  }

  /** Le VoteCast du délégué pour ce scrutin, lu sur le mirror (null tant qu'il n'est pas indexé). */
  async findReceipt(proposalId: string, delegate: string): Promise<RecordedVote | null> {
    const voter = zeroPadValue(delegate, 32).toLowerCase();
    for await (const log of contractLogs(this.governor)) {
      if (log.topics[0] !== VOTE_CAST || log.topics[1]?.toLowerCase() !== voter) continue;
      const parsed = governorInterface.parseLog(log);
      if (parsed?.args.proposalId.toString() !== proposalId) continue;
      return this.recorded(proposalId, delegate, parsed.args.support, parsed.args.weight, log.transaction_hash);
    }
    return null;
  }

  async castVoteWithReason(proposalId: string, support: 0 | 1 | 2, reason: string): Promise<RecordedVote> {
    // Hashio refuse une transaction si le solde ne couvre pas gasLimit × prix du gaz : message clair avant.
    const [balance, fees] = await Promise.all([provider.getBalance(this.wallet.address), provider.getFeeData()]);
    const price = fees.maxFeePerGas ?? fees.gasPrice ?? 0n;
    if (balance < VOTE_GAS_LIMIT * price) {
      throw new Error(`solde HBAR insuffisant pour voter (${this.address}) : ${balance} wei, il faut ${VOTE_GAS_LIMIT * price} wei`);
    }
    const governor = governorContract(this.governor, this.wallet);
    const tx = await governor.castVoteWithReason(proposalId, support, reason, { gasLimit: VOTE_GAS_LIMIT });
    const receipt = await tx.wait(1, 120_000);
    if (!receipt || receipt.status !== 1) throw new Error(`vote en échec : ${tx.hash}`);
    for (const log of receipt.logs) {
      const parsed = governorInterface.parseLog(log);
      if (parsed?.name === "VoteCast") return this.recorded(proposalId, this.address, parsed.args.support, parsed.args.weight, receipt.hash);
    }
    throw new Error(`vote confirmé sans événement VoteCast : ${receipt.hash}`);
  }

  private recorded(proposalId: string, delegate: string, support: bigint, weight: bigint, hash: string): RecordedVote {
    return {
      governor: this.governor, proposalId, delegate: delegate.toLowerCase(),
      vote: SUPPORT[Number(support)]!, weight: weight.toString(), transactionHash: hash,
    };
  }
}
