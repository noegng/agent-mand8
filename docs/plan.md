# Plan et statut

ETHGlobal Agentic Markets, track Hedera Smartest DeFi Agent. Deadline 10 déc. 2026 (heure à vérifier).

## Avant de coder (team-rules §0)
- [x] Idée choisie : délégués de vote à mandat (3 déc.)
- [ ] Pitch en une phrase + parcours de démo validés par toute l'équipe (`demo-flow.md`)
- [ ] Spikes : Governor OpenZeppelin sur Hedera testnet, écriture HCS + délai mirror node, `castVoteWithReason` lu par le mirror node
- [ ] Stack choisie (`decisions.md` #5)
- [ ] Contrats v1 (`interfaces.md`, `packages/types`) + règle du mandat testée (`packages/mandate`)
- [ ] Mode local (`AM_MODE=local`) : Governor local ou faux client
- [ ] Découpage Dev A / Dev B (/ Dev C) + propriété des fichiers validés (`team-rules.md` §1-2)
- [ ] Heure de gel fixée (`team-rules.md` §7)
- [ ] Chacun dessine le parcours de démo sans écran

## Équipe
| Qui | Focus |
|---|---|
| Dev A (Noé) | chaîne et vérification : Governor, HCS, vérificateur, PROOF |
| Dev B (à attribuer) | agents et interface : délégués IA, x402, web |
| Dev C (recherché) | web ou ENS selon profil |

## Fiches de passage de relais
### Dev A
- Vérifié en EVM locale : deux événements VoteCast sur un même scrutin, poids figés après redélégation, nouveau poids au scrutin suivant.
- Reste à vérifier sur Hedera testnet : déploiement, lecture de VoteCast au mirror node et délai de publication HCS. La résolution DNS du mirror a échoué le 3 décembre depuis la session de développement.
- Lancement : suivre `spikes/a-governor/README.md`, puis `forge test --root . -vv` depuis ce dossier.
- HCS : sonde disponible dans `spikes/a-hcs/` (commandes dans son README). Exécution tentée, ENOTFOUND à la lecture du compte avant toute création de topic. Mesure et reçus testnet encore attendus.
### Dev B
### Dev C
