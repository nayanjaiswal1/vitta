/**
 * Light Theme
 *
 * Default light mode theme.
 * All color values use HSL format for consistency.
 */

import { Theme } from './theme.types';

export const lightTheme: Theme = {
  name: 'light',
  colors: {
    // Base
    background: '0 0% 100%',           // White
    foreground: '222.2 84% 4.9%',     // Near black

    // Primary (Blue)
    primary: '221.2 83.2% 53.3%',     // Blue 600
    'primary-foreground': '210 40% 98%',
    'primary-hover': '221.2 83.2% 48%',
    'primary-active': '221.2 83.2% 43%',

    // Secondary (Slate)
    secondary: '210 40% 96.1%',       // Slate 100
    'secondary-foreground': '222.2 47.4% 11.2%',
    'secondary-hover': '210 40% 93%',
    'secondary-active': '210 40% 90%',

    // Destructive (Red)
    destructive: '0 84.2% 60.2%',     // Red 500
    'destructive-foreground': '210 40% 98%',
    'destructive-hover': '0 84.2% 55%',
    'destructive-active': '0 84.2% 50%',

    // Success (Green)
    success: '142 76% 36%',           // Green 600
    'success-foreground': '144 61% 95%',
    'success-hover': '142 76% 31%',
    'success-active': '142 76% 26%',

    // Warning (Amber)
    warning: '38 92% 50%',            // Amber 500
    'warning-foreground': '48 96% 89%',
    'warning-hover': '38 92% 45%',
    'warning-active': '38 92% 40%',

    // Error (Red - same as destructive for consistency)
    error: '0 84.2% 60.2%',
    'error-foreground': '210 40% 98%',
    'error-hover': '0 84.2% 55%',
    'error-active': '0 84.2% 50%',

    // Info (Blue - lighter than primary)
    info: '217 91% 60%',
    'info-foreground': '210 40% 98%',
    'info-hover': '217 91% 55%',
    'info-active': '217 91% 50%',

    // Surfaces
    card: '0 0% 100%',
    'card-foreground': '222.2 84% 4.9%',
    'card-hover': '210 40% 98%',

    popover: '0 0% 100%',
    'popover-foreground': '222.2 84% 4.9%',

    modal: '0 0% 100%',
    'modal-foreground': '222.2 84% 4.9%',
    'modal-overlay': '222.2 84% 4.9% / 0.5',

    // Muted/subtle
    muted: '210 40% 96.1%',
    'muted-foreground': '215.4 16.3% 46.9%',

    accent: '210 40% 96.1%',
    'accent-foreground': '222.2 47.4% 11.2%',
    'accent-hover': '210 40% 93%',

    // Borders
    border: '214.3 31.8% 91.4%',
    'border-strong': '214.3 31.8% 80%',
    'border-subtle': '214.3 31.8% 95%',
    divider: '214.3 31.8% 91.4%',

    // Forms
    input: '214.3 31.8% 91.4%',
    'input-background': '0 0% 100%',
    'input-foreground': '222.2 84% 4.9%',
    'input-border': '214.3 31.8% 91.4%',
    'input-focus': '221.2 83.2% 53.3%',
    'input-disabled': '214.3 31.8% 95%',
    'input-error': '0 84.2% 60.2%',

    // Special
    ring: '221.2 83.2% 53.3%',
    overlay: '222.2 84% 4.9% / 0.5',
    shadow: '222.2 84% 4.9%',
  },
};
