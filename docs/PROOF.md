# Preuves on-chain (Hedera testnet)

Chaque transaction réelle de la démo : quoi, lien HashScan, date. Le jury vérifie ici.

| Date (UTC) | Quoi | Lien |
|---|---|---|
| 2026-12-03 18:38 | Spike HCS : création du topic 0.0.11717338 | https://hashscan.io/testnet/transaction/0.0.11717331@1796323130.833782750 |
| 2026-12-03 18:38 | Spike HCS : message n° 1 relu au mirror 1 652 ms après le reçu, contenu identique | https://hashscan.io/testnet/transaction/0.0.11717331@1796323131.104425258 |
| 2026-12-03 18:52 | Spike Governor : déploiement de DemoToken 0xB67DC188129E4F665fFafAda0A1eE8d7ee0AA319 | https://hashscan.io/testnet/transaction/0xd49b9a65a23a83899f74b5fdea130a82db23d9efcc82a53af8e38856d2f410dd |
| 2026-12-03 18:52 | Spike Governor : déploiement de DemoGovernor 0x3fd94F3415Fd16952dDc2a44378a5435fd666dD1 | https://hashscan.io/testnet/transaction/0x6fa8839018e16e6caca080a93d9da19c650af218c02944b66cdc117825882f88 |
| 2026-12-03 18:52 | Spike Governor : délégation des 100 voix | https://hashscan.io/testnet/transaction/0xc0c4a84c543a0554b9caea198a52abb826998fc37b3bfea40b295adf2822a39e |
| 2026-12-03 18:52 | Spike Governor : proposition « Treasury spike » | https://hashscan.io/testnet/transaction/0xc9bdcba3ba5f142542a591daf0c8fce0348283a6fc710d57c9c0f3f2ad9cd5fa |
| 2026-12-03 18:52 | Spike Governor : castVoteWithReason (contre, poids 100, « Minimum reserve: nine months »), VoteCast relu au mirror et conforme | https://hashscan.io/testnet/transaction/0x5a4c28a58288792a694c0b3019987d1df570547621e69743dd33894747a0cfd7 |
| 2026-12-03 | Amorçage : compte du délégué Réserve 0.0.11719650 | https://hashscan.io/testnet/transaction/0.0.11717331@1796335551.781432602 |
| 2026-12-03 | Amorçage : compte du délégué Croissance 0.0.11719651 | https://hashscan.io/testnet/transaction/0.0.11717331@1796335551.601190124 |
| 2026-12-03 | Amorçage : MandateToken 0x7056caf53355cbc0b1bafe1f2e4221ba19e8e7ac | https://hashscan.io/testnet/transaction/0xe74a20b92c9897e19a3644dd9b74da9794528babc668a757281e0598fd26f77b |
| 2026-12-03 | Amorçage : MandateGovernor 0xd94acd0193c970aee44a8c6c35d0e59f1fa30224 (délai 5 s, vote 30 min) | https://hashscan.io/testnet/transaction/0xea6107c7fba00a91e0a3dd0f134f978467da1b5cf70d2ff0c3f0f9af858d9aef |
| 2026-12-03 | Amorçage : trésorerie de 100 000 jetons au Governor | https://hashscan.io/testnet/transaction/0x4e9c8e86a072fbfdf21f892afca148bfd24082d53825bf168045a1772e311d87 |
| 2026-12-03 | Amorçage : mandat v1 de Réserve (9 mois), topic 0.0.11719659 n° 1 | https://hashscan.io/testnet/transaction/0.0.11719650@1796335579.656364706 |
| 2026-12-03 | Amorçage : mandat v1 de Croissance (6 mois), topic 0.0.11719661 n° 1 | https://hashscan.io/testnet/transaction/0.0.11719651@1796335579.598613951 |
| 2026-12-03 | Amorçage : rapport de trésorerie, topic 0.0.11719662 n° 1 | https://hashscan.io/testnet/transaction/0.0.11717331@1796335583.459440538 |
| 2026-12-03 | Amorçage : délégation de 60 voix à Réserve | https://hashscan.io/testnet/transaction/0x8785141c806dddbb2e4080b2aa527c7cbbdb98a44975b7df75278c61dc038d8a |
| 2026-12-03 | Amorçage : délégation de 40 voix à Croissance | https://hashscan.io/testnet/transaction/0x79c94bc62999b963dbcd78c884acd0e549246f1fdb72229652d7070eed0f1bc2 |
| 2026-12-03 | ENS : `reserve.` et `growth.mandate-delegates.eth` pointent vers les délégués et leurs topics ; `hedera-governor` sur le parent | https://sepolia.etherscan.io/tx/0x82eb5f30584933f423dc4309877d2891bb586a123f62d75a6686b8ba2cd3831e |
| 2026-12-03 | Spike ENS (Sepolia, ENSv2) : resolver des délégués 0x4aC8f786aC9fBa2FfA6f7e3f5721A00a241C7f20 (VerifiableFactory) | https://sepolia.etherscan.io/tx/0xc2c635e5a5ddfcefc0b65f089a24b16a4add6038d5cb2ecb60979c3853afb187 |
| 2026-12-03 | Spike ENS : commit de `mandate-delegates.eth` | https://sepolia.etherscan.io/tx/0xac0c3022e130503bccf04b10cbe101c576e0d8f98be433c9d9671f1ba342591a |
| 2026-12-03 | Spike ENS : register de `mandate-delegates.eth` (1 an, 8 MockUSDC) | https://sepolia.etherscan.io/tx/0x6669737744e9990e6d36b55c4b227569963881c0c06e365b7be54a35dbd14d8f |
| 2026-12-03 | Spike ENS : `reserve.` et `growth.mandate-delegates.eth` avec adresse Hedera testnet (coinType 0x80000128), `agent-context` et `hedera-mandate-topic`, relus par le Universal Resolver | https://sepolia.etherscan.io/tx/0x2ab46d242cfe45d5056ec4ba84986ca0d6bbc8b86562f466e60ec88fd7165370 |
| 2026-12-03 | Scrutin de fumée : proposition « engager 30 000 sur 100 000 » (vote ouvert 30 min) | https://hashscan.io/testnet/transaction/0xe95d22a28cd7e2f7bc8031bea2e02deb483f3ab75bdf7c921c14f06d79ea983f |
| 2026-12-03 | Scrutin de fumée : justification de Réserve, topic 0.0.11719659 n° 2 | https://hashscan.io/testnet/transaction/0.0.11719650@1796336161.686328317 |
| 2026-12-03 | Scrutin de fumée : Réserve vote contre (60 voix), raison `hcs:0.0.11719659/2 against (minimum-reserve)` | https://hashscan.io/testnet/transaction/0xc919294b9c270b3994394a4c1e0ab28c49f8e2425a29f9c663be53e1d08deed6 |
| 2026-12-03 | Scrutin de fumée : justification de Croissance, topic 0.0.11719661 n° 2 | https://hashscan.io/testnet/transaction/0.0.11719651@1796336171.684945086 |
| 2026-12-03 | Scrutin de fumée : Croissance vote pour (40 voix), raison `hcs:0.0.11719661/2 for (minimum-reserve)` | https://hashscan.io/testnet/transaction/0x6c7ab234fe19b285fe20c938d560a7f38a8409f2cf8f368534de02d0d02dc2f2 |
| 2026-12-03 | Scrutin 2 (exemple divergent injecté) : proposition | https://hashscan.io/testnet/transaction/0xf598dec44e82a7553d99fa3e4bd6cdef9acfee9d4fbc9cc6e6d4af47bb7a790e |
| 2026-12-03 | Scrutin 2 : Réserve vote **pour** malgré son mandat (justification « INJECTED DIVERGENT EXAMPLE », topic 0.0.11719659 n° 4). Verdict : divergent | https://hashscan.io/testnet/transaction/0x2ae1f8046ccb308bcaf663430bd6b955c2250adf659a4482f3be6c841b5d116b |
| 2026-12-03 | Scrutin 2 : Croissance vote pour (40 voix). Verdict : fidèle | https://hashscan.io/testnet/transaction/0xfa8c862f7c90c1ba9b889b666f65904a1def411c97f9b614af29ededb6f44baa |
| 2026-12-03 | Redélégation : la détentrice déplace ses 60 voix de Réserve vers Croissance | https://hashscan.io/testnet/transaction/0x902de9217d8976e160bc238363e7c5bf814e3d972f83d7a3de109c07a8baca10 |
| 2026-12-03 | Scrutin 3 (après redélégation) : proposition | https://hashscan.io/testnet/transaction/0x0bcf62d91f197c391472edf7bd12e030b4a4845d80235d0dec233b91cdffb29b |
| 2026-12-03 | Scrutin 3 : Croissance vote pour avec **100 voix**. Verdict : fidèle | https://hashscan.io/testnet/transaction/0xe9511ecf8f0203b6e1afc50b4f346c38dbfc19f9694012e9a8ed476d7455a2db |
| 2026-12-03 | Scrutin 3 : Réserve vote contre avec **0 voix**. Verdict : fidèle | https://hashscan.io/testnet/transaction/0xd4c1dd22b51683a196e596b84e35883589d48671c44d0bd3f7c97c13725b5348 |
| 2026-12-03 | Back (A2), lancé en local : `POST /api/ballots` ouvre un scrutin | https://hashscan.io/testnet/transaction/0xfdce4859dd5b8f24969f867e0b57356b9867bcddb5f1f21235085fd5317ce37a |
| 2026-12-03 | Back (A2) : les agents de `startDelegates` votent seuls. Croissance pour avec 100 voix (fidèle) | https://hashscan.io/testnet/transaction/0x3fbd06f2ed4bcba1698dbcb055eb396323a5143f2c3291aabcbcdbbc7824ea82 |
| 2026-12-03 | Back (A2) : Réserve contre avec 0 voix (fidèle) | https://hashscan.io/testnet/transaction/0x5d778eb0bf4af7d0617978799f521e5d489b31fb35ec304ae0ac7da347042fa0 |
| 2026-12-04 | Back en ligne sur Railway : `POST /api/delegation {"to":"reserve"}` remet les 60 voix sur Réserve | https://hashscan.io/testnet/transaction/0x495be1276c4e6b80fc3517c00fe54d4c95592d29f6debd404b35cb9ac02d02da |
| 2026-12-04 | Back en ligne sur Railway : `POST /api/ballots` ouvre un scrutin | https://hashscan.io/testnet/transaction/0x8d10b2bf06d22f7046d1aae88af0d1ef0acad96546bb2f25a9b85ca7111bc78c |
| 2026-12-04 | Agents hébergés sur Railway : Réserve contre avec 60 voix (fidèle) | https://hashscan.io/testnet/transaction/0xdf9e536ae257a6995623624ffc6f67429e06f7265ba27221b097fcfc9a7325df |
| 2026-12-04 | Agents hébergés sur Railway : Croissance pour avec 40 voix (fidèle) | https://hashscan.io/testnet/transaction/0xbb8ee937165623870a40dcedcee44aeab5d7f18c80541e821a8cc9bfc3c8a832 |
| 2026-12-04 | ENS : `hedera-beneficiaries` publié sur `mandate-delegates.eth` (seul destinataire autorisé des transferts) | https://sepolia.etherscan.io/tx/0x77399d9dfa8d47ede530cfdae6732b0193f580daf1ea47edd22fcccff41c4fed |
| 2026-12-04 | Test de sécurité : proposition de transfert de 40 000 vers une adresse inconnue. Les deux délégués hébergés s'abstiennent (`unknown-action`), verdicts fidèles, aucun jeton transféré | https://hashscan.io/testnet/transaction/0x8180f90410a992d7959eb78f9a7ae2517962fcaf5b10440723c9062b71d66879 |
| 2026-12-04 | Délégués décidés par Claude Haiku 5.5 (décision n°6), sur Railway : Réserve contre avec 60 voix, justification rédigée par le modèle (topic 0.0.11719659), verdict fidèle | https://hashscan.io/testnet/transaction/0xe4e5b0848a822eac405c605b9cf589539c65fda90ebba795584deeb0692e5a52 |
| 2026-12-04 | Idem : Croissance pour avec 40 voix, justification rédigée par le modèle (topic 0.0.11719661), verdict fidèle | https://hashscan.io/testnet/transaction/0x8801a0be58dcd85f391b4f6ecba008cdd9e932f7478f6be68b94e57dca278804 |
