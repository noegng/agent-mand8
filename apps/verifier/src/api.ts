// Logique de l'API du vérificateur, commune au navigateur (browser.ts) et au serveur Node (server.ts).
// Formes de réponse : docs/interfaces.md (« API vérificateur → web » et « Déploiement »).

import type { Verdict, HcsRef } from "../../../packages/types/src/index.ts";
import { verify, mandateAtSnapshot } from "./verify.ts";
import { delegatesFromEns, readProposal, gatherEvidence, type Delegate } from "./sources.ts";

export { SourceUnavailable, DirectoryIncomplete } from "./sources.ts";
export type { Delegate } from "./sources.ts";

export type Directory = {
  parent: string; governor: string | null; reportTopic: string | null;
  /** Destinataires autorisés des transferts (ENS `hedera-beneficiaries`) ; null si non publiés. */
  beneficiaries: string[] | null;
  delegates: Delegate[];
};
export type DelegateVerdict = Verdict & { delegate: string; ens: string };
export type DelegateMandate = {
  delegate: string; ens: string; topic: string;
  mandate: { version: number; minimumMonths: number; published: HcsRef; hash: string } | null;
};

/** Requête invalide (400) ou objet introuvable (404) : le web corrige les identifiants ou le déploiement. */
export class BadRequest extends Error {}
export class NotFound extends Error {}

export const DEFAULT_PARENT = "mandate-delegates.eth";
export const DEFAULT_LABELS = ["reserve", "growth"];
const ADDRESS = /^0x[0-9a-fA-F]{40}$/, UINT = /^\d{1,78}$/;

let defaults = { parent: DEFAULT_PARENT, labels: DEFAULT_LABELS };
/** Choisit le nom parent ENS et les sous-noms des délégués (par défaut : mandate-delegates.eth, reserve et growth). */
export function configure(parent = DEFAULT_PARENT, labels = DEFAULT_LABELS) { defaults = { parent, labels }; cache = null; }

// L'identité ENS change rarement : cache d'une minute pour ne pas interroger Sepolia à chaque appel.
let cache: { key: string; at: number; value: Directory } | null = null;
export async function loadDirectory(parent = defaults.parent, labels = defaults.labels): Promise<Directory> {
  const key = `${parent}|${labels.join(",")}`;
  if (!cache || cache.key !== key || Date.now() - cache.at > 60_000) {
    cache = { key, at: Date.now(), value: { parent, ...(await delegatesFromEns(parent, labels)) } };
  }
  return cache.value;
}

async function context(governor: string, proposalId: string) {
  if (!ADDRESS.test(governor) || !UINT.test(proposalId)) throw new BadRequest("adresse EVM et proposalId décimal attendus");
  const dir = await loadDirectory();
  if (governor.toLowerCase() !== dir.governor) throw new NotFound(`Governor inconnu : ENS ${dir.parent} annonce ${dir.governor}`);
  const proposal = await readProposal(governor.toLowerCase() as `0x${string}`, proposalId, dir.beneficiaries);
  if (!proposal) throw new NotFound("proposition introuvable sur le mirror node");
  return { dir, proposal };
}

/** Verdict de chaque délégué de l'annuaire ENS sur une proposition (ou d'un seul si `delegate` est fourni). */
export async function loadVerdicts(governor: string, proposalId: string, delegate?: string): Promise<DelegateVerdict[]> {
  if (delegate !== undefined && !ADDRESS.test(delegate)) throw new BadRequest("adresse de délégué invalide");
  const { dir, proposal } = await context(governor, proposalId);
  const targets = delegate ? dir.delegates.filter(d => d.address === delegate.toLowerCase()) : dir.delegates;
  if (delegate && !targets.length) throw new NotFound("délégué absent de l'annuaire ENS");
  return Promise.all(targets.map(async (d) =>
    ({ delegate: d.address, ens: d.ens, ...verify(await gatherEvidence(proposal, d, dir.reportTopic)) })));
}

/** Mandat en vigueur au snapshot pour chaque délégué, avec son hash SHA-256 (JSON canonique, RFC 8785). */
export async function loadMandates(governor: string, proposalId: string): Promise<DelegateMandate[]> {
  const { dir, proposal } = await context(governor, proposalId);
  return Promise.all(dir.delegates.map(async (d) => {
    const ev = await gatherEvidence(proposal, d, dir.reportTopic);
    const mandate = mandateAtSnapshot(ev.mandates, proposal.snapshotSeconds);
    if (!mandate) return { delegate: d.address, ens: d.ens, topic: d.topic, mandate: null };
    const { published, ...body } = mandate;
    return { delegate: d.address, ens: d.ens, topic: d.topic, mandate: {
      version: mandate.version, minimumMonths: mandate.minimumMonths, published,
      hash: await sha256({ type: "mandate", v: 1, ...body }) } };
  }));
}

/** JSON canonique : clés triées, sans espaces (suffisant pour nos objets : chaînes, entiers, objets simples). */
export function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical((value as any)[k])}`).join(",")}}`;
}

async function sha256(value: unknown): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(value)));
  return "0x" + [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
