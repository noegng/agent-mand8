# Scripts testnet (Dev A)

Hedera testnet et Sepolia uniquement. Le `.env` (hors git) fournit `HEDERA_PRIVATE_KEY` et `HEDERA_EVM_ADDRESS`, un compte ECDSA de test alimenté (environ 30 HBAR pour un amorçage complet).

```sh
npm ci && (cd ../contracts && forge build)
node --env-file=/chemin/vers/.env bootstrap.mjs   # comptes, jeton, Governor, topics, mandats, rapport, délégations
node --env-file=/chemin/vers/.env ens.mjs         # noms ENS des délégués (Sepolia), à partir du déploiement
node --env-file=/chemin/vers/.env propose.mjs     # ouvre un scrutin : engager 30 000 sur 100 000
node propose.mjs --as holder2                     # idem avec la clé du second détenteur (state/), sans .env
node --env-file=/chemin/vers/.env smoke-vote.mjs reserve <proposalId> [--diverge]   # vote de fumée sans modèle
node --env-file=/chemin/vers/.env delegate.mjs <reserve|growth>   # la détentrice déplace ses 60 voix
```

- `bootstrap.mjs` peut être relancé : chaque étape réussie est notée dans `state/testnet.json` et sautée ensuite. Ce fichier contient les clés générées des délégués et du second détenteur. Il est ignoré par git, ne le partagez jamais. Pour repartir de zéro, déplacez-le ailleurs.
- Le script écrit `deployments/testnet.json`, qui ne contient que des adresses publiques : jeton, Governor, délégués, topics et noms ENS. Le vérificateur et le web le lisent.
- `ens.mjs` réécrit, sur le resolver de `mandate-delegates.eth` :
  - pour chaque délégué : son adresse Hedera (coinType `0x80000128`), son `agent-context` et son `hedera-mandate-topic` ;
  - sur le nom parent : `hedera-governor` et `hedera-report-topic`.

  Il relit ensuite le tout par le Universal Resolver.

- `smoke-vote.mjs` remplace l'agent pour les tests : `packages/mandate` décide, la justification est publiée sur le topic du délégué, puis `castVoteWithReason` la cite. Avec `--diverge`, le script vote à l'opposé de la règle et l'explication commence par « INJECTED DIVERGENT EXAMPLE ».
- **État de départ de la démo** : la détentrice délègue à Réserve. Après une répétition de la scène 5, revenir à cet état avec `delegate.mjs reserve`.
- `smoke-vote.mjs` attend l'ouverture du scrutin (fin du délai de vote) et réutilise une justification déjà publiée pour ce scrutin, au lieu d'en publier une seconde.
- Les messages HCS de plus de 1 024 octets sont découpés en fragments par le SDK. `readTopic` (ici) et le vérificateur les recollent. Leur référence `hcs:<topic>/<seq>` est la séquence du premier fragment, celle que renvoie le reçu.
