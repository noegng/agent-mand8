// Ouvre un scrutin de démo : engager 30 000 des 100 000 jetons de la trésorerie.
//   node --env-file=<.env> propose.mjs [montant]
//   node propose.mjs --as holder2 [montant]   (clé du second détenteur dans state/testnet.json, sans .env)
import { Contract, Interface } from "ethers";
import assert from "node:assert/strict";
import { DEPLOYMENT_FILE, STATE_FILE, loadJson, provider, evmWallet, confirmed, GOVERNOR_ABI, TOKEN_ABI } from "./lib.mjs";

const d = await loadJson(DEPLOYMENT_FILE, null);
// Le Governor n'exige aucun seuil pour proposer : n'importe quel compte de démo peut ouvrir un scrutin.
const args = process.argv.slice(2);
const as = args.includes("--as") ? args[args.indexOf("--as") + 1] : null;
const amount = BigInt(args.find(a => /^\d+$/.test(a)) ?? 30000);
const holder = as ? evmWallet((await loadJson(STATE_FILE, null)).accounts[as].key) : evmWallet(process.env.HEDERA_PRIVATE_KEY);
const governor = new Contract(d.governor, GOVERNOR_ABI, holder);
try {
  const calldata = new Interface(TOKEN_ABI).encodeFunctionData("transfer", [d.secondHolder, amount]);
  const description = `Commit ${amount} of the treasury to the growth programme (${new Date().toISOString()})`;
  const receipt = await confirmed("proposition", await governor.propose([d.token], [0], [calldata], description));
  const event = receipt.logs.map(l => { try { return governor.interface.parseLog(l); } catch { return null; } }).find(e => e?.name === "ProposalCreated");
  assert.ok(event, "ProposalCreated absent");
  const proposalId = event.args.proposalId.toString();
  const proposal = { governor: d.governor, proposalId, snapshotSeconds: event.args.voteStart.toString(),
    asset: d.token, allocation: amount.toString() };
  console.log(JSON.stringify(proposal, null, 2));
  console.log("vote ouvert de", new Date(Number(event.args.voteStart) * 1000).toISOString(), "à", new Date(Number(event.args.voteEnd) * 1000).toISOString());
} finally { provider.destroy(); }
