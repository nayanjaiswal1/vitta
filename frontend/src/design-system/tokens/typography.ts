/**
 * Typography Design Tokens
 * Systematic type scale for enterprise applications
 */

export const typography = {
  // Display (Hero/Page titles)
  display: {
    xl: {
      fontSize: '36px',
      lineHeight: '44px',
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    lg: {
      fontSize: '30px',
      lineHeight: '38px',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    md: {
      fontSize: '24px',
      lineHeight: '32px',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
  },

  // Headings
  heading: {
    xl: {
      fontSize: '20px',
      lineHeight: '28px',
      fontWeight: 600,
      letterSpacing: '0',
    },
    lg: {
      fontSize: '18px',
      lineHeight: '28px',
      fontWeight: 600,
      letterSpacing: '0',
    },
    md: {
      fontSize: '16px',
      lineHeight: '24px',
      fontWeight: 600,
      letterSpacing: '0',
    },
    sm: {
      fontSize: '14px',
      lineHeight: '20px',
      fontWeight: 600,
      letterSpacing: '0',
    },
  },

  // Body text
  body: {
    lg: {
      fontSize: '16px',
      lineHeight: '24px',
      fontWeight: 400,
      letterSpacing: '0',
    },
    md: {
      fontSize: '14px',
      lineHeight: '20px',
      fontWeight: 400,
      letterSpacing: '0',
    },
    sm: {
      fontSize: '13px',
      lineHeight: '18px',
      fontWeight: 400,
      letterSpacing: '0',
    },
    xs: {
      fontSize: '12px',
      lineHeight: '16px',
      fontWeight: 400,
      letterSpacing: '0',
    },
  },

  // Labels (Form labels, table headers)
  label: {
    lg: {
      fontSize: '13px',
      lineHeight: '18px',
      fontWeight: 500,
      letterSpacing: '0',
      textTransform: 'none',
    },
    md: {
      fontSize: '12px',
      lineHeight: '16px',
      fontWeight: 500,
      letterSpacing: '0',
      textTransform: 'none',
    },
    sm: {
      fontSize: '11px',
      lineHeight: '16px',
      fontWeight: 600,
      letterSpacing: '0.5px',
      textTransform: 'uppercase',
    },
  },

  // Code/Monospace
  code: {
    md: {
      fontSize: '13px',
      lineHeight: '20px',
      fontWeight: 400,
      fontFamily:
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
    },
    sm: {
      fontSize: '12px',
      lineHeight: '18px',
      fontWeight: 400,
      fontFamily:
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
    },
  },
} as const;

/**
 * Font weights
 * Limit to these values for consistency
 */
export const fontWeights = {
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

/**
 * Tailwind CSS classes for typography
 * Use these in components
 */
export const typographyClasses = {
  // Display
  'display-xl': 'text-[36px] leading-[44px] font-bold tracking-tight',
  'display-lg': 'text-[30px] leading-[38px] font-semibold tracking-tight',
  'display-md': 'text-[24px] leading-[32px] font-semibold tracking-tight',

  // Headings
  'heading-xl': 'text-[20px] leading-[28px] font-semibold',
  'heading-lg': 'text-[18px] leading-[28px] font-semibold',
  'heading-md': 'text-[16px] leading-[24px] font-semibold',
  'heading-sm': 'text-[14px] leading-[20px] font-semibold',

  // Body
  'body-lg': 'text-[16px] leading-[24px] font-normal',
  'body-md': 'text-[14px] leading-[20px] font-normal',
  'body-sm': 'text-[13px] leading-[18px] font-normal',
  'body-xs': 'text-[12px] leading-[16px] font-normal',

  // Labels
  'label-lg': 'text-[13px] leading-[18px] font-medium',
  'label-md': 'text-[12px] leading-[16px] font-medium',
  'label-sm': 'text-[11px] leading-[16px] font-semibold uppercase tracking-wide',

  // Code
  'code-md': 'text-[13px] leading-[20px] font-normal font-mono',
  'code-sm': 'text-[12px] leading-[18px] font-normal font-mono',
} as const;
