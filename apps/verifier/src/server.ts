// API du vérificateur pour le web (docs/interfaces.md, « API vérificateur → web »). Hedera testnet, sans dépendance HTTP.
//
//   node src/server.ts            (PORT, AM_ENS_PARENT, AM_DELEGATE_LABELS, AM_MIRROR, SEPOLIA_RPC facultatifs)
//
// GET /api/governors/{governor}/proposals/{proposalId}/verdicts
// GET /api/governors/{governor}/proposals/{proposalId}/delegates/{delegate}/verdict
// GET /api/governors/{governor}/proposals/{proposalId}/mandates
// GET /api/delegates      (identité ENS des délégués, sans scrutin)

import { createServer, type ServerResponse } from "node:http";
import { createHash } from "node:crypto";
import { verify, mandateAtSnapshot } from "./verify.ts";
import { delegatesFromEns, readProposal, gatherEvidence, SourceUnavailable, type Delegate } from "./sources.ts";

const PORT = Number(process.env.PORT ?? 8787);
const PARENT = process.env.AM_ENS_PARENT ?? "mandate-delegates.eth";
const LABELS = (process.env.AM_DELEGATE_LABELS ?? "reserve,growth").split(",");

// L'identité ENS change rarement : cache d'une minute pour ne pas interroger Sepolia à chaque appel.
let directory: { at: number; value: Awaited<ReturnType<typeof delegatesFromEns>> } | null = null;
async function ensDirectory() {
  if (!directory || Date.now() - directory.at > 60_000) directory = { at: Date.now(), value: await delegatesFromEns(PARENT, LABELS) };
  return directory.value;
}

/** SHA-256 du JSON canonique (RFC 8785, suffisant ici : chaînes, entiers et objets simples). */
function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical((value as any)[k])}`).join(",")}}`;
}
const sha256 = (value: unknown) => "0x" + createHash("sha256").update(canonical(value)).digest("hex");

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

const ADDRESS = /^0x[0-9a-fA-F]{40}$/, UINT = /^\d{1,78}$/;

async function route(path: string, res: ServerResponse) {
  const dir = await ensDirectory();
  if (path === "/api/delegates") return send(res, 200, { parent: PARENT, governor: dir.governor, reportTopic: dir.reportTopic, delegates: dir.delegates });

  const m = /^\/api\/governors\/([^/]+)\/proposals\/([^/]+)\/(verdicts|mandates|delegates\/([^/]+)\/verdict)$/.exec(path);
  if (!m) return send(res, 404, { error: "route inconnue" });
  const [, governor, proposalId, kind, delegateParam] = m;
  if (!ADDRESS.test(governor!) || !UINT.test(proposalId!) || (delegateParam && !ADDRESS.test(delegateParam)))
    return send(res, 400, { error: "paramètres invalides : adresses EVM et proposalId décimal attendus" });
  if (governor!.toLowerCase() !== dir.governor) return send(res, 404, { error: `Governor inconnu (ENS ${PARENT} annonce ${dir.governor})` });

  const proposal = await readProposal(governor!.toLowerCase() as `0x${string}`, proposalId!);
  if (!proposal) return send(res, 404, { error: "proposition introuvable sur le mirror node" });

  if (kind === "mandates") {
    const rows = await Promise.all(dir.delegates.map(async (d) => {
      const ev = await gatherEvidence(proposal, d, dir.reportTopic);
      const mandate = mandateAtSnapshot(ev.mandates, proposal.snapshotSeconds);
      const { published, ...body } = (mandate ?? {}) as any;
      return { delegate: d.address, ens: d.ens, topic: d.topic, mandate: mandate && {
        version: mandate.version, minimumMonths: mandate.minimumMonths, published: mandate.published,
        hash: sha256({ type: "mandate", v: 1, ...body }) } };
    }));
    return send(res, 200, rows);
  }

  const targets: Delegate[] = delegateParam
    ? dir.delegates.filter(d => d.address === delegateParam.toLowerCase())
    : dir.delegates;
  if (delegateParam && !targets.length) return send(res, 404, { error: "délégué absent de l'annuaire ENS" });
  const verdicts = await Promise.all(targets.map(async (d) =>
    ({ delegate: d.address, ens: d.ens, ...verify(await gatherEvidence(proposal, d, dir.reportTopic)) })));
  return send(res, 200, delegateParam ? verdicts[0] : verdicts);
}

createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, null);
  if (req.method !== "GET") return send(res, 405, { error: "GET seulement" });
  try { await route(new URL(req.url ?? "/", "http://x").pathname, res); }
  catch (e) {
    const unavailable = e instanceof SourceUnavailable || /fetch failed|timeout|HTTP request failed/i.test(String(e));
    console.error(e);
    send(res, unavailable ? 503 : 500, { error: unavailable ? "source indisponible, réessayer" : "erreur interne" });
  }
}).listen(PORT, () => console.log(`vérificateur sur http://localhost:${PORT} (ENS ${PARENT})`));
