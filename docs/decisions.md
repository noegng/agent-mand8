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
| 6 | Modèle des délégués | **Claude Haiku 5.5 (`claude-haiku-5-5`), API Anthropic**, choisi par Noé le 4 déc. (environ 0,0005 $ par vote ; 2 € de crédit couvrent environ 2 000 scrutins). Le modèle lit mandat, proposition et rapport, puis décide et rédige la justification (≤ 500 octets). La règle chiffrée de `packages/mandate` est rejouée avant la signature et l'emporte en cas d'écart. Clé uniquement sur Railway (`ANTHROPIC_API_KEY`, `AM_MODEL`), jamais dans le navigateur ni dans git. Sans clé, ou si l'API échoue : repli sur `RuleModel`, le délégué vote quand même | `interfaces.md` |
| 7 | Conventions de preuve | SHA-256 JCS. Mandat publié strictement avant la seconde du snapshot. Rapport valide 30 jours, authentifié par la submit key de son topic HCS | `interfaces.md` |
| 8 | ENS | Engagé comme second prix : les noms ENS des délégués font partie du parcours de démo. Porté par Dev A | `demo-flow.md`, `spec.md` |
| 9 | Gel | ~~Mercredi 9 déc., 21:00~~ **Dimanche 6 déc., 10:00 heure de Paris**. Corrigé le 3 déc. au soir : la cérémonie d'ouverture place la soumission le dim. 6 déc. à 18:00 Paris | `team-rules.md` §7, `brief.md` |
| 10 | Mode de jugement | Finaliste + prix partenaires. Exige un site déployé et la présence à l'appel du lun. 7 déc., 18:00 Paris | `brief.md` |
| 12 | Hébergement | **Front sur Vercel** (Dev B) et **back sur Railway** (Dev A) : les agents et la route qui ouvre un scrutin y tournent en continu, avec les clés de test. **Le vérificateur tourne dans le navigateur** : il lit ENS, HCS et le mirror (CORS ouvert, vérifié le 4 déc.). Le site affiche donc les verdicts même si Railway tombe. Choix de Noé et Théo, 4 déc. | `team-rules.md` §1-2, `interfaces.md`, `plan.md` |
| 11 | ENS | Gardé, coupé en dernier. Spike ENS sur Sepolia le ven. 4 déc. au matin ; s'il échoue avant midi, ENS est coupé | `team-rules.md` §7 |
