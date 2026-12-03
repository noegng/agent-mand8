# Contrats (Dev A)

`src/Mandates.sol` contient deux contrats :
- `MandateToken` : ERC20Votes sans décimales, avec une horloge en secondes ;
- `MandateGovernor` : OpenZeppelin 5.0.2, délai et durée de vote fixés au déploiement, quorum symbolique.

Le même jeton porte les voix des détenteurs (60 et 40) et la trésorerie gardée par le Governor (100 000). Seul le vote compte pour la démo, l'exécution de l'allocation est hors périmètre.

```sh
git clone --depth 1 --branch v5.0.2 https://github.com/OpenZeppelin/openzeppelin-contracts lib/openzeppelin-contracts
forge test -vv
```

Le test reprend le spike `spikes/a-governor` :
- deux délégués votent en sens opposé avec 60 et 40 voix ;
- une redélégation après le snapshot ne change pas le premier scrutin ;
- le second scrutin donne 100 voix au nouveau délégué.

Le déploiement et l'amorçage sur Hedera testnet passent par `scripts/`.
