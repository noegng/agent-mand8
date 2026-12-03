// Amorçage de la démo sur Hedera testnet (Dev A), reprenable : chaque étape réussie est notée dans
// state/testnet.json (ignoré par git) et sautée au lancement suivant.
//
//   node --env-file=<.env> bootstrap.mjs
//
// Le .env fournit HEDERA_PRIVATE_KEY / HEDERA_EVM_ADDRESS : un compte ECDSA de test alimenté. Il joue la
// détentrice (60 voix), paie les déploiements et tient le topic du rapport. Le script crée les comptes
// des deux délégués et du second détenteur, déploie le jeton et le Governor, ouvre les topics HCS,
// publie mandats et rapport, puis pose les délégations. Les noms ENS sont mis à jour par ens.mjs.
import { AccountCreateTransaction, Hbar, PrivateKey, TopicCreateTransaction, TopicMessageSubmitTransaction } from "@hashgraph/sdk";
import { ContractFactory, Contract } from "ethers";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { ROOT, STATE_FILE, DEPLOYMENT_FILE, HASHSCAN, loadJson, saveJson, ecdsaKey, accountId, hederaClient,
  provider, evmWallet, confirmed, envelope } from "./lib.mjs";

const VOTING_DELAY = Number(process.env.AM_VOTING_DELAY ?? 5);      // secondes
const VOTING_PERIOD = Number(process.env.AM_VOTING_PERIOD ?? 1800); // secondes
const SUPPLY = 100_100n, TREASURY = 100_000n, SECOND_HOLDER = 40n;
const MANDATES = { reserve: 9, growth: 6 };

const state = await loadJson(STATE_FILE, { network: "testnet", accounts: {}, steps: {} });
const save = () => saveJson(STATE_FILE, state);
async function step(name, run) {
  if (state.steps[name]) return state.steps[name];
  console.log(`— ${name}`);
  state.steps[name] = (await run()) ?? true;
  await save();
  return state.steps[name];
}

assert.equal((await provider.getNetwork()).chainId, 296n, "Hedera testnet attendu");
const operatorHex = process.env.HEDERA_PRIVATE_KEY;
const operatorKey = ecdsaKey(operatorHex);
const operatorId = await accountId(process.env.HEDERA_EVM_ADDRESS);
const operator = hederaClient(operatorId, operatorKey);
const holder = evmWallet(operatorHex);
assert.equal(holder.address.toLowerCase(), process.env.HEDERA_EVM_ADDRESS.toLowerCase());
console.log("détentrice", operatorId, holder.address);

try {
  // 1. Comptes ECDSA à alias EVM pour les délégués et le second détenteur. Clés gardées dans state/.
  for (const [name, hbar] of [["reserve", 4], ["growth", 4], ["holder2", 2]]) {
    await step(`compte ${name}`, async () => {
      const key = state.accounts[name]?.key ? ecdsaKey(state.accounts[name].key) : PrivateKey.generateECDSA();
      state.accounts[name] = { key: key.toStringRaw(), evm: "0x" + key.publicKey.toEvmAddress() };
      await save(); // la clé est écrite avant la création : un crash ne perd pas le compte
      const create = new AccountCreateTransaction().setECDSAKeyWithAlias(key).setInitialBalance(new Hbar(hbar)).freezeWith(operator);
      const tx = await (await create.sign(key)).execute(operator); // l'alias exige la signature de sa clé
      const receipt = await tx.getReceipt(operator);
      state.accounts[name].id = receipt.accountId.toString();
      console.log(name, state.accounts[name].id, state.accounts[name].evm, HASHSCAN + tx.transactionId);
      return { tx: tx.transactionId.toString() };
    });
  }
  const A = state.accounts;

  // 2. Jeton et Governor (contracts/, compilés par `forge build`).
  const artifact = async (name) => JSON.parse(await readFile(resolve(ROOT, `contracts/out/Mandates.sol/${name}.json`), "utf8"));
  const tokenArt = await artifact("MandateToken"), governorArt = await artifact("MandateGovernor");
  const { address: tokenAddress } = await step("déploiement jeton", async () => {
    const c = await new ContractFactory(tokenArt.abi, tokenArt.bytecode.object, holder).deploy(SUPPLY);
    await confirmed("MandateToken", c.deploymentTransaction());
    return { address: await c.getAddress(), tx: c.deploymentTransaction().hash };
  });
  const { address: governorAddress } = await step("déploiement Governor", async () => {
    const c = await new ContractFactory(governorArt.abi, governorArt.bytecode.object, holder).deploy(tokenAddress, VOTING_DELAY, VOTING_PERIOD);
    await confirmed("MandateGovernor", c.deploymentTransaction());
    return { address: await c.getAddress(), tx: c.deploymentTransaction().hash, votingDelay: VOTING_DELAY, votingPeriod: VOTING_PERIOD };
  });
  const token = new Contract(tokenAddress, tokenArt.abi, holder);

  // 3. Trésorerie au Governor, 40 voix au second détenteur.
  const send = (label, txPromise) => step(label, async () => ({ tx: (await confirmed(label, await txPromise())).hash }));
  await send("trésorerie au Governor", () => token.transfer(governorAddress, TREASURY));
  await send("40 jetons au second détenteur", () => token.transfer(A.holder2.evm, SECOND_HOLDER));

  // 4. Topics HCS (docs/interfaces.md) : un par délégué (submit key = sa clé) et un pour le rapport.
  async function topic(label, submitKey) {
    return step(`topic ${label}`, async () => {
      const tx = await new TopicCreateTransaction().setTopicMemo(`agentic-markets ${label}`).setSubmitKey(submitKey.publicKey).execute(operator);
      const id = (await tx.getReceipt(operator)).topicId.toString();
      console.log(`topic ${label}`, id, HASHSCAN + tx.transactionId);
      return { id, tx: tx.transactionId.toString() };
    });
  }
  const topics = {
    reserve: (await topic("reserve", ecdsaKey(A.reserve.key))).id,
    growth: (await topic("growth", ecdsaKey(A.growth.key))).id,
    report: (await topic("report", operatorKey)).id,
  };

  // 5. Mandats (publiés par chaque délégué sur son topic) et rapport de trésorerie (par la source).
  async function publish(label, topicId, client, message) {
    return step(label, async () => {
      const tx = await new TopicMessageSubmitTransaction({ topicId, message }).execute(client);
      const sequence = (await tx.getReceipt(client)).topicSequenceNumber.toString();
      console.log(label, `${topicId}/${sequence}`, HASHSCAN + tx.transactionId);
      return { topicId, sequence, tx: tx.transactionId.toString() };
    });
  }
  for (const name of ["reserve", "growth"]) {
    const client = hederaClient(A[name].id, ecdsaKey(A[name].key));
    try {
      await publish(`mandat ${name} v1`, topics[name], client, envelope("mandate", {
        delegate: A[name].evm.toLowerCase(), version: 1, minimumMonths: MANDATES[name], onMissingEvidence: "abstain" }));
    } finally { client.close(); }
  }
  await publish("rapport de trésorerie", topics.report, operator, envelope("report", {
    id: "treasury-2026-12", source: holder.address.toLowerCase(), asOf: String(Math.floor(Date.now() / 1000)),
    asset: tokenAddress.toLowerCase(), treasury: String(TREASURY), monthlyCosts: "10000" }));

  // 6. Délégations : la détentrice confie 60 voix à Réserve, le second détenteur 40 à Croissance.
  await send("délégation 60 → reserve", () => token.delegate(A.reserve.evm));
  await send("délégation 40 → growth", () => token.connect(evmWallet(A.holder2.key)).delegate(A.growth.evm));
  assert.equal(await token.getVotes(A.reserve.evm), 60n);
  assert.equal(await token.getVotes(A.growth.evm), 40n);

  // 7. Adresses publiques pour le vérificateur et le web (aucune clé).
  const deployment = {
    network: "hedera-testnet", chainId: 296,
    token: tokenAddress.toLowerCase(), governor: governorAddress.toLowerCase(),
    votingDelaySeconds: VOTING_DELAY, votingPeriodSeconds: VOTING_PERIOD,
    holder: holder.address.toLowerCase(), secondHolder: A.holder2.evm.toLowerCase(),
    reportTopic: topics.report,
    delegates: ["reserve", "growth"].map(name => ({
      name, address: A[name].evm.toLowerCase(), accountId: A[name].id, topic: topics[name],
      minimumMonths: MANDATES[name], ens: `${name}.mandate-delegates.eth`,
    })),
  };
  await saveJson(DEPLOYMENT_FILE, deployment);
  console.log("OK", DEPLOYMENT_FILE);
} finally {
  operator.close();
  provider.destroy();
}
