# Histoire et business model : recherches du 4 déc.

> **Brouillon partagé avec Dev B.** Les faits sont sourcés et vérifiés ; les choix (option de business model, tagline, scène du garde-fou dans la vidéo) restent **ouverts : Noé tranche**. Aucun prix ni client n'est inventé : ce qui est une hypothèse est marqué comme telle.

## 1. Le problème, en une phrase vécue
**Tu confies tes voix à un délégué qui promet de protéger la trésorerie. Aujourd'hui, personne ne peut vérifier qu'il a tenu parole, et demain ce délégué sera une IA.**

Faits sourcés :
- **Le pouvoir de vote est déjà délégué et concentré.** Sur 21 DAO étudiées (ETH Zurich), la majorité des voix, qui suffit à trancher n'importe quel vote, est tenue par moins de 10 participants, le plus souvent des délégués. [arXiv 2302.12125](https://arxiv.org/pdf/2302.12125v2.pdf)
- **Les DAO paient déjà leurs délégués pour voter et justifier leurs votes.**
  - Arbitrum, programme d'incitation des délégués (DIP) : jusqu'à 7 000 $ par mois et par délégué (renouvellement 2024). La communication de la justification comptait pour 25 % de la note. [Proposition DIP](https://forum.arbitrum.foundation/t/proposal-delegate-incentive-program-dip/26496), [The Defiant](https://thedefiant.io/arbitrum-dao-votes-on-usd1-5-million-program-to-reward-active-delegates)
  - Avril 2026 : seuls 68 % des votants ont publié une justification. Elle est publiée sur un forum, sans lien vérifiable avec le vote ni avec une promesse antérieure. [Résultats avril 2026](https://forum.arbitrum.foundation/t/rewarding-active-delegates-april-2026-results/30855)
- **Cas réel, publié le 4 déc. 2026 : kpk (ex-karpatkey) et la trésorerie de Balancer.**
  - Pendant 44 mois (févr. 2023 → sept. 2026), un tiers a géré la trésorerie (5,65 M$ au départ, 20,3 M$ au pic) **sous un mandat voté** : permissions élargies par BIP « step by step as trust grew », et une politique d'investissement (Investment Policy Statement).
  - Le même acteur était **délégué de vote** : 423 propositions Snapshot sur 432 (97,9 %), avec une justification pour 97 % des votes.
  - La preuve de fidélité est **déclarative** : 84 rapports écrits par kpk lui-même et un tableau de bord. Aucun moyen pour un tiers de vérifier chaque action contre le mandat. L'article ne définit pas ce qui serait une violation du mandat.
  - kpk publie aussi un agent automatisé (« Carry, on autopilot », 30 nov. 2026) : les gérants mandatés passent à l'automatisation.
  - **Pour le pitch :** le marché existe (DAO qui confient trésorerie et votes à un tiers sous mandat). Notre cran : la confiance « gagnée avec le temps » devient une vérification à chaque vote.
  - [Rétrospective kpk](https://kpk.io/blog/balancer-treasury-retrospective) ; analyse complète sur le [forum Balancer](https://forum.balancer.fi/t/kpk-x-balancer-dao-mandate-retrospective-february-2023-to-september-2026/7327) (non lue).
- **Pourquoi maintenant : les délégués IA arrivent.**
  - Vitalik Buterin propose des agents IA personnels qui votent pour leurs membres (février 2026). [Yahoo Finance](https://finance.yahoo.com/news/vitalik-buterin-proposes-ai-powered-091318131.html)
  - La NEAR Foundation prépare des délégués IA contre l'apathie des votants. [Cointelegraph](https://cointelegraph.com/news/near-foundation-ai-delegates-dao-voting)
  - **Optimism a financé le développement de délégués IA** : Foundation Mission Request « AI Delegate Development », ouverte le 31 mars 2025.
    - Objectif : des délégués IA qui comprennent les propositions, **donnent un raisonnement transparent** et votent seuls dans la Token House.
    - Budget : 8 000 à 14 000 OP par équipe.
    - Le 13 mai 2025, quatre équipes ont été retenues (dont x23.ai et une équipe menée par le CPO d'Eliza Labs).
    - Le texte de la mission reconnaît que la qualité des décisions d'un agent IA en gouvernance « remains largely untested ».
    - Vérifié sur la source primaire. [GitHub ethereum-optimism #277](https://github.com/ethereum-optimism/ecosystem-contributions/issues/277)
  - Question ouverte partout : qui répond d'un vote d'IA ?
- **La finance traditionnelle a déjà fait de cette exigence une loi.**
  - Directive 2007/36/CE, art. 3g, inséré par la directive (UE) 2017/828 (SRD II), « Engagement policy ».
  - (a) Les investisseurs institutionnels et les gérants d'actifs **élaborent et publient une politique d'engagement**, qui couvre notamment l'exercice des droits de vote.
  - (b) Ils publient **chaque année** comment elle a été mise en œuvre : description générale de leurs votes, explication des votes les plus importants, recours aux conseillers en vote. C'est la règle « comply or explain » : à défaut, ils publient une explication motivée.
  - Vérifié le 4 déc. sur legislation.gov.uk (copie officielle des Archives nationales britanniques). L'annotation F1 indique que tout l'article a été inséré par la directive (UE) 2017/828, sans modification britannique. Citations exactes : « Institutional investors and asset managers shall develop and publicly disclose an engagement policy » ; « Institutional investors and asset managers shall, on an annual basis, publicly disclose how their engagement policy… ». [art. 3g](https://www.legislation.gov.uk/eudr/2007/36/article/3g)
  - EUR-Lex refuse les clients automatisés : à relire dans un navigateur avant la vidéo.
  - **Art. 3j (conseillers en vote), vérifié** dans le rapport officiel de l'ESMA et de l'EBA sur SRD II (ESMA32-380-267 / EBA/Rep/2023/26, 27 juillet 2023), qui cite l'article.
    - Art. 3j(1), p. 21 : « Member States shall ensure that proxy advisors publicly disclose reference to a code of conduct which they apply and report on the application of that code of conduct. »
    - Art. 3j(2), p. 24 : les conseillers en vote publient **chaque année** des informations sur la préparation de leurs recherches, conseils et **recommandations de vote**, gratuitement, pendant au moins trois ans. Note 19 : « (a) the essential features of the methodologies and models they apply; (b) the main information sources they use; […] (e) the essential features of the voting policies they apply for each market ».
    - [Rapport ESMA](https://www.esma.europa.eu/sites/default/files/2023-07/ESMA32-380-267_Report_on_SRD2.pdf)
  - **Le parallèle exact pour le pitch.** La loi oblige les conseillers en vote à publier leur méthode, leur modèle, leurs sources et leur politique de vote, et à expliquer tout écart. C'est ce que fait notre délégué IA : mandat sur HCS, modèle Claude Haiku, rapport de trésorerie cité, justification de chaque vote.
  - La différence : la loi se contente d'une déclaration annuelle. Chez nous, chaque vote est vérifié contre la politique, par n'importe qui, dans le navigateur.
  - **On applique ce standard (politique publiée, votes expliqués) aux délégués on-chain, et on le rend vérifiable plutôt que déclaratif.**

## 2. L'idée évidente des autres équipes, et le cran au-dessus
- **Évident :** « un agent IA qui lit les propositions et vote pour toi » (résumé et vote auto). C'est l'exemple de Vitalik, que dix équipes feront.
- **Le cran au-dessus :** le délégué IA **s'engage publiquement avant le vote** (mandat daté sur HCS, identité ENS). Chaque vote cite sa justification, et **n'importe qui vérifie dans son navigateur** que le vote respecte la promesse. Un écart est détecté, et on retire ses voix au délégué en un clic.
- **Tagline (proposition) :** *« Délègue à une IA. Vérifie qu'elle a tenu parole. »* / *« Delegate to an AI. Verify it kept its word. »*

## 3. Pourquoi c'est impossible sans les sponsors
- **Hedera HCS** : la promesse est horodatée et ordonnée **avant** le scrutin. Sans HCS, le délégué pourrait réécrire son mandat après coup. La justification est publiée avant le vote, et le vote la cite (`hcs:topic/seq`).
- **ENS (ENSv2, Sepolia)** : `reserve.mandate-delegates.eth` est l'identité du délégué. Cette identité donne :
  - son adresse Hedera (ENSIP-11) ;
  - son topic de mandats ;
  - son `agent-context` ;
  - la liste des bénéficiaires autorisés.

  Sans ENS, le vérificateur n'a aucun annuaire de confiance : il faudrait coder les adresses en dur.
- **Claude Haiku** décide et explique, la règle chiffrée garde la signature : l'IA n'a jamais le dernier mot sur une clause chiffrée.

## 4. Business model : trois options (Noé choisit)

### Option A — Les DAO paient des délégués IA vérifiables (recommandée pour le pitch)
- **Client :** une DAO qui a un budget d'incitation pour ses délégués (Arbitrum : jusqu'à 7 000 $ par mois et par délégué).
- **Offre :** des délégués IA hébergés, chacun avec un mandat public, qui votent sur 100 % des scrutins avec une justification vérifiable.
  - Le vérificateur est gratuit et public : c'est la confiance qu'on vend.
  - Coût marginal mesuré sur testnet, par vote : environ 0,0005 $ de modèle (Haiku) et 0,13 à 0,17 HBAR de frais réseau (justification HCS + `castVoteWithReason`). Le coût sur mainnet est **à vérifier**.
- **Prix (hypothèse à tester) :** un abonnement par délégué et par mois, nettement sous le coût d'un délégué humain. Le chiffre est à valider en entretien : **ne pas l'inventer dans le pitch**.
- **Pourquoi elle paierait :** le DIP paie déjà pour « vote + justification », sans pouvoir vérifier la fidélité à une promesse. Nous livrons ce qui est payé, en vérifiable.

### Option B — La couche de vérification, vendue aux outils de gouvernance
- **Client :** les plateformes de gouvernance et les programmes d'incitation qui notent les délégués (participation, justification). Exemples : Karma, Tally, Agora, à vérifier un par un.
- **Offre :** un score « fidélité au mandat » calculé à partir des preuves HCS et ENS, valable pour les délégués humains comme IA. Le programme d'incitation pourrait payer selon la fidélité vérifiée plutôt que selon un post de forum.
- **Risque :** moins spectaculaire en démo, et le jury Hedera veut un agent.

### Option C (vision, pas démo) — Le vote par procuration des fonds
- **Client :** les fonds crypto et les trésoreries qui détiennent des jetons de gouvernance dans des dizaines de DAO, et qui doivent montrer à leurs investisseurs comment ils votent. C'est l'équivalent on-chain de SRD II.
- **Offre :** la politique de vote du fonds devient un mandat public ; un délégué IA vote partout selon cette politique ; le rapport annuel des votes est généré et vérifiable.
- **Rôle dans le pitch :** la slide « et ensuite », qui montre que le marché dépasse les DAO.

**Recommandation :** raconter **A** (une DAO et ses délégués : le jury ETHGlobal le vit), garder **B** comme modèle de revenus à long terme dans les réponses aux questions, et **C** comme vision en une ligne.

## 5. Le parcours de démo raconté (≤ 4 min, aligné sur le site)
1. **Le problème (20 s)** : « Les DAO paient leurs délégués pour voter. Personne ne vérifie qu'ils tiennent leur promesse. Les délégués IA arrivent. »
2. **Les promesses (30 s)** : deux délégués IA, Réserve (9 mois de réserve) et Croissance (6 mois). Noms ENS → mandat daté sur HCS, **avant** le scrutin.
3. **Le scrutin (40 s)** : un clic, « Engager 30 000 sur 100 000 ». Les deux IA votent seules, en sens opposé, avec leur justification rédigée par Haiku (« 70 000 restent, il en faut 90 000 »).
4. **La vérification (40 s)** : le navigateur relit ENS, HCS et le Governor, puis recalcule. Résultat : fidèle et fidèle.
5. **Le moment « wow » (40 s)** : l'exemple divergent. Réserve a voté **pour** malgré son mandat, et le site affiche **Divergent** avec la clause enfreinte.
6. **La sanction (30 s)** : la détentrice retire ses 60 voix à Réserve. Au scrutin suivant, le poids a changé.
7. **Le garde-fou (20 s)** : une proposition qui envoie la trésorerie à un inconnu. Les deux IA s'abstiennent, et le vérificateur le confirme.
8. **La suite (20 s)** : les DAO paient déjà 7 000 $ par mois et par délégué. Nos délégués IA votent à 100 % avec une promesse vérifiable, et demain les fonds (SRD II).

## 6. Questions dures à préparer (QA.md)
1. « Pourquoi une IA, si une règle suffit ? »
   - La règle garde les clauses chiffrées. L'IA explique aux détenteurs et traitera ce qu'une règle ne peut pas lire (texte des propositions).
   - Jamais sans garde-fou : on a mesuré qu'elle ne peut pas signer contre la règle.
2. « Qui empêche le délégué de publier un mandat flou ? »
   - Le mandat est public : les détenteurs choisissent.
   - La concurrence entre mandats remplace la confiance aveugle.
3. « Et si l'opérateur du délégué est malveillant ? » Le vérificateur ne lui fait pas confiance : un vote infidèle reste visible pour toujours.
4. « Qu'est-ce qui est réel, qu'est-ce qui est démo ? »
   - Réel : Hedera testnet, ENS sur Sepolia, Haiku, verdicts recalculés dans le navigateur.
   - Démo : un seul type de proposition et une trésorerie de test.
5. « Business model ? » Option A, avec des chiffres sourcés (DIP), sans prix inventé.
6. « Pourquoi Hedera ? » L'ordre et l'horodatage de HCS pour la promesse avant le vote ; coût mesuré par vote.
7. « Pourquoi ENS ? » L'identité et l'annuaire du délégué ; aucune adresse en dur dans le vérificateur.

## 7. À faire pour rendre l'histoire crédible (leçons Sift)
- **Traction** : faire essayer le site à 3-5 personnes, si possible un délégué ou un membre d'une DAO (Discord ETHGlobal). Citer leurs retours dans le README. Les messages sont préparés dans `HUMAN_STEPS` et envoyés par un humain, jamais par un agent.
- **README** : le premier écran devient le problème vécu, le chiffre sourcé et le lien vers le site, avant l'architecture.
- **Site** : une phrase d'accroche avec le problème, et l'exemple divergent mis en avant.
