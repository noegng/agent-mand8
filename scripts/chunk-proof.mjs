// Proof that a rationale longer than 1,024 bytes survives HCS chunking (docs/jury-readiness.md, A1).
//
//   node --env-file=/path/to/.env chunk-proof.mjs
//
// Creates a throwaway topic (never a delegate's topic), submits one rationale-shaped message of about 2.5 KB,
// which the SDK splits into chunks, then reads it back twice: with scripts/lib.mjs and with the verifier that
// the browser runs (apps/verifier/src/sources.ts). Cost: about 0.4 test HBAR. Hedera testnet only.
import { TopicCreateTransaction, TopicMessageSubmitTransaction } from "@hashgraph/sdk";
import { MIRROR, accountId, ecdsaKey, envelope, hederaClient, readTopic } from "./lib.mjs";
import { topicMessages } from "../apps/verifier/src/sources.ts";

const key = ecdsaKey(process.env.HEDERA_PRIVATE_KEY);
const id = await accountId(process.env.HEDERA_EVM_ADDRESS);
const client = hederaClient(id, key);

const topic = (await (await new TopicCreateTransaction().setTopicMemo("agentic-markets chunk proof (test only)")
  .setSubmitKey(key.publicKey).execute(client)).getReceipt(client)).topicId.toString();
console.log("topic", topic);

const explanation = "CHUNK PROOF, NOT A VOTE. " + "Reserve keeps nine months of expenses; 70,000 would remain against a 90,000 floor. ".repeat(28);
const message = envelope("rationale", { governor: "0x0", proposalId: "0", delegate: "0x0", vote: "abstain",
  mandate: { topicId: topic, sequence: "0", consensusTimestamp: "0" }, reportId: "none", explanation });
const bytes = Buffer.byteLength(message);
const submit = await new TopicMessageSubmitTransaction({ topicId: topic, message }).setMaxChunks(10).execute(client);
await submit.getReceipt(client);
console.log("submitted", bytes, "bytes, expected chunks", Math.ceil(bytes / 1024));

// The mirror node indexes a few seconds after consensus.
let raw = [];
for (let i = 0; i < 30 && raw.length < Math.ceil(bytes / 1024); i++) {
  await new Promise(r => setTimeout(r, 2000));
  raw = (await (await fetch(`${MIRROR}/topics/${topic}/messages?order=asc`)).json()).messages ?? [];
}
console.log("mirror rows", raw.map(m => `seq ${m.sequence_number} chunk ${m.chunk_info?.number}/${m.chunk_info?.total}`).join(", "));

const [viaScripts] = await readTopic(topic);
const [viaVerifier] = await topicMessages(topic);
for (const [who, m] of [["scripts/lib.mjs", viaScripts], ["apps/verifier", viaVerifier]]) {
  const ok = m && m.explanation === explanation;
  console.log(who, ok ? "decoded" : "FAILED", m ? `${Buffer.byteLength(JSON.stringify({ type: m.type, v: m.v, ...m, published: undefined }))} bytes, reference seq ${m.published.sequence}` : "");
  if (!ok) process.exitCode = 1;
}
console.log("hashscan", `https://hashscan.io/testnet/topic/${topic}`);
client.close();
