/**
 * Border Radius Design Tokens
 *
 * All border radius values in the design system.
 *
 * @usage import { radius } from '@/design-system/tokens'
 */

export const radius = {
  none: '0',
  sm: '0.25rem',    // 4px
  DEFAULT: '0.375rem',  // 6px
  md: '0.5rem',     // 8px
  lg: '0.75rem',    // 12px
  xl: '1rem',       // 16px
  '2xl': '1.5rem',  // 24px
  '3xl': '2rem',    // 32px
  full: '9999px',
} as const;

/**
 * Semantic radius tokens
 */
export const semanticRadius = {
  button: radius.md,
  input: radius.md,
  card: radius.lg,
  modal: radius.xl,
  avatar: radius.full,
  badge: radius.full,
  tooltip: radius.DEFAULT,
  dropdown: radius.md,
} as const;

export type RadiusToken = keyof typeof radius;
export type SemanticRadiusToken = keyof typeof semanticRadius;
