# Plan et statut

ETHGlobal Agentic Markets, track Hedera Smartest DeFi Agent. Soumission dim. 6 déc. 2026, 18:00 Paris (cérémonie d'ouverture, à confirmer sur le dashboard). Gel : dim. 6 déc., 10:00 Paris.

## Avant de coder (team-rules §0)
- [x] Idée choisie : délégués de vote à mandat (3 déc.)
- [x] Pitch en une phrase + parcours de démo validés (`demo-flow.md`, Noé, 3 déc. ; noms ENS ajoutés à la première scène)
- [x] Spikes : Governor OpenZeppelin sur Hedera testnet, écriture HCS + délai mirror node, `castVoteWithReason` lu par le mirror node
- [x] Stack choisie : Foundry + Hedera Agent Kit JS + Node/TypeScript (`decisions.md` #5-6)
- [x] Contrats v1 (`interfaces.md`, `packages/types`) + règle du mandat testée (`spikes/mandate.mjs`, à porter dans `packages/mandate` au build)
- [x] Mode local (`AM_MODE=local`) : fixtures `packages/types/fixtures/local.json` et Governor Forge local (`spikes/a-governor/`)
- [x] Découpage Dev A / Dev B (/ Dev C) + propriété des fichiers validés (`team-rules.md` §1-2 ; ENS à Dev A)
- [x] Heure de gel fixée : dim. 6 déc. 10:00 Paris (`team-rules.md` §7, corrigée le 3 déc. au soir)
- [x] Chacun dessine le parcours de démo sans écran (validé par Noé le 3 déc.)

## Équipe
| Qui | Focus |
|---|---|
| Dev A (Noé) | chaîne et vérification : Governor, HCS, vérificateur, PROOF, ENS |
| Dev B (à attribuer) | agents et interface : délégués IA, x402, web |
| Dev C (recherché) | web ou ENS selon profil |

## Fiches de passage de relais
### Dev A
- Vérifié en EVM locale : deux événements VoteCast sur un même scrutin, poids figés après redélégation, nouveau poids au scrutin suivant.
- Governor : vérifié sur Hedera testnet le 3 décembre. Déploiement des deux contrats, délégation, proposition et castVoteWithReason. Le VoteCast relu au mirror correspond aux cinq champs attendus. Gas utilisé : 3,14 M pour DemoToken, 4,75 M pour DemoGovernor, 80 000 à 97 000 pour chacune des trois autres transactions. Coût total : 13,6 HBAR de test. Hedera réserve gas limit × 1 750 gwei au precheck : prévoir environ 16 HBAR libres par lancement complet. Liens dans `docs/PROOF.md`.
- Lancement : suivre `spikes/a-governor/README.md`, puis `forge test --root . -vv` depuis ce dossier.
- HCS : vérifié sur testnet le 3 décembre (`spikes/a-hcs/`). Topic 0.0.11717338. Message relu au mirror 1,65 s après le reçu de consensus. Création du topic : 0,39 HBAR, envoi : 0,003 HBAR. Liens dans `docs/PROOF.md`.
- ENS : vérifié sur Sepolia (ENSv2) le 3 décembre (`spikes/a-ens/`). Nom parent `mandate-delegates.eth`. Sous-noms `reserve.` et `growth.` portés par notre Permissioned Resolver (ENSIP-10). Chacun résout vers une adresse Hedera testnet (coinType ENSIP-11 0x80000128), un `agent-context` (ENSIP-26) et le topic HCS des mandats. Le RPC public peut renvoyer null juste après l'écriture : relire avec quelques secondes de délai. Liens dans `docs/PROOF.md`.
### Dev B
- 3 déc. — Marche : `packages/mandate` alignée sur les contrats v1 (`packages/types`) : pour/contre au seuil, 5 abstentions motivées (action inconnue, rapport absent, autre actif, rapport > 30 j au snapshot, dépenses invalides), garde-fou avant signature, `toSupport`. 13 tests, dont un recoupement avec les verdicts de `fixtures/local.json`, branchés sur `npm test`. Web : `apps/web` Next 16 + Tailwind v4 + AlignUI sur `fixtures/local.json` (PR séparée).
- Reste : délégué IA (`apps/agent`, Agent Kit JS) avec reprise `hasVoted` ; fournisseur du modèle (`decisions.md` #6) ; brancher le web sur l'API du vérificateur ; `delegate()` ; x402 (option).
- Lancer : `npm test` (racine) ; `cd apps/web && npm i && npm run dev`.
### Dev C
