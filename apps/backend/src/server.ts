// Back Railway (Dev A, tâche A2) : fait tourner les délégués IA (apps/agent, Dev B) et expose au web
// les actions qui demandent une clé. Contrat : docs/interfaces.md, « Déploiement ».
//
//   POST /api/ballots                       ouvre un scrutin « engager 30 000 sur 100 000 » (1 toutes les 10 min)
//   POST /api/delegation  {"to": "reserve" | "growth"}   la détentrice déplace ses voix (scène 5)
//   GET  /api/status                        agents, dernier scrutin, soldes, budget du modèle (docs/operations.md)
//
// Variables d'environnement (Railway ; Hedera testnet uniquement) :
//   HEDERA_PRIVATE_KEY   clé de la détentrice : ouvre les scrutins et délègue (jamais envoyée au navigateur)
//   AM_ACCOUNTS_JSON     comptes des délégués, même forme que state/testnet.json { accounts: { reserve, growth } }
//                        (à défaut : le fichier state/testnet.json, pour un lancement local)
//   AM_CORS_ORIGINS      origines autorisées, séparées par des virgules. « * » vaut une suite de lettres, chiffres
//                        ou tirets : https://agentic-markets-*.vercel.app accepte les préversions du projet
//   ANTHROPIC_API_KEY, AM_MODEL   modèle des délégués (décision n°6) ; sans clé, règle seule
//   AM_BALLOT_COOLDOWN_SECONDS (600), AM_ALLOCATION (30000), PORT (8080)
//   Budget de démo (A6, docs/operations.md) : AM_MODEL_DAILY_CALLS (200 appels au modèle par jour UTC, puis règle seule),
//   AM_MIN_DELEGATE_HBAR (2 : agents en pause sous ce solde), AM_MIN_HOLDER_HBAR (5 : scrutins et délégation refusés
//   en dessous), AM_AGENTS_PAUSED=1 (pause manuelle). Les preuves historiques restent lisibles : le vérificateur
//   tourne dans le navigateur.

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { Contract, Interface, JsonRpcProvider, Wallet } from "ethers";
import { startDelegates } from "../../agent/src/main.ts";
import { modelFromEnv, DEFAULT_MODEL } from "../../agent/src/adapters/model.ts";
import { BudgetedModel, holderRefusal, pauseReason, type Balances } from "./limits.ts";

const ROOT = new URL("../../../", import.meta.url);
const MIRROR = process.env.AM_MIRROR ?? "https://testnet.mirrornode.hedera.com/api/v1";
const PORT = Number(process.env.PORT ?? 8080);
const COOLDOWN = Number(process.env.AM_BALLOT_COOLDOWN_SECONDS ?? 600);
const ALLOCATION = BigInt(process.env.AM_ALLOCATION ?? 30000);
const MODEL_DAILY_CALLS = Number(process.env.AM_MODEL_DAILY_CALLS ?? 200);
const MIN_DELEGATE_HBAR = Number(process.env.AM_MIN_DELEGATE_HBAR ?? 2);
const MIN_HOLDER_HBAR = Number(process.env.AM_MIN_HOLDER_HBAR ?? 5);
const MANUAL_PAUSE = process.env.AM_AGENTS_PAUSED === "1";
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
// Décision n°6 : Claude (AM_MODEL, claude-haiku-5-5) si ANTHROPIC_API_KEY est définie, sinon règle seule.
// La règle chiffrée reste le garde-fou avant signature, et sert de repli si l'API échoue ou si le budget du jour est épuisé.
const model = new BudgetedModel(modelFromEnv(), process.env.AM_MODEL || DEFAULT_MODEL, MODEL_DAILY_CALLS);
const config = {
  governor: deployment.governor,
  reportTopic: deployment.reportTopic,
  // Seul bénéficiaire prévu par la démo (publié aussi sur ENS, `hedera-beneficiaries`) : un transfert de la
  // trésorerie vers une autre adresse vaut abstention, même si son montant respecte le mandat.
  beneficiaries: [deployment.secondHolder],
  model,
  delegates: deployment.delegates.map(d => {
    const a = accounts[d.name];
    if (!a?.key) throw new Error(`clé du délégué ${d.name} absente`);
    if (a.evm.toLowerCase() !== d.address) throw new Error(`clé du délégué ${d.name} ne correspond pas au déploiement`);
    return { name: d.name, accountId: a.id, privateKey: a.key, topic: d.topic };
  }),
};

// Dernier vote réussi et dernier passage en échec, relevés dans le journal des agents (GET /api/status).
let lastVote: { at: string; message: string } | null = null;
let lastFailure: { at: string; message: string } | null = null;
const log = (message: string) => {
  console.log(`[agents] ${message}`);
  if (/ : voted$/.test(message)) lastVote = { at: new Date().toISOString(), message };
  else if (/échec|impossible|illisible/.test(message)) lastFailure = { at: new Date().toISOString(), message };
};

let agents: { stop(): Promise<void> } | null = null;
let paused: string | null = null;
let balances: Balances = {};
let balancesAt: string | null = null;

async function readBalances(): Promise<Balances> {
  const entries = await Promise.all([["holder", deployment.holder], ...deployment.delegates.map(d => [d.name, d.accountId])]
    .map(async ([name, account]) => [name, await hbarOf(account!)] as const));
  return Object.fromEntries(entries);
}

/** Démarre ou met en pause les agents selon les soldes des délégués (A6). Appelé au démarrage puis chaque minute. */
async function applyBudget() {
  balances = await readBalances();
  balancesAt = new Date().toISOString();
  const delegateBalances = Object.fromEntries(deployment.delegates.map(d => [d.name, balances[d.name] ?? null]));
  const reason = pauseReason(delegateBalances, MIN_DELEGATE_HBAR, MANUAL_PAUSE);
  if (reason && agents) { console.warn(`[backend] agents en pause : ${reason}`); const a = agents; agents = null; await a.stop(); }
  if (!reason && !agents && !shuttingDown) { if (paused) console.log("[backend] agents relancés"); agents = startDelegates(config, { log }); }
  paused = reason;
}
let shuttingDown = false;
const budgetTimer = setInterval(() => { applyBudget().catch(e => console.error(`[backend] budget : ${(e as Error).message}`)); }, 60_000);
await applyBudget();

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

async function hbarOf(account: string): Promise<number | null> {
  try {
    const res = await fetch(`${MIRROR}/accounts/${account}`, { signal: AbortSignal.timeout(8000) });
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
    if (req.method === "GET" && path === "/api/status") {
      const holderHbar = await hbarOf(deployment.holder);
      return send(req, res, 200, {
        agents: agents ? "running" : "stopped", paused, lastBallot, hbar: holderHbar, governor: deployment.governor,
        lastVote, lastFailure, balances: { ...balances, holder: holderHbar }, balancesAt, model: model.usage(),
        limits: { ballotCooldownSeconds: COOLDOWN, minDelegateHbar: MIN_DELEGATE_HBAR, minHolderHbar: MIN_HOLDER_HBAR, modelDailyCalls: MODEL_DAILY_CALLS },
      });
    }

    if (req.method === "POST" && path === "/api/ballots") {
      // Tous les visiteurs partagent le même scrutin et le même délai : le 429 renvoie le scrutin déjà ouvert.
      const wait = lastBallot ? Math.ceil(COOLDOWN - (Date.now() - lastBallot.openedAt) / 1000) : 0;
      if (wait > 0) return send(req, res, 429, { retryAfterSeconds: wait, lastBallot });
      if (busy) return send(req, res, 429, { retryAfterSeconds: 10, lastBallot });
      const refused = holderRefusal(await hbarOf(deployment.holder), MIN_HOLDER_HBAR) ?? (paused && `agents paused: ${paused}`);
      if (refused) return send(req, res, 503, { error: refused, paused: true });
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
      const refused = holderRefusal(await hbarOf(deployment.holder), MIN_HOLDER_HBAR);
      if (refused) return send(req, res, 503, { error: refused, paused: true });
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
server.listen(PORT, () => console.log(`[backend] http://localhost:${PORT}, CORS : ${ORIGINS.join(", ")}, modèle : ${model.usage().name} (${MODEL_DAILY_CALLS} appels par jour max)${paused ? `, agents en pause : ${paused}` : ""}`));

// Railway envoie SIGTERM au redéploiement : on laisse les agents finir leur passage.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, async () => {
    shuttingDown = true;
    clearInterval(budgetTimer);
    server.close();
    if (agents) await agents.stop();
    agents = null;
    provider.destroy();
    process.exit(0);
  });
}
