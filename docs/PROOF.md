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
| 2026-12-03 | Spike ENS (Sepolia, ENSv2) : resolver des délégués 0x4aC8f786aC9fBa2FfA6f7e3f5721A00a241C7f20 (VerifiableFactory) | https://sepolia.etherscan.io/tx/0xc2c635e5a5ddfcefc0b65f089a24b16a4add6038d5cb2ecb60979c3853afb187 |
| 2026-12-03 | Spike ENS : commit de `mandate-delegates.eth` | https://sepolia.etherscan.io/tx/0xac0c3022e130503bccf04b10cbe101c576e0d8f98be433c9d9671f1ba342591a |
| 2026-12-03 | Spike ENS : register de `mandate-delegates.eth` (1 an, 8 MockUSDC) | https://sepolia.etherscan.io/tx/0x6669737744e9990e6d36b55c4b227569963881c0c06e365b7be54a35dbd14d8f |
| 2026-12-03 | Spike ENS : `reserve.` et `growth.mandate-delegates.eth` avec adresse Hedera testnet (coinType 0x80000128), `agent-context` et `hedera-mandate-topic`, relus par le Universal Resolver | https://sepolia.etherscan.io/tx/0x2ab46d242cfe45d5056ec4ba84986ca0d6bbc8b86562f466e60ec88fd7165370 |
