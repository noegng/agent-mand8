// La détentrice déplace ses voix vers un délégué (scène 5 de la démo). Le scrutin en cours garde les poids
// de son snapshot ; le changement compte à partir du prochain snapshot.
//   node --env-file=<.env> delegate.mjs <reserve|growth>
import { Contract } from "ethers";
import assert from "node:assert/strict";
import { DEPLOYMENT_FILE, loadJson, provider, evmWallet, confirmed, TOKEN_ABI } from "./lib.mjs";

const d = await loadJson(DEPLOYMENT_FILE, null);
const target = d.delegates.find(g => g.name === process.argv[2]);
assert.ok(target, "usage : delegate.mjs <reserve|growth>");
const token = new Contract(d.token, TOKEN_ABI, evmWallet(process.env.HEDERA_PRIVATE_KEY));
try {
  await confirmed(`délégation → ${target.name}`, await token.delegate(target.address));
  for (const g of d.delegates) console.log(g.name, "voix actuelles", (await token.getVotes(g.address)).toString());
} finally { provider.destroy(); }
