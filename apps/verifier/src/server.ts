// API HTTP du vérificateur (docs/interfaces.md, « API vérificateur → web »), sans dépendance HTTP.
// Le web de démo utilise browser.ts dans le navigateur ; ce serveur sert aux tests et aux intégrations.
//
//   node src/server.ts            (PORT, AM_ENS_PARENT, AM_DELEGATE_LABELS, AM_MIRROR, SEPOLIA_RPC facultatifs)
//
// GET /api/delegates
// GET /api/governors/{governor}/proposals/{proposalId}/verdicts
// GET /api/governors/{governor}/proposals/{proposalId}/delegates/{delegate}/verdict
// GET /api/governors/{governor}/proposals/{proposalId}/mandates

import { createServer, type ServerResponse } from "node:http";
import { configure, loadDirectory, loadVerdicts, loadMandates, BadRequest, NotFound, SourceUnavailable, DEFAULT_PARENT, DEFAULT_LABELS } from "./api.ts";

const PORT = Number(process.env.PORT ?? 8787);
const PARENT = process.env.AM_ENS_PARENT ?? DEFAULT_PARENT;
const LABELS = process.env.AM_DELEGATE_LABELS?.split(",") ?? DEFAULT_LABELS;
configure(PARENT, LABELS);

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "cache-control": "no-store" });
  res.end(status === 204 ? undefined : JSON.stringify(body));
}

async function route(path: string, res: ServerResponse) {
  if (path === "/api/delegates") return send(res, 200, await loadDirectory());
  const m = /^\/api\/governors\/([^/]+)\/proposals\/([^/]+)\/(verdicts|mandates|delegates\/([^/]+)\/verdict)$/.exec(path);
  if (!m) return send(res, 404, { error: "route inconnue" });
  const [, governor, proposalId, kind, delegate] = m;
  if (kind === "mandates") return send(res, 200, await loadMandates(governor!, proposalId!));
  const verdicts = await loadVerdicts(governor!, proposalId!, delegate);
  return send(res, 200, delegate ? verdicts[0] : verdicts);
}

createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, null);
  if (req.method !== "GET") return send(res, 405, { error: "GET seulement" });
  try { await route(new URL(req.url ?? "/", "http://x").pathname, res); }
  catch (e) {
    if (e instanceof BadRequest) return send(res, 400, { error: e.message });
    if (e instanceof NotFound) return send(res, 404, { error: e.message });
    const unavailable = e instanceof SourceUnavailable || /fetch failed|timeout|HTTP request failed/i.test(String(e));
    console.error(e);
    send(res, unavailable ? 503 : 500, { error: unavailable ? "source indisponible, réessayer" : "erreur interne" });
  }
}).listen(PORT, () => console.log(`vérificateur sur http://localhost:${PORT} (ENS ${PARENT})`));
