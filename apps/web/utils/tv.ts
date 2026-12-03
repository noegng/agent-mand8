// Adapté du starter AlignUI (MIT) pour tailwind-variants v4 : createTV avec twMergeConfig
// est exporté par l'entrée `tailwind-variants/config` (l'entrée principale ne l'accepte plus).
import { createTV } from 'tailwind-variants/config';
export type { VariantProps, ClassValue } from 'tailwind-variants/config';

import { twMergeConfig } from '@/utils/cn';

export const tv = createTV({
  twMergeConfig,
});
