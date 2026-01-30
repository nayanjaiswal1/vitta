/**
 * Spacing Design Tokens
 * 8px base grid system for consistent vertical rhythm
 */

export const spacing = {
  0: '0px',
  1: '4px',    // 0.5 × 8px (micro adjustments)
  2: '8px',    // 1 × 8px (tight spacing)
  4: '16px',   // 2 × 8px (default spacing)
  6: '24px',   // 3 × 8px (comfortable spacing)
  8: '32px',   // 4 × 8px (section spacing)
  10: '40px',  // 5 × 8px (large spacing)
  12: '48px',  // 6 × 8px (XL spacing)
  16: '64px',  // 8 × 8px (XXL spacing)
  20: '80px',  // 10 × 8px (huge spacing)
  24: '96px',  // 12 × 8px (massive spacing)
} as const;

/**
 * Component spacing
 * Common spacing patterns for components
 */
export const componentSpacing = {
  // Button padding
  button: {
    sm: 'px-3 py-1.5',      // 12px/6px
    md: 'px-4 py-2',        // 16px/8px
    lg: 'px-5 py-2.5',      // 20px/10px
  },

  // Card padding
  card: {
    sm: 'p-4',              // 16px
    md: 'p-6',              // 24px
    lg: 'p-8',              // 32px
  },

  // Input padding
  input: {
    sm: 'px-3 py-1.5',      // 12px/6px
    md: 'px-3 py-2',        // 12px/8px
    lg: 'px-4 py-2.5',      // 16px/10px
  },

  // Stack spacing (vertical)
  stack: {
    xs: 'space-y-1',        // 4px
    sm: 'space-y-2',        // 8px
    md: 'space-y-4',        // 16px
    lg: 'space-y-6',        // 24px
    xl: 'space-y-8',        // 32px
  },

  // Inline spacing (horizontal)
  inline: {
    xs: 'space-x-1',        // 4px
    sm: 'space-x-2',        // 8px
    md: 'space-x-4',        // 16px
    lg: 'space-x-6',        // 24px
    xl: 'space-x-8',        // 32px
  },

  // Gap spacing (flex/grid)
  gap: {
    xs: 'gap-1',            // 4px
    sm: 'gap-2',            // 8px
    md: 'gap-4',            // 16px
    lg: 'gap-6',            // 24px
    xl: 'gap-8',            // 32px
  },
} as const;

/**
 * Border radius tokens
 * Consistent rounded corners
 */
export const radius = {
  none: '0px',
  sm: '4px',       // Small elements
  md: '6px',       // Default (badges, small buttons)
  lg: '8px',       // Buttons, inputs, cards
  xl: '12px',      // Large cards, icons
  '2xl': '16px',   // Hero cards
  full: '9999px',  // Pills, avatars
} as const;

/**
 * Component sizes
 * Standardized heights for interactive elements
 */
export const sizes = {
  // Button heights
  button: {
    sm: 'h-8',      // 32px
    md: 'h-10',     // 40px
    lg: 'h-11',     // 44px (WCAG AAA touch target)
  },

  // Input heights
  input: {
    sm: 'h-8',      // 32px
    md: 'h-10',     // 40px
    lg: 'h-11',     // 44px
  },

  // Icon sizes
  icon: {
    xs: 'h-3.5 w-3.5',  // 14px (badges)
    sm: 'h-4 w-4',      // 16px (buttons)
    md: 'h-5 w-5',      // 20px (default)
    lg: 'h-6 w-6',      // 24px (large buttons)
    xl: 'h-8 w-8',      // 32px (hero icons)
  },

  // Icon button sizes (touch targets)
  iconButton: {
    sm: 'h-8 w-8',      // 32px
    md: 'h-9 w-9',      // 36px
    lg: 'h-11 w-11',    // 44px (WCAG AAA)
  },
} as const;
