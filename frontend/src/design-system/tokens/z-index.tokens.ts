/**
 * Z-Index Design Tokens
 *
 * All z-index layering values in the design system.
 * Uses a scale to prevent arbitrary z-index values.
 *
 * @usage import { zIndex } from '@/design-system/tokens'
 */

export const zIndex = {
  base: 0,
  raised: 1,
  dropdown: 1000,
  sticky: 1100,
  overlay: 1200,
  modal: 1300,
  popover: 1400,
  tooltip: 1500,
  toast: 1600,
  max: 9999,
} as const;

export type ZIndexToken = keyof typeof zIndex;
