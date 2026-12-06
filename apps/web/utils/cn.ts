import clsx, { type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { textKeys } from '@/utils/tokens';

const twMerge = extendTailwindMerge({ extend: { classGroups: { 'font-size': [{ text: [...textKeys] }] } } });

export function cn(...classes: ClassValue[]) {
  return twMerge(clsx(...classes));
}
