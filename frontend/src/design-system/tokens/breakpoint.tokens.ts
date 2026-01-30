/**
 * Breakpoint Design Tokens
 *
 * All responsive breakpoint values in the design system.
 *
 * @usage import { breakpoints } from '@/design-system/tokens'
 */

export const breakpoints = {
  xs: '475px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

/**
 * Container max widths
 */
export const containerMaxWidths = {
  xs: '475px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1400px',
} as const;

export type Breakpoint = keyof typeof breakpoints;
export type ContainerMaxWidth = keyof typeof containerMaxWidths;
