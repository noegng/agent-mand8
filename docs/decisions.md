# Décisions de conception

Pour chaque question : ce qui est décidé, pourquoi, ce qu'il en est sorti. Voir aussi `../AI_USAGE.md`.

## Session 0 : règles de travail (jeu. 3 déc.)

| # | Question | Décision | Résultat |
|---|---|---|---|
| 1 | Idée | **Délégués de vote IA à mandat public** (choix de Noé, 3 déc., après les essais de faisabilité). Pitch provisoire | `spec.md`, `demo-flow.md` |
| 2 | Règles d'équipe | Reprises de Coherence / VeriPress : propriété des fichiers, branches `dev-*/*`, PR, synchros, TDD ciblé | `team-rules.md` |
| 3 | Track ETHGlobal | Start from Scratch (Continuity : définitif, prix propres au track) | `brief.md` |
| 4 | Découpage du travail | Validé par Noé (3 déc.) tel que dans `team-rules.md` §1. ENS revient à Dev A et bascule vers Dev C s'il est recruté | `team-rules.md` §1-2 |
| 5 | Stack | Foundry pour le token et le Governor (spike déjà prouvé sur testnet). Hedera Agent Kit JS pour les délégués IA (HCS, transactions planifiées), Node/TypeScript pour le vérificateur et les scripts. Choix de Noé, 3 déc. | `spikes/a-governor/` |
| 6 | Modèle des délégués | Celui que gère Agent Kit (LangChain). Le fournisseur est choisi par Dev B. Le modèle explique le compromis, la règle chiffrée de `packages/mandate` décide avant la signature | |
| 7 | Conventions de preuve | SHA-256 JCS. Mandat publié strictement avant la seconde du snapshot. Rapport valide 30 jours, authentifié par la submit key de son topic HCS | `interfaces.md` |
| 8 | ENS | Engagé comme second prix : les noms ENS des délégués font partie du parcours de démo. Porté par Dev A | `demo-flow.md`, `spec.md` |
| 9 | Gel | Mercredi 9 déc., 21:00 heure de Paris | `team-rules.md` §7 |
