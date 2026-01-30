/**
 * Color Design Tokens
 *
 * All color values in the design system.
 * Uses semantic naming - components consume these tokens, not raw color values.
 *
 * IMPORTANT: These are token DEFINITIONS, not theme-specific values.
 * Actual values are assigned in theme files.
 *
 * @usage import { colorTokens } from '@/design-system/tokens'
 */

/**
 * Semantic color token keys
 * These represent the NAMES of tokens, not their values
 */
export const colorTokens = {
  // Base colors
  background: 'background',
  foreground: 'foreground',

  // Interactive elements
  primary: {
    DEFAULT: 'primary',
    foreground: 'primary-foreground',
    hover: 'primary-hover',
    active: 'primary-active',
  },

  secondary: {
    DEFAULT: 'secondary',
    foreground: 'secondary-foreground',
    hover: 'secondary-hover',
    active: 'secondary-active',
  },

  // Semantic states
  destructive: {
    DEFAULT: 'destructive',
    foreground: 'destructive-foreground',
    hover: 'destructive-hover',
    active: 'destructive-active',
  },

  success: {
    DEFAULT: 'success',
    foreground: 'success-foreground',
    hover: 'success-hover',
    active: 'success-active',
  },

  warning: {
    DEFAULT: 'warning',
    foreground: 'warning-foreground',
    hover: 'warning-hover',
    active: 'warning-active',
  },

  error: {
    DEFAULT: 'error',
    foreground: 'error-foreground',
    hover: 'error-hover',
    active: 'error-active',
  },

  info: {
    DEFAULT: 'info',
    foreground: 'info-foreground',
    hover: 'info-hover',
    active: 'info-active',
  },

  // UI surfaces
  card: {
    DEFAULT: 'card',
    foreground: 'card-foreground',
    hover: 'card-hover',
  },

  popover: {
    DEFAULT: 'popover',
    foreground: 'popover-foreground',
  },

  modal: {
    DEFAULT: 'modal',
    foreground: 'modal-foreground',
    overlay: 'modal-overlay',
  },

  // Muted/subtle
  muted: {
    DEFAULT: 'muted',
    foreground: 'muted-foreground',
  },

  accent: {
    DEFAULT: 'accent',
    foreground: 'accent-foreground',
    hover: 'accent-hover',
  },

  // Borders and dividers
  border: {
    DEFAULT: 'border',
    strong: 'border-strong',
    subtle: 'border-subtle',
  },

  divider: 'divider',

  // Form elements
  input: {
    DEFAULT: 'input',
    background: 'input-background',
    foreground: 'input-foreground',
    border: 'input-border',
    focus: 'input-focus',
    disabled: 'input-disabled',
    error: 'input-error',
  },

  // Focus/ring
  ring: 'ring',

  // Special use cases
  overlay: 'overlay',
  shadow: 'shadow',
} as const;

/**
 * Color scale (for theme authors)
 * Used internally by themes to build color ramps
 */
export const colorScale = {
  50: '50',
  100: '100',
  200: '200',
  300: '300',
  400: '400',
  500: '500',
  600: '600',
  700: '700',
  800: '800',
  900: '900',
  950: '950',
} as const;

/**
 * Opacity tokens
 */
export const opacity = {
  0: '0',
  5: '0.05',
  10: '0.1',
  20: '0.2',
  25: '0.25',
  30: '0.3',
  40: '0.4',
  50: '0.5',
  60: '0.6',
  70: '0.7',
  75: '0.75',
  80: '0.8',
  90: '0.9',
  95: '0.95',
  100: '1',
} as const;

export type ColorToken = typeof colorTokens;
export type ColorScale = keyof typeof colorScale;
export type Opacity = keyof typeof opacity;
