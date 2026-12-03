# Spike Dev A — poids au snapshot et reçu de vote

Avec Foundry, Solidity 0.8.24 et OpenZeppelin Contracts 5.0.2, depuis ce dossier :

```sh
git clone --depth 1 --branch v5.0.2 https://github.com/OpenZeppelin/openzeppelin-contracts lib/openzeppelin-contracts
forge test --root . -vv
```

Le test déploie le token et le Governor localement. Les deux délégués conservent 60 et 40 voix sur le premier scrutin, même si le détenteur des 60 voix change de délégué après le snapshot et avant les votes. Le second scrutin attribue 100 voix au nouveau délégué. Les assertions portent sur l’émetteur du log VoteCast, le votant, l’identifiant de proposition, le sens, le poids, la justification et hasVoted.

Ce prototype utilise une horloge en secondes pour faciliter le rapprochement avec HCS. HCS distingue les nanosecondes. La convention pour un mandat publié pendant la seconde du snapshot reste à définir avec Dev B. La proposition sert uniquement à tester le vote, son exécution et le financement de la trésorerie sont hors du scénario.

## Essai réseau (Hedera testnet)

Depuis ce dossier, compiler avec la commande Forge ci-dessus, puis lancer `npm ci`. Avec un compte **de test** alimenté et son fichier local HEDERA_PRIVATE_KEY / HEDERA_EVM_ADDRESS, exécuter `node --env-file=/chemin/vers/.env testnet.mjs`. Un lancement déploie deux contrats neufs et envoie trois transactions (délégation, proposition et vote). Il affiche les liens avant d’attendre les reçus. La vérification finale compare le VoteCast relu sur le mirror aux cinq champs attendus.

Si seule la relecture a échoué, relancer `node mirror-vote.mjs ADRESSE_GOVERNOR HASH_TX_VOTE` pour retrouver le vote déjà envoyé. Le runner complet crée une nouvelle expérience à chaque invocation.
