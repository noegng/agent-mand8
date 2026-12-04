# Back Railway (Dev A, tâche A2)

Un seul processus Node 24. Il fait tourner les délégués IA (`startDelegates` de `apps/agent`, Dev B) et expose au web les actions qui demandent une clé. Contrat : `docs/interfaces.md`, « Déploiement ».

| Route | Effet |
|---|---|
| `POST /api/ballots` | Ouvre un scrutin « engager 30 000 sur 100 000 ». `201 { proposalId, snapshotSeconds, voteEnd, tx }`, ou `429 { retryAfterSeconds }` (1 scrutin toutes les 10 min). |
| `POST /api/delegation` `{"to":"reserve"\|"growth"}` | La détentrice déplace ses voix. `200 { tx, to, effectiveFrom: "next-snapshot" }` |
| `GET /api/status` | `{ agents, lastBallot, hbar, governor }` |

## Lancer en local
```sh
npm ci --prefix apps/agent && npm ci --prefix apps/backend
PORT=8794 AM_CORS_ORIGINS="http://localhost:3000" node --env-file=/chemin/vers/.env apps/backend/src/server.ts
```
En local, les clés des délégués sont lues dans `state/testnet.json`.

## Railway
- Service relié au repo, avec la racine du repo comme répertoire. Le fichier de config est `railway.json` à la racine, lu par défaut par Railway (build : `npm ci` d'`apps/agent` et d'`apps/backend` ; démarrage : `node apps/backend/src/server.ts` ; healthcheck sur `/api/status`).
- Variables :
  - `HEDERA_PRIVATE_KEY` : la clé de la détentrice, vérifiée contre `deployments/testnet.json` ;
  - `AM_ACCOUNTS_JSON` : le contenu de `state/testnet.dev-b.json` (comptes des délégués) ;
  - `AM_CORS_ORIGINS` : le domaine Vercel de production, puis le suffixe des préversions, par exemple `https://<projet>.vercel.app,*-<équipe>.vercel.app`. Éviter `*.vercel.app` seul, qui autorise n'importe quel site Vercel.
- Déployé : `https://backend-production-242101ba.up.railway.app` (projet Railway `agentic-markets`, service `backend`), par `railway up -s backend` depuis la racine du repo, pas à chaque merge.
- Les clés ne quittent jamais le back : le navigateur n'en voit aucune et les journaux n'en écrivent aucune.
- Au redéploiement, Railway envoie SIGTERM : les agents terminent leur passage, puis le processus s'arrête.
