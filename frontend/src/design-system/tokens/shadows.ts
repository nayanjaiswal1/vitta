/**
 * Shadow Design Tokens
 * Elevation system for depth and hierarchy
 */

export const shadows = {
  // Elevation levels
  none: 'none',

  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',                    // Subtle cards

  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',  // Raised cards

  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)', // Dropdowns

  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)', // Modals

  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',          // Overlays

  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',          // Inset elements
} as const;

/**
 * Component-specific shadows
 */
export const componentShadows = {
  // Cards
  card: {
    default: shadows.sm,
    hover: shadows.md,
    active: shadows.sm,
  },

  // Buttons
  button: {
    default: 'none',
    hover: shadows.sm,
    active: shadows.none,
  },

  // Dropdown/Menu
  dropdown: shadows.lg,

  // Modal/Dialog
  modal: shadows.xl,

  // Tooltip/Popover
  popover: shadows.md,
} as const;

/**
 * Focus ring shadows
 * For accessibility focus indicators
 */
export const focusRings = {
  default: '0 0 0 3px rgb(59 130 246 / 0.1)',           // Blue
  error: '0 0 0 3px rgb(239 68 68 / 0.1)',              // Red
  success: '0 0 0 3px rgb(34 197 94 / 0.1)',            // Green
} as const;
