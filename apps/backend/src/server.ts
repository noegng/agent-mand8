// Back Railway (Dev A, tâche A2) : fait tourner les délégués IA (apps/agent, Dev B) et expose au web
// les actions qui demandent une clé. Contrat : docs/interfaces.md, « Déploiement ».
//
//   POST /api/ballots                       ouvre un scrutin « engager 30 000 sur 100 000 » (1 toutes les 10 min)
//   POST /api/delegation  {"to": "reserve" | "growth"}   la détentrice déplace ses voix (scène 5)
//   GET  /api/status                        agents, dernier scrutin, solde HBAR du compte de démo
//
// Variables d'environnement (Railway ; Hedera testnet uniquement) :
//   HEDERA_PRIVATE_KEY   clé de la détentrice : ouvre les scrutins et délègue (jamais envoyée au navigateur)
//   AM_ACCOUNTS_JSON     comptes des délégués, même forme que state/testnet.json { accounts: { reserve, growth } }
//                        (à défaut : le fichier state/testnet.json, pour un lancement local)
//   AM_CORS_ORIGINS      origines autorisées, séparées par des virgules. « * » vaut une suite de lettres, chiffres
//                        ou tirets : https://agentic-markets-*.vercel.app accepte les préversions du projet
//   ANTHROPIC_API_KEY, AM_MODEL   modèle des délégués (décision n°6) ; sans clé, règle seule
//   AM_BALLOT_COOLDOWN_SECONDS (600), AM_ALLOCATION (30000), PORT (8080)

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { Contract, Interface, JsonRpcProvider, Wallet } from "ethers";
import { startDelegates } from "../../agent/src/main.ts";
import { modelFromEnv } from "../../agent/src/adapters/model.ts";

const ROOT = new URL("../../../", import.meta.url);
const MIRROR = process.env.AM_MIRROR ?? "https://testnet.mirrornode.hedera.com/api/v1";
const PORT = Number(process.env.PORT ?? 8080);
const COOLDOWN = Number(process.env.AM_BALLOT_COOLDOWN_SECONDS ?? 600);
const ALLOCATION = BigInt(process.env.AM_ALLOCATION ?? 30000);
const ORIGINS = (process.env.AM_CORS_ORIGINS ?? "http://localhost:3000").split(",").map(s => s.trim()).filter(Boolean);

type Deployment = {
  token: string; governor: string; holder: string; secondHolder: string; reportTopic: string;
  delegates: { name: string; address: string; accountId: string; topic: string }[];
};
const deployment: Deployment = JSON.parse(await readFile(new URL("deployments/testnet.json", ROOT), "utf8"));
const accounts: Record<string, { key: string; id: string; evm: string }> = process.env.AM_ACCOUNTS_JSON
  ? JSON.parse(process.env.AM_ACCOUNTS_JSON).accounts
  : JSON.parse(await readFile(new URL("state/testnet.json", ROOT), "utf8")).accounts;

const provider = new JsonRpcProvider(process.env.AM_HEDERA_RPC ?? "https://testnet.hashio.io/api", 296, { batchMaxCount: 1, staticNetwork: true });
const holderKey = process.env.HEDERA_PRIVATE_KEY?.trim().replace(/^0x/, "");
if (!holderKey) throw new Error("HEDERA_PRIVATE_KEY manquant");
const holder = new Wallet("0x" + holderKey, provider);
if (holder.address.toLowerCase() !== deployment.holder) throw new Error("HEDERA_PRIVATE_KEY n'est pas la détentrice de deployments/testnet.json");

const governor = new Contract(deployment.governor, [
  "function propose(address[] targets, uint256[] values, bytes[] calldatas, string description) returns (uint256)",
  "event ProposalCreated(uint256 proposalId, address proposer, address[] targets, uint256[] values, string[] signatures, bytes[] calldatas, uint256 voteStart, uint256 voteEnd, string description)",
], holder);
const token = new Contract(deployment.token, ["function delegate(address)", "function transfer(address, uint256) returns (bool)"], holder);

// ---------- Agents (Dev B) ----------
const agents = startDelegates({
  governor: deployment.governor,
  reportTopic: deployment.reportTopic,
  // Seul bénéficiaire prévu par la démo (publié aussi sur ENS, `hedera-beneficiaries`) : un transfert de la
  // trésorerie vers une autre adresse vaut abstention, même si son montant respecte le mandat.
  beneficiaries: [deployment.secondHolder],
  // Décision n°6 : Claude (AM_MODEL, claude-haiku-5-5) si ANTHROPIC_API_KEY est définie, sinon règle seule.
  // La règle chiffrée reste le garde-fou avant signature, et sert de repli si l'API échoue.
  model: modelFromEnv(),
  delegates: deployment.delegates.map(d => {
    const a = accounts[d.name];
    if (!a?.key) throw new Error(`clé du délégué ${d.name} absente`);
    if (a.evm.toLowerCase() !== d.address) throw new Error(`clé du délégué ${d.name} ne correspond pas au déploiement`);
    return { name: d.name, accountId: a.id, privateKey: a.key, topic: d.topic };
  }),
});
let agentsRunning = true;

// ---------- Actions ----------
let lastBallot: { proposalId: string; snapshotSeconds: string; voteEnd: string; tx: string; openedAt: number } | null = null;
let busy = false; // une transaction de la détentrice à la fois (nonce)

async function openBallot() {
  const calldata = new Interface(["function transfer(address, uint256)"]).encodeFunctionData("transfer", [deployment.secondHolder, ALLOCATION]);
  const tx = await governor.propose([deployment.token], [0], [calldata],
    `Commit ${ALLOCATION} of the treasury to the growth programme (${new Date().toISOString()})`);
  const receipt = await tx.wait(1, 120_000);
  if (receipt?.status !== 1) throw new Error("proposition en échec");
  const event = receipt.logs.map((l: any) => { try { return governor.interface.parseLog(l); } catch { return null; } })
    .find((e: any) => e?.name === "ProposalCreated");
  return { proposalId: event!.args.proposalId.toString(), snapshotSeconds: event!.args.voteStart.toString(),
    voteEnd: event!.args.voteEnd.toString(), tx: tx.hash, openedAt: Date.now() };
}

async function hbarBalance(): Promise<number | null> {
  try {
    const res = await fetch(`${MIRROR}/accounts/${deployment.holder}`, { signal: AbortSignal.timeout(8000) });
    return res.ok ? (await res.json()).balance.balance / 1e8 : null;
  } catch { return null; }
}

// ---------- HTTP ----------
// Motif d'origine : « * » couvre [a-z0-9-]* (jamais un point ni « / »), le reste est littéral.
const PATTERNS = ORIGINS.map(o => new RegExp("^" + o.split("*").map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[a-z0-9-]*") + "$"));
function allowed(origin: string | undefined): string | null {
  return origin && PATTERNS.some(p => p.test(origin)) ? origin : null;
}

function send(req: IncomingMessage, res: ServerResponse, status: number, body?: unknown) {
  const origin = allowed(req.headers.origin);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
    ...(origin ? { "access-control-allow-origin": origin, "vary": "Origin",
      "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type" } : {}),
  });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<any> {
  let raw = "";
  for await (const chunk of req) { raw += chunk; if (raw.length > 1024) throw new Error("corps trop long"); }
  return raw ? JSON.parse(raw) : {};
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? "/", "http://x").pathname;
  try {
    if (req.method === "OPTIONS") return send(req, res, 204);
    if (req.method === "GET" && path === "/api/status")
      return send(req, res, 200, { agents: agentsRunning ? "running" : "stopped", lastBallot, hbar: await hbarBalance(),
        governor: deployment.governor });

    if (req.method === "POST" && path === "/api/ballots") {
      const wait = lastBallot ? Math.ceil(COOLDOWN - (Date.now() - lastBallot.openedAt) / 1000) : 0;
      if (wait > 0) return send(req, res, 429, { retryAfterSeconds: wait });
      if (busy) return send(req, res, 429, { retryAfterSeconds: 10 });
      busy = true;
      try { lastBallot = await openBallot(); } finally { busy = false; }
      const { openedAt, ...ballot } = lastBallot;
      return send(req, res, 201, ballot);
    }

    if (req.method === "POST" && path === "/api/delegation") {
      const { to } = await readBody(req);
      const target = deployment.delegates.find(d => d.name === to);
      if (!target) return send(req, res, 400, { error: `"to" doit valoir ${deployment.delegates.map(d => d.name).join(" ou ")}` });
      if (busy) return send(req, res, 429, { retryAfterSeconds: 10 });
      busy = true;
      try {
        const tx = await token.delegate(target.address);
        const receipt = await tx.wait(1, 120_000);
        if (receipt?.status !== 1) throw new Error("délégation en échec");
        return send(req, res, 200, { tx: tx.hash, to: target.name, effectiveFrom: "next-snapshot" });
      } finally { busy = false; }
    }
    return send(req, res, 404, { error: "route inconnue" });
  } catch (e) {
    console.error(`[backend] ${req.method} ${path} :`, (e as Error).message);
    return send(req, res, 500, { error: "échec de la transaction, réessayer" });
  }
});
server.listen(PORT, () => console.log(`[backend] http://localhost:${PORT}, CORS : ${ORIGINS.join(", ")}, modèle : ${process.env.ANTHROPIC_API_KEY ? process.env.AM_MODEL || "claude-haiku-5-5" : "règle seule"}`));

// Railway envoie SIGTERM au redéploiement : on laisse les agents finir leur passage.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, async () => {
    server.close();
    agentsRunning = false;
    await agents.stop();
    provider.destroy();
    process.exit(0);
  });
}
