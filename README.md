# Agentic Markets

Des délégués IA votent sur des propositions de trésorerie selon un mandat public. Chaque détenteur peut vérifier le vote de son délégué avant de lui renouveler sa confiance.

## Démarrer

Depuis la racine du dépôt, lancer le scénario avec Node.js, sans dépendance ni compte Hedera.

```sh
npm test   # ou : node spikes/mandate.mjs
```

Le scénario local compare deux votes simulés à leurs mandats, puis injecte un vote divergent pour vérifier sa détection. Le script quitte avec une erreur si une assertion échoue.

## Travailler ensemble

Lire d'abord [`CLAUDE.md`](CLAUDE.md) puis [`docs/team-rules.md`](docs/team-rules.md) : rôles, propriété des fichiers,
branches `dev-a/*` `dev-b/*` `dev-c/*`, PR vers `main`, `npm test` vert avant de fusionner. Avancement dans
[`docs/plan.md`](docs/plan.md). Hedera testnet uniquement ; copier `.env.example` en `.env`, jamais commité.
