// Adapted from the AlignUI starter (MIT) for tailwind-variants v4: createTV with twMergeConfig
// is exported by the `tailwind-variants/config` entry (the main entry no longer accepts it).
import { createTV } from 'tailwind-variants/config';
export type { VariantProps, ClassValue } from 'tailwind-variants/config';

import { twMergeConfig } from '@/utils/cn';

export const tv = createTV({
  twMergeConfig,
});
