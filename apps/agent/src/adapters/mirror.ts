// Lecture du mirror node Hedera testnet (REST public, sans clé). Pas de TDD (team-rules §5) :
// validé par le test de fumée sur testnet (src/cli.ts).

import type { HcsRef } from "../../../../packages/types/src/index.ts";
import type { TopicMessage } from "../evidence.ts";

export const MIRROR = process.env.AM_MIRROR ?? "https://testnet.mirrornode.hedera.com/api/v1";

/** GET sur le mirror ; `null` sur 404, erreur sur toute autre réponse. */
export async function mirrorGet(pathOrUrl: string): Promise<any | null> {
  const url = pathOrUrl.startsWith("http") ? pathOrUrl : `${MIRROR}${pathOrUrl}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`mirror HTTP ${res.status} sur ${url}`);
  return res.json();
}

/** Parcourt toutes les pages d'une liste du mirror (`links.next` est un chemin absolu /api/v1/...). */
export async function* mirrorPages(path: string): AsyncGenerator<any> {
  for (let url: string | null = `${MIRROR}${path}`; url;) {
    const page = await mirrorGet(url);
    if (!page) return;
    yield page;
    url = page.links?.next ? new URL(page.links.next, MIRROR).href : null;
  }
}

/** Décode un message HCS du mirror : enveloppe v1 sur un seul fragment, sinon ignoré. */
function decode(m: any): TopicMessage | null {
  try {
    const body = JSON.parse(Buffer.from(m.message, "base64").toString("utf8"));
    if (body?.v !== 1 || typeof body.type !== "string") return null;
    return { ...body, published: { topicId: m.topic_id, sequence: String(m.sequence_number), consensusTimestamp: m.consensus_timestamp } };
  } catch {
    return null;
  }
}

/** Tous les messages v1 d'un topic, dans l'ordre de consensus. */
export async function topicMessages(topicId: string): Promise<TopicMessage[]> {
  const out: TopicMessage[] = [];
  for await (const page of mirrorPages(`/topics/${topicId}/messages?order=asc&limit=100`)) {
    for (const m of page.messages ?? []) {
      const decoded = decode(m);
      if (decoded) out.push(decoded);
    }
  }
  return out;
}

/** Attend qu'un message soumis soit visible sur le mirror (délai d'indexation d'environ 2 s). */
export async function waitForMessage(topicId: string, sequence: string, timeoutMs = 15_000): Promise<HcsRef> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const m = await mirrorGet(`/topics/${topicId}/messages/${sequence}`);
    if (m?.consensus_timestamp) return { topicId, sequence, consensusTimestamp: m.consensus_timestamp };
    await new Promise(r => setTimeout(r, 1_000));
  }
  throw new Error(`message ${topicId}/${sequence} absent du mirror après ${timeoutMs / 1000} s`);
}

/** Logs d'un contrat, du plus récent au plus ancien. */
export async function* contractLogs(address: string): AsyncGenerator<{ topics: string[]; data: string; transaction_hash: string }> {
  for await (const page of mirrorPages(`/contracts/${address}/results/logs?order=desc&limit=100`)) {
    yield* page.logs ?? [];
  }
}
