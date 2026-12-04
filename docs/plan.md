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

## Tâches du build (4 déc., gel dim. 6 déc. 10:00 Paris)
Ordre = priorité. Une PR par tâche. Cocher ici en mergeant. Contrats entre les tâches : `docs/interfaces.md`, « Déploiement ».

**Dev A (Noé)**
- [ ] A1. Vérificateur dans le navigateur : `apps/verifier/src/browser.ts` (`loadDirectory`, `loadVerdicts`, `loadMandates`), sans `Buffer` ni `node:crypto`. **Débloque B3.**
- [x] A2. Back Railway `apps/backend` : `POST /api/ballots` (limité), `POST /api/delegation`, `GET /api/status`, démarrage des agents via `startDelegates` (B2). (#25)
- [ ] A3. Preuves de la démo sur testnet : exemple divergent étiqueté (`smoke-vote.mjs --diverge`), puis redélégation et second scrutin (poids 100). Tout dans `docs/PROOF.md`.
- [x] A4. Déploiement Railway (variables d’environnement, CORS vers Vercel), et partie « architecture et preuves » du README (#28).

**Dev B (Théo)**
- [x] B1. Adaptateurs réels de `apps/agent` (#23) :
  - `Chain` : ethers sur Hashio, Governor de `deployments/testnet.json` ;
  - `Journal` : HCS, enveloppe de #13, sur le topic du délégué ;
  - `Model` : Agent Kit / LangChain (en attendant le fournisseur : `RuleModel`, sans LLM) ;
  - lecture du rapport sur `reportTopic`, avec `asOf` = seconde du consensus.

  Modèle de référence pour les formats : `scripts/smoke-vote.mjs`.
- [x] B2. `apps/agent/src/main.ts` : `startDelegates(config)` (contrat dans `interfaces.md`), relançable sans double vote (`hasVoted`). **Débloque A2.** (#24)
- [ ] B3. Web sur Vercel. Les écrans de `demo-flow.md` lisent `loadVerdicts` et `loadMandates` (A1). Boutons « ouvrir un scrutin » et « changer de délégué » vers le back. L'écran distingue rejeu, transaction en attente et vote confirmé.
- [ ] B4. Option, coupée en premier : achat du rapport en x402.

**Jalons**
- Ven. 4 déc. soir : A1, B1, et une URL de prévisualisation Vercel.
- Sam. 5 déc. midi : A2 et B2 déployés sur Railway. Un scrutin ouvert depuis le site est voté par les deux agents.
- Sam. 5 déc. soir : parcours complet de la démo sur les URL publiques, et A3 fait.
- Dim. 6 déc. 10:00 : gel. Ensuite README, vidéo de 4 min, `AI_USAGE.md`, formulaire.

**Ordre de coupe**, premier coupé en premier : x402 (B4), le bouton « ouvrir un scrutin » (on garde des scrutins ouverts par script), le back Railway (agents lancés en local pendant la vidéo). **Jamais coupés** : le site public avec verdicts lus dans le navigateur, les votes testnet, HCS et ENS.

## Équipe
| Qui | Focus |
|---|---|
| Dev A (Noé) | chaîne et vérification : Governor, HCS, vérificateur (navigateur), back Railway, PROOF, ENS |
| Dev B (Théo) | agents et interface : délégués IA, x402, web (Vercel) |
| Dev C (recherché) | web ou ENS selon profil |

## Fiches de passage de relais
### Dev A
- Vérifié en EVM locale : deux événements VoteCast sur un même scrutin, poids figés après redélégation, nouveau poids au scrutin suivant.
- Governor : vérifié sur Hedera testnet le 3 décembre. Déploiement des deux contrats, délégation, proposition et castVoteWithReason. Le VoteCast relu au mirror correspond aux cinq champs attendus. Gas utilisé : 3,14 M pour DemoToken, 4,75 M pour DemoGovernor, 80 000 à 97 000 pour chacune des trois autres transactions. Coût total : 13,6 HBAR de test. Hedera réserve gas limit × 1 750 gwei au precheck : prévoir environ 16 HBAR libres par lancement complet. Liens dans `docs/PROOF.md`.
- Lancement : suivre `spikes/a-governor/README.md`, puis `forge test --root . -vv` depuis ce dossier.
- HCS : vérifié sur testnet le 3 décembre (`spikes/a-hcs/`). Topic 0.0.11717338. Message relu au mirror 1,65 s après le reçu de consensus. Création du topic : 0,39 HBAR, envoi : 0,003 HBAR. Liens dans `docs/PROOF.md`.
- ENS : vérifié sur Sepolia (ENSv2) le 3 décembre (`spikes/a-ens/`). Nom parent `mandate-delegates.eth`. Sous-noms `reserve.` et `growth.` portés par notre Permissioned Resolver (ENSIP-10). Chacun résout vers une adresse Hedera testnet (coinType ENSIP-11 0x80000128), un `agent-context` (ENSIP-26) et le topic HCS des mandats. Le RPC public peut renvoyer null juste après l'écriture : relire avec quelques secondes de délai. Liens dans `docs/PROOF.md`.
### Dev B
- 4 déc. — B1 (#23) et B2 (#24) fusionnés. Pour A2 : `npm ci --prefix apps/agent`, puis `startDelegates({ governor, reportTopic, delegates: [{ name, accountId, privateKey, topic }] })`, et `await agents.stop()` à l'arrêt. Passage toutes les 10 s ; reprise des scrutins ouverts au démarrage, sans double vote ni double justification. Testé sur testnet : les deux agents votent seuls 18 s après `propose.mjs --as holder2`, verdicts `faithful` (liens dans #24). Test de fumée d'un délégué : `cd apps/agent && node src/cli.ts <reserve|growth> <proposalId>`. Modèle : `RuleModel` (sans LLM) en attendant le choix du fournisseur.
- 4 déc. — Front en ligne sur Vercel : https://agentic-markets-ten.vercel.app (projet `agentic-markets`, compte de Théo, déployé par la CLI depuis la racine ; Root Directory `apps/web`, fichiers hors racine inclus pour `packages/types` et `apps/verifier`). `.vercelignore` exclut `state/`, `.env*` et les dossiers inutiles. Redéployer : `npx vercel deploy` (prévisualisation) ou `npx vercel deploy --prod`.
- 3 déc. — Marche : `packages/mandate` alignée sur les contrats v1 (`packages/types`) : pour/contre au seuil, 5 abstentions motivées (action inconnue, rapport absent, autre actif, rapport > 30 j au snapshot, dépenses invalides), garde-fou avant signature, `toSupport`. 13 tests, dont un recoupement avec les verdicts de `fixtures/local.json`, branchés sur `npm test`. Web : `apps/web` Next 16 + Tailwind v4 + AlignUI sur `fixtures/local.json` (PR séparée).
- Reste : B3 (web branché sur `loadVerdicts` et `loadMandates`, boutons vers le back Railway, dont l'URL est attendue) ; adaptateur LLM une fois le fournisseur choisi (`decisions.md` #6) ; x402 (option).
- Lancer : `npm test` (racine) ; `cd apps/web && npm i && npm run dev`.
### Dev C
- 4 déc. (Dev A) — A2 (#25) et A4 en ligne : **back Railway `https://backend-production-242101ba.up.railway.app`**. Pour B3 : `NEXT_PUBLIC_BACKEND_URL` = cette URL, à poser dans Vercel. CORS ouvert à `https://agentic-markets-ten.vercel.app` et à `http://localhost:3000`. Donne-moi le motif d'URL de tes préversions si tu veux les tester contre le back. Routes conformes à `interfaces.md` ; `POST /api/delegation` renvoie aussi `to`, `GET /api/status` aussi `governor`. Le bouton « ouvrir un scrutin » doit afficher `retryAfterSeconds` sur un `429`. Les agents tournent sur Railway : ne lance plus `startDelegates` en local en même temps (risque de conflit de nonce). Pour tester un délégué seul, préviens-moi d'abord. Prouvé : un scrutin ouvert par l'API publique est voté par les deux agents hébergés, Réserve contre avec 60 voix et Croissance pour avec 40, verdicts fidèles (`docs/PROOF.md`). La détentrice délègue de nouveau à Réserve (état de départ de la démo). Railway déploie par la CLI, pas à chaque merge : demande-moi un redéploiement si `apps/agent` change.
- 4 déc. (Dev A) — **Décision n°6 : Claude Haiku 5.5** (`decisions.md`). Clé testée (un appel réel répond). Variables Railway déjà posées : `ANTHROPIC_API_KEY` et `AM_MODEL=claude-haiku-5-5`, pas encore redéployées. Pour Dev B : dans `apps/agent/src/adapters/model.ts`, un `ClaudeModel implements Model` (SDK `@anthropic-ai/sdk`, modèle lu dans `AM_MODEL`), qui renvoie `{ vote, explanation }`, avec une explication en anglais de 500 octets UTF-8 au plus. Exporter `modelFromEnv(): Model` : `ClaudeModel` si `ANTHROPIC_API_KEY` est présente, sinon `RuleModel`. En cas d'erreur API, de refus ou de vote invalide, repli sur `RuleModel` pour ce vote (le délégué vote toujours) ; l'explication dit alors « rule-only ». Garde-fou : si le vote du modèle diffère de `expectedVote`, on signe le vote de la règle et l'explication le mentionne. Pas de LLM dans `npm test` (adaptateur derrière le port `Model`). Dev A branche ensuite `model: modelFromEnv()` dans `apps/backend/src/server.ts` et redéploie.

