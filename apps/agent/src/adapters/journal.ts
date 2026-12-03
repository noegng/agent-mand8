// Adaptateur Journal : justifications sur le topic HCS du délégué, qui en détient la submit key.
// Pas de TDD (team-rules §5) : test de fumée sur testnet (src/cli.ts). Le format est testé dans envelope.ts.

import { Client, PrivateKey, TopicMessageSubmitTransaction } from "@hashgraph/sdk";
import type { VoteRationale } from "../../../../packages/types/src/index.ts";
import type { DraftRationale, Journal } from "../vote.ts";
import { rationaleMessage } from "../envelope.ts";
import { ownRationale } from "../evidence.ts";
import { topicMessages, waitForMessage } from "./mirror.ts";

export class HcsJournal implements Journal {
  readonly topicId: string;
  readonly client: Client;

  constructor(topicId: string, accountId: string, privateKeyHex: string) {
    this.topicId = topicId;
    const key = PrivateKey.fromStringECDSA(privateKeyHex.trim().replace(/^0x/, ""));
    this.client = Client.forTestnet().setOperator(accountId, key);
  }

  async findRationale(governor: string, proposalId: string, delegate: string): Promise<VoteRationale | null> {
    return ownRationale(await topicMessages(this.topicId), governor, proposalId, delegate);
  }

  /**
   * Publie puis attend que le message soit visible sur le mirror : une reprise juste après un crash
   * le retrouve alors par findRationale au lieu d'en publier un second. Si le mirror tarde au-delà
   * de 15 s, l'erreur fait échouer ce passage ; le suivant retrouvera la justification.
   */
  async publishRationale(draft: DraftRationale): Promise<VoteRationale> {
    const message = rationaleMessage(draft);
    const tx = await new TopicMessageSubmitTransaction({ topicId: this.topicId, message }).execute(this.client);
    const sequence = (await tx.getReceipt(this.client)).topicSequenceNumber!.toString();
    const published = await waitForMessage(this.topicId, sequence);
    const { type: _type, v: _v, ...sent } = JSON.parse(message);
    return { ...(sent as DraftRationale), published };
  }

  close(): void {
    this.client.close();
  }
}
