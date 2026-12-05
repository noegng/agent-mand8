// Adaptateurs du vérificateur : rassemblent les pièces d'un vote sur Hedera testnet (mirror node, Governor)
// et l'identité des délégués sur ENS (Sepolia). Aucune adresse de délégué ni topic en dur : ENS fait foi.
// Pas de TDD ici (team-rules §5) : test de fumée sur le scrutin réel (scripts/smoke-vote.mjs).

import { createPublicClient, fallback, http, parseAbi, decodeEventLog, decodeFunctionData, defineChain, pad, toEventSelector } from "viem";
import { sepolia } from "viem/chains";
import { normalize } from "viem/ens";
import type { Mandate, Proposal, TreasuryReport, VoteRationale, Vote, HcsRef } from "../../../packages/types/src/index.ts";
import { parseReason, reportAtSnapshot, type Evidence } from "./verify.ts";

// Lisible dans Node (variables d'environnement) comme dans le navigateur (valeurs par défaut).
const env = (key: string): string | undefined => (globalThis as any).process?.env?.[key];
const MIRROR = env("AM_MIRROR") ?? "https://testnet.mirrornode.hedera.com/api/v1";
const HEDERA_TESTNET_COIN = BigInt((0x80000000 | 296) >>> 0); // ENSIP-11

const hedera = createPublicClient({
  chain: defineChain({ id: 296, name: "Hedera testnet", nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
    rpcUrls: { default: { http: [env("AM_HEDERA_RPC") ?? "https://testnet.hashio.io/api"] } } }),
  transport: http(),
});
// Two public Sepolia RPCs that accept browser requests (CORS *): if the first fails, viem tries the second.
const SEPOLIA_RPCS = [env("SEPOLIA_RPC") ?? "https://ethereum-sepolia-rpc.publicnode.com", "https://sepolia.gateway.tenderly.co"];
const ens = createPublicClient({ chain: sepolia, transport: fallback(SEPOLIA_RPCS.map(url => http(url, { timeout: 10_000 }))) });

const governorAbi = parseAbi([
  "function proposalSnapshot(uint256) view returns (uint256)",
  "event ProposalCreated(uint256 proposalId, address proposer, address[] targets, uint256[] values, string[] signatures, bytes[] calldatas, uint256 voteStart, uint256 voteEnd, string description)",
  "event VoteCast(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason)",
]);
const tokenAbi = parseAbi(["function transfer(address to, uint256 amount) returns (bool)"]);
const SUPPORT: Vote[] = ["against", "for", "abstain"];

/** Erreur d'une source externe : le serveur répond 503 et le web propose de réessayer. */
export class SourceUnavailable extends Error {}

/**
 * The ENS directory resolved but lacks a record the verifier needs (Governor, report topic, a delegate's address
 * or topic). Also a 503: the web app offers a retry and the historical replay.
 */
export class DirectoryIncomplete extends SourceUnavailable {
  readonly parent: string;
  readonly missing: string[];
  constructor(parent: string, missing: string[]) {
    super(`ENS directory ${parent} is incomplete: missing ${missing.join(", ")}`);
    this.parent = parent;
    this.missing = missing;
  }
}

async function mirror(path: string): Promise<any | null> {
  let res: Response;
  try { res = await fetch(MIRROR + path, { signal: AbortSignal.timeout(8000) }); }
  catch (e) { throw new SourceUnavailable(`mirror injoignable : ${(e as Error).message}`); }
  if (res.status === 404) return null;
  if (!res.ok) throw new SourceUnavailable(`mirror HTTP ${res.status} sur ${path}`);
  return res.json();
}

// ---------- ENS : délégués d'un Governor ----------

export type Delegate = { ens: string; address: `0x${string}`; topic: string };

/**
 * Délégués annoncés sous un nom parent ENS. Le parent publie le Governor (`hedera-governor`) et le topic du
 * rapport (`hedera-report-topic`) ; chaque sous-nom résout vers l'adresse Hedera du délégué et son topic.
 */
export async function delegatesFromEns(parent: string, labels: string[]) {
  let found: Awaited<ReturnType<typeof readEns>>;
  try { found = await readEns(parent, labels); }
  catch (e) { throw new SourceUnavailable(`ENS (Sepolia) unreachable while resolving ${parent}: ${(e as Error).message.split("\n")[0]}`); }
  const missing = [
    ...(found.governor ? [] : [`${parent} hedera-governor`]),
    ...(found.reportTopic ? [] : [`${parent} hedera-report-topic`]),
    ...labels.filter(l => !found.delegates.some(d => d.ens === normalize(`${l}.${parent}`))).map(l => `${l}.${parent} address or hedera-mandate-topic`),
  ];
  if (missing.length) throw new DirectoryIncomplete(parent, missing);
  return found;
}

async function readEns(parent: string, labels: string[]) {
  const name = normalize(parent);
  const [governor, reportTopic, beneficiaryList] = await Promise.all([
    ens.getEnsText({ name, key: "hedera-governor" }), ens.getEnsText({ name, key: "hedera-report-topic" }),
    ens.getEnsText({ name, key: "hedera-beneficiaries" })]);
  const delegates: Delegate[] = [];
  for (const label of labels) {
    const sub = normalize(`${label}.${parent}`);
    const [address, topic] = await Promise.all([
      ens.getEnsAddress({ name: sub, coinType: HEDERA_TESTNET_COIN }), ens.getEnsText({ name: sub, key: "hedera-mandate-topic" })]);
    if (address && topic) delegates.push({ ens: sub, address: address.toLowerCase() as `0x${string}`, topic });
  }
  // Destinataires autorisés des transferts de trésorerie, séparés par des virgules. Absent : aucun contrôle.
  const beneficiaries = beneficiaryList ? beneficiaryList.split(",").map(a => a.trim().toLowerCase()).filter(Boolean) : null;
  return { governor: governor?.toLowerCase() ?? null, reportTopic: reportTopic ?? null, beneficiaries, delegates };
}

// ---------- HCS ----------

type Published<T> = T & { published: HcsRef };

const fromBase64 = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

function decodeBody(bytes: Uint8Array, first: any): any | null {
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes));
    if (body?.v !== 1 || typeof body.type !== "string") return null;
    // Message découpé : sa référence est celle du premier fragment (séquence citée par `hcs:<topic>/<seq>`).
    return { ...body, published: { topicId: first.topic_id, sequence: String(first.sequence_number), consensusTimestamp: first.consensus_timestamp } };
  } catch { return null; }
}

/**
 * Messages d'un topic, fragments recollés. Au-delà de 1 024 octets, le SDK Hedera découpe un message en
 * fragments (`chunk_info`) ; on les regroupe par transaction initiale et on ne garde que les messages complets.
 */
export async function topicMessages(topicId: string): Promise<any[]> {
  const out: any[] = [];
  const pending = new Map<string, any[]>();
  let path: string | null = `/topics/${topicId}/messages?order=asc&limit=100`;
  while (path) {
    const page = await mirror(path);
    if (!page) return out;
    for (const m of page.messages) {
      const total = m.chunk_info?.total ?? 1;
      if (total <= 1) { const d = decodeBody(fromBase64(m.message), m); if (d) out.push(d); continue; }
      const id = m.chunk_info.initial_transaction_id;
      const key = `${id?.account_id}@${id?.transaction_valid_start}/${id?.nonce ?? 0}`;
      const parts = [...(pending.get(key) ?? []), m];
      if (parts.length < total) { pending.set(key, parts); continue; }
      pending.delete(key);
      parts.sort((x, y) => x.chunk_info.number - y.chunk_info.number);
      const chunks = parts.map(p => fromBase64(p.message));
      const bytes = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
      chunks.reduce((offset, c) => (bytes.set(c, offset), offset + c.length), 0);
      const d = decodeBody(bytes, parts[0]);
      if (d) out.push(d);
    }
    path = page.links?.next ? page.links.next.replace(/^\/api\/v1/, "") : null;
  }
  return out;
}

const seconds = (ts: string) => ts.split(".")[0]!;
function strip<T extends object>(msg: any): T { const { type, v, ...rest } = msg; return rest as T; }

// ---------- Governor ----------

/**
 * Proposition décodée. Le MVP ne reconnaît qu'une action : transfer(bénéficiaire, montant) sur le jeton de
 * trésorerie, vers un destinataire de `beneficiaries` si la liste existe. Sinon `asset: "unknown"`, et la règle
 * attend une abstention (`unknown-action`). Même décodage que l'agent (apps/agent/src/adapters/governor.ts).
 */
export async function readProposal(governor: `0x${string}`, proposalId: string, beneficiaries: string[] | null = null): Promise<Proposal | null> {
  const topic0 = toEventSelector(governorAbi[1]);
  let path: string | null = `/contracts/${governor}/results/logs?order=desc&limit=100`;
  while (path) {
    const page = await mirror(path);
    if (!page) return null;
    for (const log of page.logs) {
      if (log.topics[0] !== topic0) continue;
      const { args } = decodeEventLog({ abi: governorAbi, eventName: "ProposalCreated", data: log.data, topics: log.topics });
      if (args.proposalId.toString() !== proposalId) continue;
      let call: ReturnType<typeof decodeFunctionData<typeof tokenAbi>> | null = null;
      try { call = args.calldatas[0] ? decodeFunctionData({ abi: tokenAbi, data: args.calldatas[0] }) : null; } catch { call = null; }
      const transfer = call?.functionName === "transfer" && args.targets.length === 1
        && (!beneficiaries || beneficiaries.includes((call.args[0] as string).toLowerCase()));
      return {
        governor: governor.toLowerCase(), proposalId, snapshotSeconds: args.voteStart.toString(),
        asset: transfer ? args.targets[0]!.toLowerCase() : "unknown",
        allocation: transfer ? (call!.args[1] as bigint).toString() : "0",
      };
    }
    path = page.links?.next ? page.links.next.replace(/^\/api\/v1/, "") : null;
  }
  return null;
}

async function readVote(governor: `0x${string}`, proposalId: string, voter: `0x${string}`) {
  const topic0 = toEventSelector(governorAbi[2]);
  const topic1 = pad(voter);
  // Le mirror n'accepte un filtre topic0/topic1 qu'avec une plage de timestamps : on lit tous les logs du
  // Governor de démo (peu nombreux) et on filtre ici.
  for (let path: string | null = `/contracts/${governor}/results/logs?order=desc&limit=100`; path;) {
    const page = await mirror(path);
    for (const log of page?.logs ?? []) {
    if (log.topics[0] !== topic0 || log.topics[1] !== topic1) continue;
    const { args } = decodeEventLog({ abi: governorAbi, eventName: "VoteCast", data: log.data, topics: log.topics });
    if (args.proposalId.toString() !== proposalId) continue;
    return {
      recorded: { governor: governor.toLowerCase(), proposalId, delegate: voter, vote: SUPPORT[args.support]!,
        weight: args.weight.toString(), transactionHash: log.transaction_hash },
      reason: args.reason,
    };
    }
    path = page?.links?.next ? page.links.next.replace(/^\/api\/v1/, "") : null;
  }
  return null;
}

// ---------- Pièces d'un vote ----------

/** Rassemble tout ce que `verify` attend pour un délégué, sans rien conclure. */
export async function gatherEvidence(proposal: Proposal, delegate: Delegate, reportTopic: string | null): Promise<Evidence> {
  const [own, vote] = await Promise.all([topicMessages(delegate.topic), readVote(proposal.governor as `0x${string}`, proposal.proposalId, delegate.address)]);
  const mandates = own.filter(m => m.type === "mandate" && m.delegate?.toLowerCase() === delegate.address).map(m => strip<Published<Mandate>>(m));

  // La justification est celle que cite la raison du vote, sur le topic du délégué : un autre topic ne compte pas.
  const ref = vote ? parseReason(vote.reason) : null;
  const cited = ref && ref.topicId === delegate.topic
    ? own.find(m => m.type === "rationale" && m.published.sequence === ref.sequence && m.proposalId === proposal.proposalId)
    : null;
  const rationale = cited ? strip<VoteRationale>(cited) : null;

  // Rapport en vigueur au snapshot, sur le topic de la source (submit key de la source) : choisi ici, pas d'après la
  // citation de la justification (docs/verification.md).
  const reports = reportTopic
    ? (await topicMessages(reportTopic)).filter(m => m.type === "report").map(m => strip<Published<TreasuryReport>>(m))
    : [];
  const report = reportAtSnapshot(reports, proposal.snapshotSeconds);
  return { proposal, mandates, report, rationale, vote };
}
