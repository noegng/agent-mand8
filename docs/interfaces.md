# Contrats partagés (v0, brouillon — à figer à l'étape 6)

**Source de vérité, une fois créée : `packages/types/src/index.ts`** (types commentés + fixtures JSON). Ce fichier en résume les règles.
Changer un contrat = commit dédié, annoncé dans la PR, fixtures et tests mis à jour dans le même commit.

## Conventions (proposition)
- Montants en plus petite unité du token, chaînes décimales (jamais de flottants) ; `bigint` en JS.
- Adresses EVM en minuscules avec `0x` ; identifiants Hedera au format `0.0.x` quand ils viennent du mirror node.
- Horodatages HCS : `consensus_timestamp` du mirror node, tel quel (chaîne).
- Hash des documents (mandat, rapport) : à décider (SHA-256 du JSON canonique ?).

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

`GET /api/governors/{governor}/proposals/{proposalId}/delegates/{delegate}/verdict` renvoie un objet `Verdict`. Les deux adresses sont au format EVM et le proposalId est un entier décimal sans signe. Le serveur fixe le réseau au démarrage (Hedera testnet pour la démo).

| Réponse | Comportement côté web |
|---|---|
| 200, faithful ou divergent | Afficher la clause, le poids et les références aux preuves. |
| 200, pending | Afficher les pièces manquantes. Cela inclut un vote absent ou pas encore indexé. |
| 400, paramètres invalides | Corriger les identifiants avant de relancer. |
| 404, Governor inconnu | Vérifier le déploiement configuré. |
| 503, source indisponible | Afficher l’indisponibilité et autoriser une nouvelle tentative. |

En mode local, le web peut retrouver le verdict correspondant dans `packages/types/fixtures/local.json` avec les mêmes identifiants. Le service HTTP relève du build après validation de la checklist.

## Brouillon utilisable en local (à relire ensemble)

`packages/types/src/index.ts` décrit les objets échangés. Pour le parcours principal, importer `packages/types/fixtures/local.json` comme LocalScenario. Toutes les adresses, références HCS et transactions de ce fichier sont fictives. Les deux délégués utilisent le même rapport, exprimé dans la même unité que l’allocation. L’exemple de reçu porte sur 60 et 40 voix. Le rapprochement se fait par Governor, identifiant de proposition et adresse du délégué.

Proposition pour le snapshot en secondes : prendre le dernier mandat du délégué publié strictement avant le début de la seconde du snapshot. Un mandat publié pendant cette seconde sera éligible au scrutin suivant. Restent à valider en équipe la durée de validité des rapports, leur authentification, la convention de snapshot et l’API du vérificateur.
