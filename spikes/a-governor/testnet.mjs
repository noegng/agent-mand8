import { ContractFactory, JsonRpcProvider, Wallet } from "ethers";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { readVote } from "./mirror-vote.mjs";

const provider = new JsonRpcProvider("https://testnet.hashio.io/api", undefined, { batchMaxCount: 1 });
async function run() {
  assert.equal((await provider.getNetwork()).chainId, 296n);
  const wallet = new Wallet(process.env.HEDERA_PRIVATE_KEY, provider);
  assert.equal(wallet.address.toLowerCase(), process.env.HEDERA_EVM_ADDRESS.toLowerCase());
  async function confirmed(tx) {
    console.log("https://hashscan.io/testnet/transaction/" + tx.hash);
    const receipt = await tx.wait(1, 90000);
    assert.equal(receipt.status, 1);
    return receipt;
  }
  async function deploy(name, ...args) {
    const file = new URL('./out/Governor.t.sol/' + name + '.json', import.meta.url);
    const artifact = JSON.parse(await readFile(file, "utf8"));
    const contract = await new ContractFactory(artifact.abi, artifact.bytecode.object, wallet).deploy(...args);
    await confirmed(contract.deploymentTransaction());
    console.log(name, contract.target);
    return contract;
  }
  const token = await deploy("DemoToken");
  const governor = await deploy("DemoGovernor", token.target);
  await confirmed(await token.delegate(wallet.address));
  const actions = [token.interface.encodeFunctionData("transfer", [wallet.address, 30])];
  const receipt = await confirmed(await governor.propose([token.target], [0], actions, "Treasury spike"));
  const event = receipt.logs.map(log => governor.interface.parseLog(log)).find(log => log?.name === "ProposalCreated");
  const proposal = event.args.proposalId;
  const deadline = Date.now() + 45000;
  while (await governor.state(proposal) === 0n && Date.now() < deadline) await delay(1000);
  assert.equal(await governor.state(proposal), 1n);
  const reason = "Minimum reserve: nine months";
  const vote = await confirmed(await governor.castVoteWithReason(proposal, 0, reason));
  const decoded = await readVote(governor.target, vote.hash);
  assert.deepEqual(decoded, { voter: wallet.address, proposalId: proposal.toString(), support: 0, weight: "100", reason });
  console.log(decoded);
}
try { await run(); } finally { provider.destroy(); }
