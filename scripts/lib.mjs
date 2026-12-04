// Outils partagés des scripts testnet (Dev A). Hedera testnet et Sepolia uniquement.
import { Client, PrivateKey } from "@hashgraph/sdk";
import { JsonRpcProvider, Wallet } from "ethers";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const MIRROR = "https://testnet.mirrornode.hedera.com/api/v1";
export const HASHIO = "https://testnet.hashio.io/api";
export const HASHSCAN = "https://hashscan.io/testnet/transaction/";

/** Clés et comptes générés : fichier local, ignoré par git (`state/`). Jamais affiché. */
export const STATE_FILE = resolve(ROOT, process.env.AM_STATE ?? "state/testnet.json");
/** Adresses publiques de la démo, commitées pour le vérificateur et le web. */
export const DEPLOYMENT_FILE = resolve(ROOT, "deployments/testnet.json");

export async function loadJson(file, fallback) {
  try { return JSON.parse(await readFile(file, "utf8")); } catch (e) { if (e.code === "ENOENT") return fallback; throw e; }
}
export async function saveJson(file, value) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
}

export function ecdsaKey(hex) {
  return PrivateKey.fromStringECDSA(hex.trim().replace(/^0x/, ""));
}

/** Identifiant Hedera (0.0.x) d'un compte, à partir de son alias EVM, via le mirror node. */
export async function accountId(evmAddress) {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MIRROR}/accounts/${evmAddress}`, { signal: AbortSignal.timeout(8000) });
    if (res.ok) return (await res.json()).account;
    if (res.status !== 404 && res.status !== 429 && res.status < 500) throw new Error(`mirror HTTP ${res.status}`);
    await delay(2000);
  }
  throw new Error(`compte ${evmAddress} introuvable sur le mirror`);
}

export function hederaClient(id, key) {
  return Client.forTestnet().setOperator(id, key);
}

export const provider = new JsonRpcProvider(HASHIO, undefined, { batchMaxCount: 1 });
export function evmWallet(hexKey) {
  return new Wallet("0x" + hexKey.trim().replace(/^0x/, ""), provider);
}

/** Attend une transaction EVM, affiche son lien HashScan, échoue si elle a échoué. */
export async function confirmed(label, tx) {
  console.log(`${label} ${HASHSCAN}${tx.hash}`);
  const receipt = await tx.wait(1, 120000);
  if (receipt.status !== 1) throw new Error(`${label} : transaction en échec`);
  return receipt;
}

/** Enveloppe des messages HCS (docs/interfaces.md, « Messages HCS »). */
export function envelope(type, body) {
  return JSON.stringify({ type, v: 1, ...body });
}

/**
 * Messages d'un topic HCS au format convenu, avec `published` reconstruit depuis le mirror node. Les messages de
 * plus de 1 024 octets, découpés en fragments par le SDK (`chunk_info`), sont recollés ; leur référence est
 * celle du premier fragment.
 */
export async function readTopic(topicId) {
  const out = [], pending = new Map();
  const decode = (bytes, first) => {
    try {
      const body = JSON.parse(bytes.toString("utf8"));
      if (body?.v !== 1 || typeof body.type !== "string") return;
      out.push({ ...body, published: { topicId: first.topic_id, sequence: String(first.sequence_number), consensusTimestamp: first.consensus_timestamp } });
    } catch {}
  };
  let url = `${MIRROR}/topics/${topicId}/messages?order=asc&limit=100`;
  while (url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`mirror HTTP ${res.status} sur ${url}`);
    const page = await res.json();
    for (const m of page.messages) {
      const total = m.chunk_info?.total ?? 1;
      if (total <= 1) { decode(Buffer.from(m.message, "base64"), m); continue; }
      const id = m.chunk_info.initial_transaction_id;
      const key = `${id?.account_id}@${id?.transaction_valid_start}/${id?.nonce ?? 0}`;
      const parts = [...(pending.get(key) ?? []), m];
      if (parts.length < total) { pending.set(key, parts); continue; }
      pending.delete(key);
      parts.sort((x, y) => x.chunk_info.number - y.chunk_info.number);
      decode(Buffer.concat(parts.map(p => Buffer.from(p.message, "base64"))), parts[0]);
    }
    url = page.links?.next ? new URL(page.links.next, MIRROR).href : null;
  }
  return out;
}

export const GOVERNOR_ABI = [
  "function propose(address[] targets, uint256[] values, bytes[] calldatas, string description) returns (uint256)",
  "function proposalSnapshot(uint256) view returns (uint256)",
  "function proposalDeadline(uint256) view returns (uint256)",
  "function state(uint256) view returns (uint8)",
  "function hasVoted(uint256, address) view returns (bool)",
  "function castVoteWithReason(uint256 proposalId, uint8 support, string reason) returns (uint256)",
  "event ProposalCreated(uint256 proposalId, address proposer, address[] targets, uint256[] values, string[] signatures, bytes[] calldatas, uint256 voteStart, uint256 voteEnd, string description)",
  "event VoteCast(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason)",
];
export const TOKEN_ABI = ["function transfer(address, uint256) returns (bool)", "function delegate(address)", "function getVotes(address) view returns (uint256)"];
