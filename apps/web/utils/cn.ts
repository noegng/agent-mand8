import clsx, { type ClassValue } from 'clsx';
export { type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { radiusKeys, shadowKeys, textKeys } from '@/utils/tokens';

// Adapted from the AlignUI starter (MIT) for Tailwind v4: the keys come from utils/tokens.ts
// instead of tailwind.config.ts.
export const twMergeConfig = {
  extend: {
    classGroups: {
      'font-size': [{ text: [...textKeys] }],
      shadow: [{ shadow: [...shadowKeys] }],
      rounded: [{ rounded: [...radiusKeys] }],
    },
  },
};

const customTwMerge = extendTailwindMerge(twMergeConfig);

/**
 * Utilizes `clsx` with `tailwind-merge`, use in cases of possible class conflicts.
 */
export function cn(...classes: ClassValue[]) {
  return customTwMerge(clsx(...classes));
}
