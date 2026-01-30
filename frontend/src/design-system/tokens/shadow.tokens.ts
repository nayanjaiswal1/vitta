/**
 * Shadow Design Tokens
 *
 * All shadow (elevation) values in the design system.
 *
 * @usage import { shadows } from '@/design-system/tokens'
 */

export const shadows = {
  none: 'none',
  xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  sm: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  DEFAULT: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  md: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  lg: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  xl: '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  '2xl': '0 30px 60px -15px rgb(0 0 0 / 0.3)',
  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
} as const;

/**
 * Semantic shadow tokens
 * Map to elevation levels
 */
export const semanticShadows = {
  // Elevation levels
  raised: shadows.sm,        // Slightly elevated (cards at rest)
  floating: shadows.DEFAULT, // Floating (dropdowns, popovers)
  overlay: shadows.lg,       // Overlay elements (modals)
  sticky: shadows.md,        // Sticky headers

  // Component-specific
  card: shadows.sm,
  cardHover: shadows.md,
  button: shadows.xs,
  buttonHover: shadows.sm,
  dropdown: shadows.md,
  modal: shadows.xl,
  tooltip: shadows.DEFAULT,
  popover: shadows.lg,
} as const;

/**
 * Glow shadows (theme-aware, uses CSS variables)
 */
export const glowShadows = {
  sm: '0 0 10px var(--shadow-color, rgb(0 0 0 / 0.3))',
  DEFAULT: '0 0 20px var(--shadow-color, rgb(0 0 0 / 0.4))',
  md: '0 0 30px var(--shadow-color, rgb(0 0 0 / 0.4))',
  lg: '0 0 40px var(--shadow-color, rgb(0 0 0 / 0.5))',
} as const;

export type ShadowToken = keyof typeof shadows;
export type SemanticShadowToken = keyof typeof semanticShadows;
export type GlowShadowToken = keyof typeof glowShadows;
