# Scripts testnet (Dev A)

Hedera testnet et Sepolia uniquement. Le `.env` (hors git) fournit `HEDERA_PRIVATE_KEY` et `HEDERA_EVM_ADDRESS`, un compte ECDSA de test alimenté (environ 30 HBAR pour un amorçage complet).

```sh
npm ci && (cd ../contracts && forge build)
node --env-file=/chemin/vers/.env bootstrap.mjs   # comptes, jeton, Governor, topics, mandats, rapport, délégations
node --env-file=/chemin/vers/.env ens.mjs         # noms ENS des délégués (Sepolia), à partir du déploiement
```

- `bootstrap.mjs` peut être relancé : chaque étape réussie est notée dans `state/testnet.json` et sautée ensuite. Ce fichier contient les clés générées des délégués et du second détenteur. Il est ignoré par git, ne le partagez jamais. Pour repartir de zéro, déplacez-le ailleurs.
- Le script écrit `deployments/testnet.json`, qui ne contient que des adresses publiques : jeton, Governor, délégués, topics et noms ENS. Le vérificateur et le web le lisent.
- `ens.mjs` réécrit, sur le resolver de `mandate-delegates.eth` :
  - pour chaque délégué : son adresse Hedera (coinType `0x80000128`), son `agent-context` et son `hedera-mandate-topic` ;
  - sur le nom parent : `hedera-governor` et `hedera-report-topic`.

  Il relit ensuite le tout par le Universal Resolver.
