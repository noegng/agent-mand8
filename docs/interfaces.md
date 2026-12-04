# Contrats partagés (v1, conventions figées le 3 déc.)

**Source de vérité, une fois créée : `packages/types/src/index.ts`** (types commentés + fixtures JSON). Ce fichier en résume les règles.
Changer un contrat = commit dédié, annoncé dans la PR, fixtures et tests mis à jour dans le même commit.

## Conventions (proposition)
- Montants en plus petite unité du token, chaînes décimales (jamais de flottants) ; `bigint` en JS.
- Adresses EVM en minuscules avec `0x` ; identifiants Hedera au format `0.0.x` quand ils viennent du mirror node.
- Horodatages HCS : `consensus_timestamp` du mirror node, tel quel (chaîne).
- Hash des documents (mandat, rapport) : SHA-256 du JSON canonique (RFC 8785, JCS), en hexadécimal minuscule avec `0x`. Décidé le 3 déc.
- Mandat en vigueur : le dernier mandat du délégué publié strictement avant le début de la seconde du snapshot. Un mandat publié pendant cette seconde compte pour le scrutin suivant. Décidé le 3 déc.
- Rapport de trésorerie : valide 30 jours avant le snapshot. Il est authentifié par sa publication sur un topic HCS dont seule la source détient la submit key. Le délégué le référence par topic, numéro de séquence et hash. Un rapport plus ancien entraîne une abstention motivée. Un rapport publié à la seconde du snapshot ou après est exclu, selon la même règle que le mandat, et entraîne aussi une abstention motivée. Décidé le 3 déc.
- Identité des délégués : nom ENS qui résout vers l'adresse EVM du délégué et pointe vers le topic HCS de ses mandats. Format exact (ENSIP-26, Sepolia) à vérifier au spike ENS.

- Raison on-chain de `castVoteWithReason` : `hcs:<topicId>/<sequence> <vote> (<clause>)`. Le vérificateur retrouve la justification par ce préfixe et vérifie que le topic est celui du délégué. Décidé le 3 déc. (#6).
- `Verdict.clause` : identifiant stable (`minimum-reserve`, `stale-report`, `report-after-snapshot`…, cf. `packages/mandate`). L'interface fait le libellé.
- `Verdict.missing` : liste parmi `vote`, `mandate`, `report`, `rationale`.

## Messages HCS (décidé par Noé le 3 déc.)
- **Un topic par délégué**, dont la submit key est la clé du délégué. Il y publie ses mandats et ses justifications. C'est ce topic que pointe son nom ENS (`hedera-mandate-topic`). Une justification publiée ailleurs n'est pas reconnue par le vérificateur.
- **Un topic pour la source du rapport**, dont la submit key appartient à la source. Il porte les rapports de trésorerie.
- Chaque message est un JSON UTF-8 : `{"type": "mandate" | "rationale" | "report", "v": 1, ...}`. Le reste du message est l'objet de `packages/types` **sans** `published` (`Mandate`, `VoteRationale`, `TreasuryReport`). `published` est reconstruit par le lecteur à partir du mirror node (`topic_id`, `sequence_number`, `consensus_timestamp`).
- Le lecteur ignore un message illisible, de `type` inconnu ou de `v` différent de 1. Il ne le traite pas comme une erreur.
- Rapport : `asOf` vaut la seconde entière du `consensus_timestamp` de sa publication, et non une date déclarée par la source (décision n°7).
- Hash d'un document (mandat, rapport) : SHA-256 du JSON canonique du message tel que publié (RFC 8785).

## Objets à définir
| Objet | Produit par | Lu par | Contenu clé (à préciser) |
|---|---|---|---|
| `Mandate` (HCS) | délégué | vérificateur, web | délégué, version, règle chiffrée (ex. réserve minimale en mois), règle d'abstention, date d'effet |
| `TreasuryReport` | source (x402 en option) | délégué, vérificateur | trésorerie, dépenses mensuelles, date, source |
| `Proposal` | Governor (`ProposalCreated`) | délégué | id, cible, montant décodé des calldata, snapshot |
| `VoteRationale` (HCS) | délégué | vérificateur, web | proposalId, vote, réf. du mandat, réf. du rapport, explication du modèle |
| `Verdict` | vérificateur | web | vote enregistré, poids, vote attendu, clause, `fidèle` / `divergent` / `en attente` |

## API vérificateur → web
Proposition à relire avec Dev B. Le web connaît le Governor, le proposalId et le délégué affiché.

`GET /api/governors/{governor}/proposals/{proposalId}/delegates/{delegate}/verdict` renvoie un objet `Verdict`.

`GET /api/governors/{governor}/proposals/{proposalId}/verdicts` renvoie `Verdict[]`, un par délégué ayant des voix au snapshot. C'est l'écran « Votes et vérification » (#5).

`GET /api/governors/{governor}/proposals/{proposalId}/mandates` renvoie, pour chaque délégué, le mandat en vigueur au snapshot : adresse, nom ENS (null tant qu'ENS n'est pas branché), version, seuil, `HcsRef` et hash. C'est l'écran « Mandats ». Le web ne lit jamais le mirror node directement (#5). Les deux adresses sont au format EVM et le proposalId est un entier décimal sans signe. Le serveur fixe le réseau au démarrage (Hedera testnet pour la démo).

| Réponse | Comportement côté web |
|---|---|
| 200, faithful ou divergent | Afficher la clause, le poids et les références aux preuves. |
| 200, pending | Afficher les pièces manquantes. Cela inclut un vote absent ou pas encore indexé. |
| 400, paramètres invalides | Corriger les identifiants avant de relancer. |
| 404, Governor inconnu | Vérifier le déploiement configuré. |
| 503, source indisponible | Afficher l’indisponibilité et autoriser une nouvelle tentative. |

En mode local, le web peut retrouver le verdict correspondant dans `packages/types/fixtures/local.json` avec les mêmes identifiants. Le service HTTP relève du build après validation de la checklist.

## Déploiement : front Vercel, back Railway (décision n°12)

**Vérificateur dans le navigateur (Dev A → web).** `apps/verifier/src/browser.ts` ne dépend ni de Node ni d'un serveur. Il expose les mêmes formes que l'API HTTP :
- `loadDirectory()` → `{ parent, governor, reportTopic, delegates: { ens, address, topic }[] }`, lu sur ENS (Sepolia) ;
- `loadVerdicts(governor, proposalId)` → `(Verdict & { delegate, ens })[]` ;
- `loadMandates(governor, proposalId)` → mandat en vigueur au snapshot par délégué (nom ENS, topic, hash).

Le web l'importe directement : il n'y a pas d'URL de vérificateur à configurer. L'API `apps/verifier/src/server.ts` reste disponible pour les tests.

**Agents (Dev B → back).** `apps/agent/src/main.ts` exporte `startDelegates(config): { stop(): Promise<void> }`. La fonction surveille le Governor (polling du mirror, environ 10 s) et lance `runDelegate` pour chaque délégué à chaque `ProposalCreated`. `config` contient : `governor`, `reportTopic`, et `delegates: { name, accountId, privateKey, topic }[]`. Le back lit ces valeurs dans `deployments/testnet.json` et dans ses variables d'environnement. Le fournisseur du modèle est choisi par Dev B (décision n°6), avec sa clé en variable d'environnement Railway.

**Back Railway (Dev A → web).** URL fournie au web par `NEXT_PUBLIC_BACKEND_URL`. CORS limité au domaine Vercel et aux URL de prévisualisation.

| Route | Effet | Réponse |
|---|---|---|
| `POST /api/ballots` | Ouvre un scrutin « engager 30 000 sur 100 000 ». **1 scrutin max toutes les 10 min.** | `201 { proposalId, snapshotSeconds, voteEnd, tx }`, ou `429 { retryAfterSeconds }` |
| `POST /api/delegation` body `{ "to": "reserve" \| "growth" }` | La détentrice déplace ses 60 voix (scène 5 de la démo) | `200 { tx, effectiveFrom: "next-snapshot" }` |
| `GET /api/status` | Agents en marche, dernier scrutin, solde HBAR du compte de démo | `200 { agents: "running" \| "stopped", lastBallot, hbar }` |

Toutes les clés restent sur Railway. Le navigateur n'en voit aucune.

## Brouillon utilisable en local (à relire ensemble)

`packages/types/src/index.ts` décrit les objets échangés. Pour le parcours principal, importer `packages/types/fixtures/local.json` comme LocalScenario. Toutes les adresses, références HCS et transactions de ce fichier sont fictives. Les deux délégués utilisent le même rapport, exprimé dans la même unité que l’allocation. L’exemple de reçu porte sur 60 et 40 voix. Le rapprochement se fait par Governor, identifiant de proposition et adresse du délégué.

Proposition pour le snapshot en secondes : prendre le dernier mandat du délégué publié strictement avant le début de la seconde du snapshot. Un mandat publié pendant cette seconde sera éligible au scrutin suivant. Convention de snapshot, validité et authentification des rapports : figées ci-dessus (3 déc.). L’API du vérificateur reste à relire avec Dev B en début de build.

## Destinataires autorisés (4 déc., revue de sécurité)
Le nom parent ENS publie `hedera-beneficiaries` : les adresses EVM autorisées à recevoir un transfert de trésorerie, séparées par des virgules (démo : `secondHolder`). Un `transfer` vers une autre adresse est décodé `asset: "unknown"`, et la règle attend alors l'abstention `unknown-action`, quel que soit le montant.
- Agents : `AgentsConfig.beneficiaries`, passé par le back depuis `deployments/testnet.json`.
- Vérificateur : liste lue sur ENS. Si l'enregistrement est absent, aucun contrôle.
Sans ce contrôle, n'importe qui pouvait proposer un transfert vers lui-même, et Croissance votait pour si le montant respectait son seuil.

