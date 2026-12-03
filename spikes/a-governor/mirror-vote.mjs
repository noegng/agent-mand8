import { Interface, getAddress, isHexString } from "ethers";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const abi = new Interface(["event VoteCast(address indexed voter,uint256 proposalId,uint8 support,uint256 weight,string reason)"]);
export function decodeVote(result, governor, hash) {
  if (result.hash?.toLowerCase() !== hash.toLowerCase() || result.result !== "SUCCESS") {
    throw new Error("Transaction non confirmée avec succès");
  }
  const logs = result.logs.filter(log => getAddress(log.address) === getAddress(governor)
    && log.topics[0]?.toLowerCase() === abi.getEvent("VoteCast").topicHash);
  if (logs.length !== 1) throw new Error("Un seul VoteCast du Governor attendu");
  const { voter, proposalId, support, weight, reason } = abi.parseLog(logs[0]).args;
  return { voter, proposalId: proposalId.toString(), support: Number(support), weight: weight.toString(), reason };
}

export async function readVote(governor, hash) {
  getAddress(governor);
  if (!isHexString(hash, 32)) throw new Error("Hash de transaction EVM attendu");
  const url = "https://testnet.mirrornode.hedera.com/api/v1/contracts/results/" + hash;
  const start = Date.now();
  do {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (response.ok) return decodeVote(await response.json(), governor, hash);
    if (![404, 429, 502, 503, 504].includes(response.status)) throw new Error("Mirror HTTP " + response.status);
    await delay(1000);
  } while (Date.now() - start < 60000);
  throw new Error("Vote indisponible sur le mirror : " + url);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(await readVote(...process.argv.slice(2)));
}
