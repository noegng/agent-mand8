# Brief — ETHGlobal Agentic Markets

> Résumé pour l'équipe (recherche du 2 déc. 2026). Toute info non vérifiée est marquée « à vérifier ».

## Format
| | |
|---|---|
| Dates | 3 → 10 déc. 2026, en ligne, asynchrone |
| Équipe | 1 à 5 personnes ; jusqu'à 3 SDK de sponsors (à vérifier) |
| Track ETHGlobal | **Start from Scratch** (Continuity écarté : définitif, prix propres) |
| Livrables | Repo public, README, vidéo ≤ 5 min (Hedera) ; démo live si ENS |
| Grille globale, jurés | Non publiés |

## Prix visés
| Prix | Montant | Qualification | Points bonus |
|---|---|---|---|
| **Finaliste** (top 10) | 250 USDC/pers. à 1-2 ; **1 000 USDC/pers. à 3-5** | — | — |
| **Hedera — Smartest DeFi Agent** (principal) | 7 k$ (4/2/1) | Agent IA qui décide et exécute ≥ 1 action on-chain sur Hedera (testnet ok) ; README (setup, archi, **comment il décide**) ; vidéo ≤ 5 min | Données live ; garde-fous / approbation humaine ; **journal de décisions sur HCS** ; plusieurs agents ; données payées en x402 ; identité ERC-8004 / HCS-14 |
| ENS — AI Agents × ENSv2 (second, à décider) | 5 k$ | ENS utile pour l'identité / la découverte ; noms qui résolvent ; pas de valeurs en dur ; **démo live** | Mainnet |

« Judged on how smart and useful, not how much it makes. » Règle de nos leçons : un track principal + un au plus.

## Primitives Hedera utilisées
- **HCS** (Consensus Service) : messages ordonnés et horodatés ; mandats et justifications publiés avant le vote.
- **EVM Hedera** : ERC20Votes + Governor (OpenZeppelin), `castVoteWithReason`, événements `VoteCast`.
- **Mirror node** testnet public, sans clé ; liens HashScan pour les preuves.
- x402 via le facilitateur Blocky402 (annonce `hedera:testnet`), transactions planifiées (approbation humaine native).

## Faits prouvés (spikes, 2-3 déc.)
- Mirror node testnet lisible sans clé ; Hedera Agent Kit JS 3.8.2 (HCS, schedule, plugins).
- Blocky402 répond et annonce `hedera:testnet`.
- `spikes/mandate.mjs` : la règle du mandat donne les deux votes attendus et détecte un vote divergent.
- À vérifier : écriture HCS + délai mirror node ; Governor OpenZeppelin déployé sur Hedera testnet ; ENSv2 Sepolia.
