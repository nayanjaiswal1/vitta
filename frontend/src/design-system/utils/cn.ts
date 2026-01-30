/**
 * Class Name Utility
 *
 * Combines clsx and tailwind-merge for optimal class merging.
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge class names intelligently
 * Resolves Tailwind class conflicts (e.g., px-4 + px-2 = px-2)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
