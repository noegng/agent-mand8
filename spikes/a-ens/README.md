# Spike Dev A : noms ENS des délégués (ENSv2, Sepolia)

Le script enregistre un nom parent `<label>.eth` sur ENSv2 Sepolia. Les frais (8 MockUSDC par an) sont payés en MockUSDC, dont le mint est libre. Le resolver du nom est un Permissioned Resolver déployé par la VerifiableFactory.

Deux délégués sont publiés en sous-noms : `reserve.<label>.eth` et `growth.<label>.eth`. Le resolver du parent porte leurs enregistrements, résolus par ENSIP-10 :
- l'adresse EVM pour Hedera testnet (coinType ENSIP-11 `0x80000128`, chaîne 296) ;
- l'adresse Ethereum (coinType 60) ;
- `agent-context` (ENSIP-26, en draft) ;
- `hedera-mandate-topic`, le topic HCS des mandats.

La relecture passe par le Universal Resolver de viem, sans adresse en dur côté lecture.

```sh
npm ci
DRY=1 node --env-file=/chemin/vers/.env register.mjs mandate-delegates   # simulation, sans ETH
node --env-file=/chemin/vers/.env register.mjs mandate-delegates         # écrit sur Sepolia
```

Le compte a besoin d'un peu d'ETH Sepolia pour le gas. Il fait 7 transactions : resolver, mint, approve, commit, register (60 s après le commit), puis un multicall de 8 enregistrements. `read.mjs <label>` vérifie en lecture seule la disponibilité, le prix et la résolution d'un nom de test.

Sources : docs.ens.domains/ensv2 (tutorial-app-developers, subnames, eth-registrar, permissioned-resolver, verifiable-factory), /learn/deployments (adresses Sepolia), /ensip/11, /ensip/26.
