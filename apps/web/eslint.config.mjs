import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Code AlignUI recopié tel quel (MIT) : on ne le réécrit pas pour le lint,
  // afin de pouvoir le resynchroniser avec la source.
  {
    files: ["components/ui/**", "utils/polymorphic.ts", "utils/recursive-clone-children.tsx", "hooks/use-tab-observer.ts"],
    rules: {
      "@typescript-eslint/no-empty-object-type": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/exhaustive-deps": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
