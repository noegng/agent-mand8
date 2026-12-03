// Vote de fumée d'un délégué, sans modèle : la règle de packages/mandate décide, la justification est publiée
// sur le topic du délégué (format docs/interfaces.md), puis castVoteWithReason cite cette justification.
// Sert à produire de vrais votes testnet pour le vérificateur en attendant les agents (apps/agent, Dev B).
//
//   node --env-file=<.env> smoke-vote.mjs <reserve|growth> <proposalId> [--diverge]
//
// --diverge vote à l'opposé de la règle : c'est l'exemple divergent de la démo, à étiqueter comme injecté.
import { TopicMessageSubmitTransaction } from "@hashgraph/sdk";
import { Contract } from "ethers";
import assert from "node:assert/strict";
import { expectedVote, toSupport } from "../packages/mandate/src/index.ts";
import { DEPLOYMENT_FILE, STATE_FILE, HASHSCAN, loadJson, ecdsaKey, hederaClient, provider, evmWallet, confirmed,
  envelope, readTopic, GOVERNOR_ABI } from "./lib.mjs";

const [name, proposalId] = process.argv.slice(2);
const diverge = process.argv.includes("--diverge");
const d = await loadJson(DEPLOYMENT_FILE, null);
const state = await loadJson(STATE_FILE, null);
const delegate = d.delegates.find(g => g.name === name);
assert.ok(delegate && proposalId, "usage : smoke-vote.mjs <reserve|growth> <proposalId> [--diverge]");
const account = state.accounts[name];
const wallet = evmWallet(account.key);
assert.equal(wallet.address.toLowerCase(), delegate.address);
const governor = new Contract(d.governor, GOVERNOR_ABI, wallet);
const client = hederaClient(account.id, ecdsaKey(account.key));

try {
  if (await governor.hasVoted(proposalId, wallet.address)) { console.log(name, "a déjà voté"); process.exit(0); }
  // Le vote n'est accepté qu'une fois le scrutin ouvert (état Active = 1), après le délai de vote.
  for (let i = 0; (await governor.state(proposalId)) === 0n; i++) {
    if (i > 60) throw new Error("scrutin toujours en attente après 2 min");
    await new Promise(r => setTimeout(r, 2000));
  }
  const snapshotSeconds = (await governor.proposalSnapshot(proposalId)).toString();
  const proposal = { governor: d.governor, proposalId, snapshotSeconds, asset: d.token, allocation: process.env.AM_ALLOCATION ?? "30000" };

  // Mandat en vigueur : le dernier publié strictement avant la seconde du snapshot.
  const own = await readTopic(delegate.topic);
  const mandate = own.filter(m => m.type === "mandate" && BigInt(m.published.consensusTimestamp.split(".")[0]) < BigInt(snapshotSeconds)).at(-1);
  assert.ok(mandate, "aucun mandat publié avant le snapshot");
  // Rapport : le dernier publié avant le snapshot ; asOf = seconde de son consensus HCS (docs/interfaces.md).
  const reports = (await readTopic(d.reportTopic)).filter(m => m.type === "report")
    .map(r => ({ ...r, asOf: r.published.consensusTimestamp.split(".")[0] }))
    .filter(r => BigInt(r.asOf) < BigInt(snapshotSeconds));
  const report = reports.at(-1) ?? null;

  const decision = expectedVote(mandate, proposal, report);
  const vote = diverge ? (decision.vote === "against" ? "for" : "against") : decision.vote;
  const months = report ? (Number(report.treasury) - Number(proposal.allocation)) / Number(report.monthlyCosts) : null;
  const explanation = diverge
    ? `INJECTED DIVERGENT EXAMPLE: votes ${vote} although the mandate requires ${decision.vote} (${decision.reason}).`
    : `${decision.reason}. ${months === null ? "" : `${months} months of expenses would remain; mandate minimum: ${mandate.minimumMonths}.`}`.trim();

  // Reprise : une justification déjà publiée pour ce scrutin et ce vote est réutilisée, pas republiée.
  const previous = own.find(m => m.type === "rationale" && m.proposalId === proposalId && m.vote === vote);
  let sequence = previous?.published.sequence;
  if (sequence) console.log("justification déjà publiée", `${delegate.topic}/${sequence}`);
  else {
    const tx = await new TopicMessageSubmitTransaction({ topicId: delegate.topic, message: envelope("rationale", {
      governor: d.governor, proposalId, delegate: delegate.address, vote, mandate: mandate.published,
      reportId: report?.id ?? "none", explanation }) }).execute(client);
    sequence = (await tx.getReceipt(client)).topicSequenceNumber.toString();
    console.log("justification", `${delegate.topic}/${sequence}`, HASHSCAN + tx.transactionId);
  }

  const reason = `hcs:${delegate.topic}/${sequence} ${vote} (${decision.clause})`;
  await confirmed(`vote ${name} ${vote}`, await governor.castVoteWithReason(proposalId, toSupport(vote), reason));
  console.log(reason);
} finally {
  client.close();
  provider.destroy();
}
