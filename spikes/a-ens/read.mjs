import { createPublicClient, http, parseAbi, formatUnits } from "viem";
import { sepolia } from "viem/chains";
import { normalize } from "viem/ens";
const c = createPublicClient({ chain: sepolia, transport: http("https://ethereum-sepolia-rpc.publicnode.com") });
const REG = "0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3";
const tokens = { MockUSDC: "0x240b0316df57887dbbe58b586508b19e633a14aa", MockDAI: "0xf6fac8a58a0be13b9197f27c41b73162fe32572b",
  CircleUSDC: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", testUSDC: "0x16f95d91dba7da3aca778ec053df0ff6c6a8aa8e", testDAI: "0x278053acc97888e63ec81c80fec641bf0bf19664" };
const abi = parseAbi(["function isAvailable(string) view returns (bool)", "function getRegisterPrice(string,uint64,address) view returns (uint256,uint256)", "function rentPriceOracle() view returns (address)", "function MIN_COMMITMENT_AGE() view returns (uint64)"]);
const t = async (f) => { try { return await f(); } catch (e) { return "ERR " + (e.shortMessage || e.message).split("\n")[0]; } };
console.log("ur test", await t(() => c.getEnsAddress({ name: normalize("ur.integration-tests.eth") })));
const label = process.argv[2] ?? "mandate-delegates";
console.log("available", label, await t(() => c.readContract({ address: REG, abi, functionName: "isAvailable", args: [label] })));
console.log("minCommit", await t(() => c.readContract({ address: REG, abi, functionName: "MIN_COMMITMENT_AGE" })));
for (const [n, a] of Object.entries(tokens)) {
  const p = await t(() => c.readContract({ address: REG, abi, functionName: "getRegisterPrice", args: [label, 31536000n, a] }));
  const code = await c.getCode({ address: a });
  console.log(n, code && code !== "0x" ? "code" : "nocode", Array.isArray(p) ? p.map(String) : p);
}
