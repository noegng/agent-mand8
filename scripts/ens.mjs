// Met à jour les noms ENS des délégués (Sepolia, ENSv2) à partir de deployments/testnet.json.
// Le nom parent et son resolver ont été créés par spikes/a-ens/register.mjs ; la clé du .env en détient les rôles.
//
//   node --env-file=<.env> ens.mjs [mandate-delegates.eth]
import { createPublicClient, createWalletClient, http, parseAbi, toHex, encodeFunctionData } from "viem";
import { sepolia } from "viem/chains";
import { normalize, packetToBytes } from "viem/ens";
import { privateKeyToAccount } from "viem/accounts";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { DEPLOYMENT_FILE, loadJson, provider } from "./lib.mjs";
provider.destroy(); // client Hedera inutile ici

const RPC = process.env.SEPOLIA_RPC ?? "https://ethereum-sepolia-rpc.publicnode.com";
const HEDERA_TESTNET_COIN = BigInt((0x80000000 | 296) >>> 0); // ENSIP-11, chaîne 296
const parent = normalize(process.argv[2] ?? "mandate-delegates.eth");
const abi = parseAbi([
  "function setAddress(bytes name, uint256 coinType, bytes addressBytes)",
  "function setText(bytes name, string key, string value)",
  "function multicall(bytes[] data) returns (bytes[])",
]);

const d = await loadJson(DEPLOYMENT_FILE, null);
if (!d) throw new Error("deployments/testnet.json absent : lancer bootstrap.mjs d'abord");
const account = privateKeyToAccount("0x" + process.env.HEDERA_PRIVATE_KEY.trim().replace(/^0x/, ""));
const pub = createPublicClient({ chain: sepolia, transport: http(RPC) });
const wallet = createWalletClient({ chain: sepolia, transport: http(RPC), account });

const resolver = await pub.getEnsResolver({ name: parent });
const dns = (name) => toHex(packetToBytes(name));
const calls = [
  encodeFunctionData({ abi, functionName: "setText", args: [dns(parent), "hedera-governor", d.governor] }),
  encodeFunctionData({ abi, functionName: "setText", args: [dns(parent), "hedera-report-topic", d.reportTopic] }),
  // Destinataires autorisés des transferts de trésorerie : agents et vérificateur s'abstiennent pour tout autre.
  encodeFunctionData({ abi, functionName: "setText", args: [dns(parent), "hedera-beneficiaries", d.secondHolder] }),
];
for (const g of d.delegates) {
  const n = dns(normalize(g.ens));
  const context = `Mandated voting delegate on Hedera testnet (Governor ${d.governor}). ` +
    `Votes against any treasury allocation leaving under ${g.minimumMonths} months of documented expenses; ` +
    `abstains when evidence is missing. Mandates and vote rationales: HCS topic ${g.topic}.`;
  calls.push(
    encodeFunctionData({ abi, functionName: "setAddress", args: [n, HEDERA_TESTNET_COIN, g.address] }),
    encodeFunctionData({ abi, functionName: "setAddress", args: [n, 60n, g.address] }),
    encodeFunctionData({ abi, functionName: "setText", args: [n, "agent-context", context] }),
    encodeFunctionData({ abi, functionName: "setText", args: [n, "hedera-mandate-topic", g.topic] }),
  );
}
const { request } = await pub.simulateContract({ account, address: resolver, abi, functionName: "multicall", args: [calls] });
const hash = await wallet.writeContract(request);
console.log("multicall https://sepolia.etherscan.io/tx/" + hash);
assert.equal((await pub.waitForTransactionReceipt({ hash })).status, "success");

// Relecture par le Universal Resolver. Le RPC public peut répondre depuis un nœud en retard : on relit.
for (const g of d.delegates) {
  const name = normalize(g.ens);
  let got;
  for (let i = 0; i < 6; i++) {
    got = { hedera: await pub.getEnsAddress({ name, coinType: HEDERA_TESTNET_COIN }),
      topic: await pub.getEnsText({ name, key: "hedera-mandate-topic" }) };
    if (got.hedera?.toLowerCase() === g.address && got.topic === g.topic) break;
    await delay(3000);
  }
  console.log(g.ens, got);
  assert.equal(got.hedera?.toLowerCase(), g.address);
  assert.equal(got.topic, g.topic);
}
console.log(parent, "hedera-governor", await pub.getEnsText({ name: parent, key: "hedera-governor" }));
console.log("OK");
