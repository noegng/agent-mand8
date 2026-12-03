# Délégués de vote à mandat

Proposition de périmètre pour le hackathon. Cible principale Hedera Smartest DeFi Agent.

## Parcours et responsabilités

1. Chaque délégué publie son adresse, son mandat versionné et une règle d’abstention sur HCS. Son nom ENS résout vers cette adresse et pointe vers le topic de ses mandats. Le détenteur appelle delegate sur le token ERC20Votes avant le snapshot du Governor.
2. Le service détecte ProposalCreated sur le Governor configuré. Le MVP reconnaît une seule action de trésorerie, un engagement de jetons de test. Il décode la cible et le montant depuis les données exécutables.
3. Chaque agent rapproche l’action de son mandat et du rapport de trésorerie daté. Le modèle explique le compromis et cite les éléments utilisés. Une règle vérifie les limites chiffrées avant signature. Une cible inconnue, une source absente ou un rapport périmé conduisent à une abstention motivée.
4. Le délégué publie sa justification et la référence au mandat sur HCS puis appelle castVoteWithReason. À la reprise, vérifier hasVoted et rechercher le reçu avant toute nouvelle tentative.
5. Le vérificateur relit VoteCast, le mandat en vigueur au snapshot et le rapport référencé. Il recalcule le résultat attendu et affiche vote, poids, clause et verdict. Une pièce indisponible donne « vérification en attente ».
6. L’humain peut changer de délégué. Le vote courant conserve les poids du snapshot. L’interface montre la prise d’effet sur le prochain snapshot.

## Critères de démo

Deux délégués disposant chacun de voix votent en sens opposé sur la même proposition. Chaque verdict renvoie au mandat, au rapport et au reçu. Un exemple divergent est détecté. Un second scrutin montre l’effet du changement de délégation. Les fonds et jetons sont exclusivement de test.

## Ordre de réalisation proposé

D’abord relier un Governor local à la lecture des mandats et aux votes. Ensuite porter ce circuit sur Hedera testnet et vérifier les reçus, puis connecter HCS et le modèle. Ajouter l’achat de rapport x402 si le circuit de vote est reproductible. Identité ERC-8004, débat public et exécution de l’allocation viennent ensuite. Gel : dimanche 6 déc., 10:00 heure de Paris. Soumission le même jour à 18:00. La démo doit tourner sur un site public.
