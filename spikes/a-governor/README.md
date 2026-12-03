# Spike Dev A — poids au snapshot et reçu de vote

Avec Foundry, Solidity 0.8.24 et OpenZeppelin Contracts 5.0.2, depuis ce dossier :

```sh
git clone --depth 1 --branch v5.0.2 https://github.com/OpenZeppelin/openzeppelin-contracts lib/openzeppelin-contracts
forge test --root . -vv
```

Le test déploie le token et le Governor localement. Les deux délégués conservent 60 et 40 voix sur le premier scrutin, même si le détenteur des 60 voix change de délégué après le snapshot et avant les votes. Le second scrutin attribue 100 voix au nouveau délégué. Les assertions portent sur l’émetteur du log VoteCast, le votant, l’identifiant de proposition, le sens, le poids, la justification et hasVoted.

Ce prototype utilise une horloge en secondes pour faciliter le rapprochement avec HCS. HCS distingue les nanosecondes. La convention pour un mandat publié pendant la seconde du snapshot reste à définir avec Dev B. La proposition sert uniquement à tester le vote, son exécution et le financement de la trésorerie sont hors du scénario.
