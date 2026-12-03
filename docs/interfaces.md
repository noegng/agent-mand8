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
À définir (Dev A ↔ Dev B). En `AM_MODE=local`, le web lit les fixtures de `packages/types/fixtures/*.json` (mêmes formes).
