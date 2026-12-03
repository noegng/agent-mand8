# Agentic Markets

Des délégués IA votent sur des propositions de trésorerie selon un mandat public. Chaque détenteur peut vérifier le vote de son délégué avant de lui renouveler sa confiance.

## Démarrer

Depuis la racine du dépôt, lancer le scénario avec Node.js, sans dépendance ni compte Hedera.

```sh
node spikes/mandate.mjs
```

Le scénario local compare deux votes simulés à leurs mandats, puis injecte un vote divergent pour vérifier sa détection. Le script quitte avec une erreur si une assertion échoue.

## Travailler ensemble

Partir de la branche main à jour, développer sur une branche dédiée et ouvrir une pull request. La spécification globale et la répartition des rôles seront décidées en équipe. Les essais réseau du projet utilisent Hedera testnet.
