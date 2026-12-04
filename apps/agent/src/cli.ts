// Test de fumée d'un délégué sur un scrutin réel (Hedera testnet), avec les adaptateurs de production.
//
//   cd apps/agent && npm ci
//   node src/cli.ts <reserve|growth> <proposalId>             vote signé
//   node src/cli.ts <reserve|growth> <proposalId> --dry-run   décision du modèle seulement, rien n'est signé
//
// Modèle : Claude si ANTHROPIC_API_KEY est définie (AM_MODEL, claude-haiku-5-5 par défaut), sinon règle seule.
// Lit deployments/testnet.json (public) et state/testnet.json (clés de démo, hors git, fourni par Dev A).
// Relancé sur le même scrutin, il doit répondre « already-voted » sans rien republier.

import { readFileSync } from "node:fs";
import { Wallet } from "ethers";
import { gatherInput, voteOn, type AgentsConfig } from "./delegate.ts";
import { modelFromEnv } from "./adapters/model.ts";
import { proposalState, readProposal } from "./adapters/governor.ts";

const HASHSCAN = "https://hashscan.io/testnet";
const root = new URL("../../../", import.meta.url);
const json = (path: string) => JSON.parse(readFileSync(new URL(path, root), "utf8"));

const [name, proposalId, flag] = process.argv.slice(2);
const dryRun = flag === "--dry-run";
if (!name || !proposalId) {
  console.error("usage : node src/cli.ts <reserve|growth> <proposalId>");
  process.exit(2);
}

const deployment = json("deployments/testnet.json");
const state = json("state/testnet.json");
const entry = deployment.delegates.find((d: { name: string }) => d.name === name);
const account = state.accounts?.[name];
if (!entry || !account) throw new Error(`délégué inconnu : ${name}`);

const config: AgentsConfig = {
  governor: deployment.governor,
  reportTopic: deployment.reportTopic,
  delegates: [{ name, accountId: account.id, privateKey: account.key, topic: entry.topic }],
  beneficiaries: [deployment.secondHolder],
  model: modelFromEnv(),
};

const proposal = await readProposal(config.governor, proposalId, config.beneficiaries);
if (!proposal) throw new Error(`proposition introuvable sur le mirror : ${proposalId}`);

if (dryRun) {
  const delegate = config.delegates[0]!;
  const input = await gatherInput(config, delegate, new Wallet(delegate.privateKey.startsWith("0x") ? delegate.privateKey : `0x${delegate.privateKey}`).address, proposal);
  if (!input) throw new Error("aucun mandat en vigueur au snapshot");
  console.log(JSON.stringify(await config.model!.decide(input), null, 2));
  process.exit(0);
}

// Le Governor n'accepte le vote qu'une fois le scrutin ouvert (fin du délai de vote).
for (let i = 0; ; i++) {
  const current = await proposalState(config.governor, proposalId);
  if (current === "Active") break;
  if (current !== "Pending" || i >= 30) throw new Error(`scrutin non ouvert : ${current}`);
  await new Promise(r => setTimeout(r, 2_000));
}

const result = await voteOn(config, config.delegates[0]!, proposal);
console.log(JSON.stringify(result, null, 2));
if (result.status === "voted") {
  console.log("vote", `${HASHSCAN}/transaction/${result.receipt.transactionHash}`);
  console.log("justification", `${HASHSCAN}/topic/${result.rationale.published.topicId}`, `séquence ${result.rationale.published.sequence}`);
}
process.exit(result.status === "voted" || result.status === "already-voted" ? 0 : 1);
