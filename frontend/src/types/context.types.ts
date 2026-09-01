/**
 * Context Provider Type Definitions
 * Centralized types for React Context providers and their values
 */

// ==================== Theme Context Types ====================

export type Theme = 'light' | 'dark' | 'system';
export type Palette = 'trust' | 'wealth' | 'indigo';

export interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  actualTheme: 'light' | 'dark';
  palette: Palette;
  setPalette: (palette: Palette) => void;
}

// ==================== Auth Context Types ====================

export interface AuthContextType {
  isAuthenticated: boolean;
  user?: Record<string, unknown>;
  login?: () => void;
  logout?: () => void;
}
