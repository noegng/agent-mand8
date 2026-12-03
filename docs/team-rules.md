# Règles d'équipe — à lire par chaque agent avant de coder

ETHGlobal Agentic Markets (en ligne, 3 → 6 déc. 2026 ; appel finaliste le 7). Track visé : **Hedera — Smartest DeFi Agent** (+ ENS en second, engagé le 3 déc.).
Réseau : Hedera testnet uniquement. **Gel des fonctionnalités : dim. 6 déc. 10:00 Paris. Soumission : dim. 6 déc. 18:00 Paris (12:00 ET). Appel finaliste : lun. 7 déc. 18:00 Paris.**
Deux devs aujourd'hui (un 3e recherché : à 3, le prix finaliste passe de 250 à 1 000 USDC par personne), un agent Claude par dev,
en parallèle. Le but de ces règles : ne jamais se marcher dessus.

## 0. Avant de coder (méthode, non négociable)
Pas de code produit tant que ces points ne sont pas cochés dans `docs/plan.md` : idée choisie, pitch en une phrase,
parcours de démo avec le moment « wow », contrats (`docs/interfaces.md`) écrits, découpage validé, chaque dev sait
dessiner le parcours de démo sans écran. **Les spikes (dossier `spikes/`) sont autorisés avant** : ils servent à dérisquer, pas à construire.

## 1. Qui fait quoi (validé par Noé le 3 déc.)
Idée : **délégués de vote à mandat** (`docs/spec.md`, `docs/demo-flow.md`).
- **Dev A, « chaîne et vérification »** : token ERC20Votes + Governor sur Hedera EVM (testnet), scripts de déploiement et d'amorçage
  (comptes, délégations, propositions), lecture des événements (mirror node), topics HCS (mandats, justifications), vérificateur
  (rejoue VoteCast + mandat au snapshot + rapport → verdict), `docs/PROOF.md` (chaque transaction testnet), ENS (noms des délégués qui résolvent vers leur adresse et leur topic de mandats ; bascule vers Dev C s'il arrive).
- **Dev B, « agents et interface »** : délégués IA (lecture de la proposition, rapprochement avec le mandat, justification du modèle,
  règle chiffrée avant signature, abstention motivée), achat du rapport en x402 (option), interface web (mandats, proposition, votes,
  vérification, changement de délégation).
- **Dev C (si recrue)** : reprend l'interface web de Dev B, ou ENS (identité des délégués, ENSIP-26) à la place de Dev A, selon son profil.
- **Hébergement (décision n°12)** : front sur Vercel (Dev B), back sur Railway (Dev A, `apps/backend`). Le back fait tourner les agents de Dev B (`startDelegates` de `apps/agent`) et ouvre les scrutins. Le vérificateur tourne dans le navigateur.
- Tâches du build, dans l'ordre : `docs/plan.md`, « Tâches du build ».
- Pitch, vidéo, README : tous, à partir du gel.

## 2. Propriété des fichiers
Un agent **ne modifie que les fichiers de son dev**. S'il a besoin d'un changement chez l'autre, il le signale à son humain au lieu de le faire.
(Arborescence proposée, créée au début du build.)

| Dev A | Dev B | Dev C (si recrue) | Partagés (commit dédié, annoncé dans la PR) |
|---|---|---|---|
| `contracts/**` | `apps/agent/**` | `apps/web/**` (sinon Dev B) | `docs/interfaces.md`, `packages/types/**` (types + fixtures JSON) |
| `apps/verifier/**`, `apps/backend/**`, `apps/ens/**` | `packages/mandate/**` (règle pure) | `apps/ens/**` (s'il reprend ENS) | `docs/spec.md`, `docs/demo-flow.md` |
| `scripts/**`, `docs/PROOF.md` | | | |
| `spikes/a-*` | `spikes/b-*` | `spikes/c-*` | |

## 3. Git
- Branches courtes : `dev-a/<sujet>`, `dev-b/<sujet>`, `dev-c/<sujet>`. Jamais de `push --force` sur `main`.
- **Fusion dans `main` par PR GitHub**, y compris les changements de contrat partagé : un commit dédié dans la PR, annoncé dans sa description.
- **Dépendances** dans un commit à part (sur `main` ou leur propre PR), pour éviter les conflits de lockfile.
- **Points de synchro** (fusion dans `main`, chacun fait un rebase sur `main` avant) : chaque jour à **13:00 et 21:00 Paris** (proposition),
  plus le gel. Entre deux synchros, on fusionne plus souvent si c'est vert.
- Avant de fusionner : `npm test` doit passer (la CI le refait).
- **Jamais de commit** de clés privées, mnémoniques, `.env`, fichiers de comptes (`*.key`, `accounts/`, `state/`). Seul `.env.example`
  est versionné. Le repo devient public à la soumission : l'historique doit être propre.
- Pas de ligne d'attribution IA dans les messages de commit (l'usage de l'IA est documenté dans `AI_USAGE.md`).

## 4. Travailler sans attendre l'autre
- Les contrats (`docs/interfaces.md`, `packages/types`) et un **mode local** (Governor sur une chaîne locale ou faux client)
  sont écrits **avant** de se séparer.
- Variable `AM_MODE=local|testnet` : chacun développe contre le local, on passe sur `testnet` quand la brique réelle est prête.
- L'interface se construit contre les fixtures JSON de `packages/types` tant que le vérificateur n'expose pas son API.
- Toute transaction testnet réelle (vote, délégation, message HCS) : son lien HashScan va dans `docs/PROOF.md`.

## 5. Méthode (plugin mattpocock-skills, mode hackathon)
- Question de conception ou d'interface → skill `prototype` (jetable, plusieurs variantes).
- Bloqué plus de 20 min sur un bug → skill `diagnosing-bugs`.
- **TDD (skill `tdd`) uniquement** sur : la règle du mandat (vote attendu, abstention), le vérificateur (mandat au snapshot,
  verdict), la reprise après crash du délégué (`hasVoted` avant toute nouvelle tentative). Le reste : à la main ou test de fumée.
- À ne pas utiliser : `/implement` en TDD partout, `/to-spec`, `/to-tickets`, `/triage`, `/wayfinder`, `/improve-codebase-architecture`.
- Avant le gel : `/security-review` sur les clés, la signature et les transactions.
- Chaque friction avec les outils Hedera / ENS → une ligne dans `docs/dx-notes.md`.
- Fin de session ou passage de relais : 3 lignes en bas de sa fiche dans `docs/plan.md` (ce qui marche, ce qui reste, comment lancer).

## 6. Périmètre de la démo
Exigences du track Hedera : un agent IA qui décide et exécute au moins une action on-chain sur Hedera ; README (setup, archi,
**comment il décide**) ; vidéo ≤ 4 min (règle ETHGlobal). Points bonus visés : journal de décisions sur HCS, garde-fous / approbation humaine,
plusieurs agents, données payées en x402.
Doit marcher (`docs/demo-flow.md`) : deux délégués votent en sens opposé sur la même proposition, chacun avec son reçu testnet ;
le vérificateur relie chaque vote au mandat et au rapport ; un vote divergent est détecté ; un second scrutin montre l'effet du
changement de délégation.

## 7. Ordre de coupe et gel
- Gel : dim. 6 déc. 10:00 Paris (corrigé le 3 déc.). Après le gel : correctifs, README, vidéo (4 min max), `AI_USAGE.md`, formulaire. Le site public est déployé avant le gel.
- ENS : spike Sepolia le ven. 4 déc. au matin ; s'il échoue avant midi, ENS est coupé.
- Ordre de coupe (premier coupé en premier) : débat public entre délégués → exécution de l'allocation → identité ERC-8004
  → achat du rapport en x402 → ENS (engagé, coupé en dernier). **Jamais coupés :** les deux votes testnet avec reçus, le journal HCS, le vérificateur, le vote divergent détecté.
- Vidéo tournée scène par scène dès que le parcours marche, pas la nuit de la clôture.
