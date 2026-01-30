/**
 * Dark Theme
 *
 * Dark mode theme with carefully calibrated contrast ratios.
 * All color values use HSL format for consistency.
 */

import { Theme } from './theme.types';

export const darkTheme: Theme = {
  name: 'dark',
  colors: {
    // Base
    background: '222.2 84% 4.9%',     // Near black
    foreground: '210 40% 98%',        // Near white

    // Primary (Blue - brighter for dark mode)
    primary: '217.2 91.2% 59.8%',     // Blue 400
    'primary-foreground': '222.2 47.4% 11.2%',
    'primary-hover': '217.2 91.2% 65%',
    'primary-active': '217.2 91.2% 70%',

    // Secondary (Slate - darker)
    secondary: '217.2 32.6% 17.5%',   // Slate 800
    'secondary-foreground': '210 40% 98%',
    'secondary-hover': '217.2 32.6% 20%',
    'secondary-active': '217.2 32.6% 23%',

    // Destructive (Red - muted for dark mode)
    destructive: '0 62.8% 30.6%',     // Red 900
    'destructive-foreground': '210 40% 98%',
    'destructive-hover': '0 62.8% 35%',
    'destructive-active': '0 62.8% 40%',

    // Success (Green - brighter)
    success: '142 71% 45%',           // Green 500
    'success-foreground': '144 61% 95%',
    'success-hover': '142 71% 50%',
    'success-active': '142 71% 55%',

    // Warning (Amber)
    warning: '38 92% 50%',
    'warning-foreground': '48 96% 89%',
    'warning-hover': '38 92% 55%',
    'warning-active': '38 92% 60%',

    // Error (Red - same as destructive)
    error: '0 62.8% 30.6%',
    'error-foreground': '210 40% 98%',
    'error-hover': '0 62.8% 35%',
    'error-active': '0 62.8% 40%',

    // Info (Blue)
    info: '217 91% 60%',
    'info-foreground': '210 40% 98%',
    'info-hover': '217 91% 65%',
    'info-active': '217 91% 70%',

    // Surfaces
    card: '222.2 84% 4.9%',
    'card-foreground': '210 40% 98%',
    'card-hover': '217.2 32.6% 10%',

    popover: '222.2 84% 4.9%',
    'popover-foreground': '210 40% 98%',

    modal: '222.2 84% 4.9%',
    'modal-foreground': '210 40% 98%',
    'modal-overlay': '222.2 84% 4.9% / 0.8',

    // Muted/subtle
    muted: '217.2 32.6% 17.5%',
    'muted-foreground': '215 20.2% 65.1%',

    accent: '217.2 32.6% 17.5%',
    'accent-foreground': '210 40% 98%',
    'accent-hover': '217.2 32.6% 20%',

    // Borders
    border: '217.2 32.6% 17.5%',
    'border-strong': '217.2 32.6% 25%',
    'border-subtle': '217.2 32.6% 12%',
    divider: '217.2 32.6% 17.5%',

    // Forms
    input: '217.2 32.6% 17.5%',
    'input-background': '222.2 84% 4.9%',
    'input-foreground': '210 40% 98%',
    'input-border': '217.2 32.6% 17.5%',
    'input-focus': '217.2 91.2% 59.8%',
    'input-disabled': '217.2 32.6% 12%',
    'input-error': '0 62.8% 30.6%',

    // Special
    ring: '224.3 76.3% 48%',
    overlay: '222.2 84% 4.9% / 0.8',
    shadow: '0 0% 0%',
  },
};
