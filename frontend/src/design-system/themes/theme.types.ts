/**
 * Theme Type Definitions
 *
 * Defines the shape of a theme object.
 * All themes MUST implement this exact structure.
 */

export interface ThemeColors {
  // Base
  background: string;
  foreground: string;

  // Primary
  primary: string;
  'primary-foreground': string;
  'primary-hover': string;
  'primary-active': string;

  // Secondary
  secondary: string;
  'secondary-foreground': string;
  'secondary-hover': string;
  'secondary-active': string;

  // Semantic states
  destructive: string;
  'destructive-foreground': string;
  'destructive-hover': string;
  'destructive-active': string;

  success: string;
  'success-foreground': string;
  'success-hover': string;
  'success-active': string;

  warning: string;
  'warning-foreground': string;
  'warning-hover': string;
  'warning-active': string;

  error: string;
  'error-foreground': string;
  'error-hover': string;
  'error-active': string;

  info: string;
  'info-foreground': string;
  'info-hover': string;
  'info-active': string;

  // Surfaces
  card: string;
  'card-foreground': string;
  'card-hover': string;

  popover: string;
  'popover-foreground': string;

  modal: string;
  'modal-foreground': string;
  'modal-overlay': string;

  // Muted/subtle
  muted: string;
  'muted-foreground': string;

  accent: string;
  'accent-foreground': string;
  'accent-hover': string;

  // Borders
  border: string;
  'border-strong': string;
  'border-subtle': string;
  divider: string;

  // Forms
  input: string;
  'input-background': string;
  'input-foreground': string;
  'input-border': string;
  'input-focus': string;
  'input-disabled': string;
  'input-error': string;

  // Special
  ring: string;
  overlay: string;
  shadow: string;
}

export interface Theme {
  name: string;
  colors: ThemeColors;
}

export type ThemeName = 'light' | 'dark' | 'system';
