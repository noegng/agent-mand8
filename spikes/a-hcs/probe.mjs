import { Client, PrivateKey, TopicCreateTransaction, TopicMessageSubmitTransaction } from "@hashgraph/sdk";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

const mirror = "https://testnet.mirrornode.hedera.com/api/v1";
async function probe() {
  const account = process.env.HEDERA_EVM_ADDRESS;
  if (!/^0x[0-9a-f]{40}$/i.test(account ?? "")) throw new Error("HEDERA_EVM_ADDRESS requis");
  const res = await fetch(mirror + "/accounts/" + account, {signal: AbortSignal.timeout(8000)});
  if (!res.ok) throw new Error("Compte testnet : HTTP " + res.status);
  const {account: id} = await res.json();
  const key = PrivateKey.fromStringECDSA(process.env.HEDERA_PRIVATE_KEY);
  const client = Client.forTestnet().setOperator(id, key);
  try {
    const created = await new TopicCreateTransaction().setSubmitKey(key.publicKey).execute(client);
    const topic = (await created.getReceipt(client)).topicId.toString();
    console.log("Topic", topic, "transaction", created.transactionId.toString());
    const payload = JSON.stringify({kind: "mandate-spike", minimumMonths: 9, run: randomUUID()});
    const tx = await new TopicMessageSubmitTransaction({topicId: topic, message: payload}).execute(client);
    console.log("Envoi", tx.transactionId.toString());
    const sequence = (await tx.getReceipt(client)).topicSequenceNumber.toString();
    const url = mirror + "/topics/" + topic + "/messages/" + sequence;
    const start = performance.now();
    while (performance.now() - start < 60000) {
      const row = await fetch(url, {signal: AbortSignal.timeout(8000)});
      if (row.ok) {
        const message = await row.json();
        if (message.topic_id !== topic || String(message.sequence_number) !== sequence ||
            Buffer.from(message.message, "base64").toString() !== payload) throw new Error("Message inattendu");
        console.log({url, consensus: message.consensus_timestamp, millisecondsAfterReceipt: Math.round(performance.now()-start)});
        return;
      }
      if (row.status !== 404 && row.status !== 429 && row.status < 500) throw new Error("Mirror HTTP " + row.status);
      await delay(500);
    }
    throw new Error("Délai mirror dépassé. Vérifier " + url);
  } finally { client.close(); }
}
probe().catch(error => {
  console.error(error.cause?.code ?? error.message);
  process.exitCode = 1;
});
