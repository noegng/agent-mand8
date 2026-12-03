import { createPublicClient, http, parseAbi, toHex } from "viem";
import { sepolia } from "viem/chains";
import { normalize, packetToBytes } from "viem/ens";
const pub = createPublicClient({ chain: sepolia, transport: http("https://ethereum-sepolia-rpc.publicnode.com") });
const parent = process.argv[2] ?? "mandate-delegates.eth";
const COIN = BigInt((0x80000000 | 296) >>> 0);
const resolver = await pub.getEnsResolver({ name: normalize(parent) });
console.log("resolver", resolver);
const abi = parseAbi(["function addr(bytes32 node, uint256 coinType) view returns (bytes)"]);
for (const sub of ["reserve", "growth"]) {
  const name = normalize(`${sub}.${parent}`);
  for (let i = 0; i < 3; i++) {
    const viaUR = await pub.getEnsAddress({ name, coinType: COIN }).catch(e => "ERR " + e.shortMessage);
    console.log(name, "UR coin296", viaUR);
  }
}
