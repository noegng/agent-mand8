# apps/web — interface (Dev B)

Next.js 16 (App Router) + Tailwind CSS v4 + composants de base **AlignUI** (MIT, copiés dans `components/ui/`).

```sh
cd apps/web && npm install && npm run dev   # http://localhost:3000
npm run lint && npm run build               # avant une PR
```

- `app/globals.css` : tokens AlignUI générés par `@alignui/cli` 0.0.19 (bleu, gris, oklch), seule retouche la police Inter.
  Le CLI n'a pas été lancé dans ce dossier : il écrit un `postcss.config.mjs` alors que Next 16 compile Tailwind via `@tailwindcss/turbopack`.
- `utils/cn.ts`, `utils/tv.ts` : adaptés à Tailwind v4 (clés de tokens dans `utils/tokens.ts`) et à tailwind-variants v4 (`tailwind-variants/config`).
- Ajouter un composant : copier sa source depuis https://alignui.com/docs (Base Components, gratuits) dans `components/ui/`, installer ses dépendances Radix.
- Données : `lib/fixtures.ts` (mode local), à remplacer par `packages/types` puis l'API du vérificateur.
