# Plan et statut

ETHGlobal Agentic Markets, track Hedera Smartest DeFi Agent. Deadline 10 déc. 2026 (heure à vérifier).

## Avant de coder (team-rules §0)
- [x] Idée choisie : délégués de vote à mandat (3 déc.)
- [ ] Pitch en une phrase + parcours de démo validés par toute l'équipe (`demo-flow.md`)
- [x] Spikes : Governor OpenZeppelin sur Hedera testnet, écriture HCS + délai mirror node, `castVoteWithReason` lu par le mirror node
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
- Governor : vérifié sur Hedera testnet le 3 décembre. Déploiement des deux contrats, délégation, proposition et castVoteWithReason. Le VoteCast relu au mirror correspond aux cinq champs attendus. Gas utilisé : 3,14 M pour DemoToken, 4,75 M pour DemoGovernor, 80 000 à 97 000 pour chacune des trois autres transactions. Coût total : 13,6 HBAR de test. Hedera réserve gas limit × 1 750 gwei au precheck : prévoir environ 16 HBAR libres par lancement complet. Liens dans `docs/PROOF.md`.
- Lancement : suivre `spikes/a-governor/README.md`, puis `forge test --root . -vv` depuis ce dossier.
- HCS : vérifié sur testnet le 3 décembre (`spikes/a-hcs/`). Topic 0.0.11717338. Message relu au mirror 1,65 s après le reçu de consensus. Création du topic : 0,39 HBAR, envoi : 0,003 HBAR. Liens dans `docs/PROOF.md`.
### Dev B
### Dev C
