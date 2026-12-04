# Agentic Markets

Des délégués IA votent sur des propositions de trésorerie selon un mandat public. Chaque détenteur peut vérifier le vote de son délégué avant de lui renouveler sa confiance.

- **Site** : https://agentic-markets-ten.vercel.app. Les verdicts y sont calculés dans le navigateur du visiteur, à partir des sources publiques.
- **Back** : https://backend-production-242101ba.up.railway.app/api/status. Les agents y tournent en continu.
- **Preuves** : [`docs/PROOF.md`](docs/PROOF.md), chaque transaction de la démo avec son lien HashScan ou Etherscan.

Hedera testnet et Sepolia uniquement : aucun fonds réel.

## Architecture

```
 Sepolia (ENS)                           Hedera testnet
 mandate-delegates.eth                   ┌──────────────────────────────────────────┐
  ├ hedera-governor ───────────────────▶ │ MandateGovernor (OZ 5, vote horodaté)     │
  ├ hedera-report-topic ─────────────┐   │  ▲ castVoteWithReason                     │
  ├ reserve.  → adresse Hedera       │   │  │ "hcs:<topic>/<seq> <vote> (<clause>)"  │
  │            + hedera-mandate-topic│   │ HCS : 1 topic par délégué (mandat,        │
  └ growth.   → idem                 └─▶ │       justifications) + 1 topic rapport   │
                                         └──────────────▲───────────────┬────────────┘
                                                        │ signe         │ mirror node
   Railway : apps/backend ─────────────────────────────┘               │ (lecture seule)
    ├ startDelegates (apps/agent) : 2 délégués, 1 passage / 10 s       │
    └ POST /api/ballots · POST /api/delegation · GET /api/status       │
                                                                        ▼
   Vercel : apps/web ── vérificateur dans le navigateur (apps/verifier/src/browser.ts)
                         ENS → délégués ; HCS + Governor → pièces ; verify() → verdict
```

| Élément | Où | Rôle |
|---|---|---|
| `contracts/` | Hedera testnet | `MandateToken` (ERC20Votes) et `MandateGovernor` : 100 voix, trésorerie de 100 000 jetons |
| `packages/mandate` | partagé | Règle pure : mandat + proposition + rapport → vote attendu. La même fonction sert à l'agent avant de signer et au vérificateur après coup |
| `apps/agent` | Railway | Le délégué : lit son mandat et le rapport sur HCS, décide, publie sa justification sur HCS, puis vote en la citant |
| `apps/backend` | Railway | Fait tourner les agents ; ouvre un scrutin et déplace la délégation pour la démo. Les clés restent ici |
| `apps/verifier` | navigateur | Recalcule chaque verdict sans faire confiance au back : *fidèle*, *divergent* ou *en attente* (pièce manquante) |
| `apps/web` | Vercel | Scrutins, mandats, votes et verdicts |
| ENS (Sepolia, ENSv2) | `mandate-delegates.eth` | Annuaire : le Governor, le topic du rapport, et pour chaque délégué son adresse Hedera (ENSIP-11) et son topic de mandat |

## Comment le délégué décide

Chaque délégué publie son **mandat** sur son topic HCS, par exemple « garder au moins 9 mois de dépenses en réserve ». Le mandat en vigueur est le dernier publié strictement avant le snapshot du scrutin.

Il en va de même pour le **rapport de trésorerie** (topic `0.0.11719662`) : seul compte un rapport antérieur au snapshot et âgé de moins de 30 jours. Celui de la démo annonce 100 000 jetons en trésorerie et 10 000 de dépenses par mois.

Pour une proposition « engager 30 000 », il resterait 70 000 :

| Délégué | Mandat | Seuil | Vote |
|---|---|---|---|
| `reserve.mandate-delegates.eth` | 9 mois | 90 000 | **contre** (70 000 < 90 000) |
| `growth.mandate-delegates.eth` | 6 mois | 60 000 | **pour** (70 000 ≥ 60 000) |

Le délégué s'abstient, en citant la clause, si l'action n'est pas reconnue, s'il n'y a pas de rapport, si le rapport est trop vieux ou daté après le snapshot, ou si le rapport porte sur un autre actif.

**Garde-fou** : la règle est rejouée avant la signature, et le délégué ne vote jamais contre elle. Ce qu'il publie suit toujours le même ordre :
1. sa justification sur HCS (mandat, rapport, vote, explication) ;
2. son vote avec `castVoteWithReason`, dont la raison cite cette justification (`hcs:<topic>/<séquence>`).

Au redémarrage, le délégué reprend les scrutins ouverts sans voter deux fois (`hasVoted`) ni republier de justification.

**Vérification** : le vérificateur relit les mêmes pièces depuis les sources publiques (ENS, HCS, mirror node) et rejoue la même règle. Il compare le résultat au vote enregistré sur le Governor. Un vote contraire au mandat est marqué *divergent*. La démo en contient un, injecté exprès (scrutin 2 dans `deployments/ballots.json`).

## Démarrer

```sh
npm test                                  # 53 tests : règle, vérificateur, agent ; sans compte ni réseau
```

Lire les verdicts réels du testnet, sans clé (Node ≥ 24) :

```sh
npm ci --prefix apps/verifier && node apps/verifier/src/server.ts
curl localhost:8787/api/governors/0xd94acd0193c970aee44a8c6c35d0e59f1fa30224/proposals/<proposalId>/verdicts
```

Les `proposalId` de la démo sont dans [`deployments/ballots.json`](deployments/ballots.json), les adresses dans [`deployments/testnet.json`](deployments/testnet.json).

Rejouer la démo sur son propre compte testnet :
- `scripts/` : amorçage, scrutin, votes de fumée, voir [`scripts/README.md`](scripts/README.md) ;
- `apps/backend/` : agents et API, voir [`apps/backend/README.md`](apps/backend/README.md).

## Travailler ensemble

Lire d'abord [`CLAUDE.md`](CLAUDE.md), puis [`docs/team-rules.md`](docs/team-rules.md) : rôles, propriété des fichiers, branches `dev-a/*`, `dev-b/*`, `dev-c/*`, PR vers `main`, `npm test` vert avant de fusionner.

L'avancement est suivi dans [`docs/plan.md`](docs/plan.md). Hedera testnet uniquement : copier `.env.example` en `.env`, jamais commité.
