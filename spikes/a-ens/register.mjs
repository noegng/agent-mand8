// Spike ENSv2 Sepolia : un nom parent, deux sous-noms de délégués portés par le resolver du parent (ENSIP-10).
// Usage : node --env-file=<.env> register.mjs [label]        (écrit sur Sepolia)
//         DRY=1 node --env-file=<.env> register.mjs [label]  (simule seulement ce qui ne dépend d'aucune écriture)
import { createPublicClient, createWalletClient, http, parseAbi, keccak256, encodeAbiParameters, stringToHex,
  encodeFunctionData, parseEventLogs, toHex, maxUint256 } from "viem";
import { sepolia } from "viem/chains";
import { normalize, packetToBytes } from "viem/ens";
import { privateKeyToAccount } from "viem/accounts";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";

const RPC = "https://ethereum-sepolia-rpc.publicnode.com";
const A = { registrar: "0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3", usdc: "0x240b0316df57887dbbe58b586508b19e633a14aa",
  factory: "0xda70306c98e97ece36f997a21368e53298572991", resolverImpl: "0x115eb53f0c60696633855f90b138178fb40b2b2c" };
const ZERO = "0x0000000000000000000000000000000000000000", Z32 = "0x" + "0".repeat(64);
const ALL_ROLES = 0x1111111111111111111111111111111111111111111111111111111111111111n;
const HEDERA_TESTNET_COIN = (0x80000000 | 296) >>> 0; // ENSIP-11
const YEAR = 31536000n;
const abi = parseAbi([
  "function mint(address to, uint256 amount)", "function approve(address, uint256) returns (bool)",
  "function balanceOf(address) view returns (uint256)",
  "function isAvailable(string) view returns (bool)",
  "function getRegisterPrice(string,uint64,address) view returns (uint256,uint256)",
  "function makeCommitment(string label, address owner, bytes32 secret, address subregistry, address resolver, uint64 duration, bytes32 referrer) view returns (bytes32)",
  "function commit(bytes32)",
  "function register(string label, address owner, bytes32 secret, address subregistry, address resolver, uint64 duration, address paymentToken, bytes32 referrer) returns (uint256)",
  "function deployProxy(address implementation, uint256 salt, bytes data) returns (address)",
  "event ProxyDeployed(address indexed sender, address indexed proxyAddress, uint256 salt, address implementation)",
  "function initialize((address account, uint256 roleBitmap)[] grants, bytes[] calls)",
  "function setAddress(bytes name, uint256 coinType, bytes addressBytes)",
  "function setText(bytes name, string key, string value)",
  "function multicall(bytes[] data) returns (bytes[])",
]);
const label = process.argv[2] ?? "mandate-delegates";
const parent = `${label}.eth`;
const key = process.env.HEDERA_PRIVATE_KEY.trim().replace(/^0x/, "");
const account = privateKeyToAccount("0x" + key);
const pub = createPublicClient({ chain: sepolia, transport: http(RPC) });
const wallet = createWalletClient({ chain: sepolia, transport: http(RPC), account });
const DRY = !!process.env.DRY;
const send = async (address, functionName, args) => {
  const { request } = await pub.simulateContract({ account, address, abi, functionName, args });
  if (DRY) { console.log("simulé", functionName); return null; }
  const hash = await wallet.writeContract(request);
  console.log(functionName, "https://sepolia.etherscan.io/tx/" + hash);
  const r = await pub.waitForTransactionReceipt({ hash });
  assert.equal(r.status, "success");
  return r;
};

console.log("compte", account.address, "ETH", Number(await pub.getBalance({ address: account.address })) / 1e18);
assert.equal(await pub.readContract({ address: A.registrar, abi, functionName: "isAvailable", args: [label] }), true, parent + " pris");
const [base, premium] = await pub.readContract({ address: A.registrar, abi, functionName: "getRegisterPrice", args: [label, YEAR, A.usdc] });
const price = base + premium;
console.log(parent, "prix", Number(price) / 1e6, "MockUSDC");

// 1. Resolver à nous (Permissioned Resolver via la VerifiableFactory), tous les rôles au déployeur.
const salt = BigInt(keccak256(encodeAbiParameters([{ type: "bytes32" }, { type: "address" }, { type: "uint256" }],
  [keccak256(stringToHex("OwnedResolver")), account.address, BigInt(Date.now())])));
const init = encodeFunctionData({ abi, functionName: "initialize", args: [[{ account: account.address, roleBitmap: ALL_ROLES }], []] });
const dep = await send(A.factory, "deployProxy", [A.resolverImpl, salt, init]);
const resolver = dep ? parseEventLogs({ abi, eventName: "ProxyDeployed", logs: dep.logs })[0].args.proxyAddress : ZERO;
console.log("resolver", resolver);

// 2. Frais en MockUSDC (mint libre sur Sepolia), approbation, commit-reveal.
await send(A.usdc, "mint", [account.address, price * 2n]);
await send(A.usdc, "approve", [A.registrar, price]);
const secret = toHex(randomBytes(32));
const commitment = await pub.readContract({ address: A.registrar, abi, functionName: "makeCommitment",
  args: [label, account.address, secret, ZERO, resolver, YEAR, Z32] });
console.log("commitment", commitment);
await send(A.registrar, "commit", [commitment]);
if (DRY) { console.log("DRY : arrêt avant register (il exige un commit confirmé)"); process.exit(0); }
await delay(65000);
await send(A.registrar, "register", [label, account.address, secret, ZERO, resolver, YEAR, A.usdc, Z32]);

// 3. Deux délégués en sous-noms : adresse Hedera EVM (coinType ENSIP-11 pour la chaîne 296) + text records ENSIP-26.
const delegates = [
  { name: `reserve.${parent}`, threshold: 9, addr: account.address },
  { name: `growth.${parent}`, threshold: 6, addr: account.address },
];
const topic = process.env.MANDATE_TOPIC ?? "0.0.11717338";
const calls = delegates.flatMap(d => {
  const n = toHex(packetToBytes(normalize(d.name)));
  const context = `Mandated voting delegate on Hedera testnet. Votes against any treasury allocation leaving under ${d.threshold} months of documented expenses. Mandate log: HCS topic ${topic}.`;
  return [
    encodeFunctionData({ abi, functionName: "setAddress", args: [n, BigInt(HEDERA_TESTNET_COIN), d.addr] }),
    encodeFunctionData({ abi, functionName: "setAddress", args: [n, 60n, d.addr] }),
    encodeFunctionData({ abi, functionName: "setText", args: [n, "agent-context", context] }),
    encodeFunctionData({ abi, functionName: "setText", args: [n, "hedera-mandate-topic", topic] }),
  ];
});
await send(resolver, "multicall", [calls]);

// 4. Relecture par le Universal Resolver (aucune adresse en dur côté lecture).
for (const d of delegates) {
  const name = normalize(d.name);
  // Le RPC public est réparti sur plusieurs nœuds : un nœud en retard peut renvoyer null juste après le multicall.
  let got;
  for (let i = 0; i < 5; i++) {
    got = {
    hedera: await pub.getEnsAddress({ name, coinType: BigInt(HEDERA_TESTNET_COIN) }),
    eth: await pub.getEnsAddress({ name }),
    topic: await pub.getEnsText({ name, key: "hedera-mandate-topic" }),
    context: await pub.getEnsText({ name, key: "agent-context" }),
    };
    if (got.hedera && got.topic) break;
    await delay(3000);
  }
  console.log(d.name, got);
  assert.equal(got.hedera?.toLowerCase(), d.addr.toLowerCase());
  assert.equal(got.topic, topic);
}
console.log("OK");
