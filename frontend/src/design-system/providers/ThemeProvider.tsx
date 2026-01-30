/**
 * Design System Theme Provider
 *
 * CRITICAL: This provider enforces zero-conditional theming.
 * Themes are applied ONLY via CSS variables, never via conditional logic.
 *
 * Components consuming this provider MUST be theme-agnostic.
 */

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { themes, type ThemeName } from '../themes';
import type { Theme } from '../themes/theme.types';

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  resolvedTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: ThemeName;
}

/**
 * Apply theme colors as CSS variables
 */
function applyThemeToDOM(theme: Theme): void {
  const root = document.documentElement;

  // Apply all color tokens as CSS variables
  Object.entries(theme.colors).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value);
  });
}

/**
 * Get system theme preference
 */
function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Resolve theme name to actual theme
 */
function resolveTheme(themeName: ThemeName): 'light' | 'dark' {
  return themeName === 'system' ? getSystemTheme() : themeName;
}

export function ThemeProvider({ children, defaultTheme = 'system' }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeName>(() => {
    // Get from localStorage or use default
    if (typeof window === 'undefined') return defaultTheme;
    const stored = localStorage.getItem('ds-theme') as ThemeName | null;
    return stored || defaultTheme;
  });

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() => resolveTheme(theme));

  /**
   * Apply theme and update resolved theme
   */
  const applyTheme = (themeName: ThemeName) => {
    const resolved = resolveTheme(themeName);
    const themeObject = themes[resolved];

    setResolvedTheme(resolved);
    applyThemeToDOM(themeObject);

    // NO dark class manipulation - pure token-based theming
    // NO conditional styling - all handled via CSS variables
  };

  /**
   * Set theme and persist
   */
  const setTheme = (newTheme: ThemeName) => {
    setThemeState(newTheme);
    if (typeof window !== 'undefined') {
      localStorage.setItem('ds-theme', newTheme);
    }
    applyTheme(newTheme);
  };

  /**
   * Apply theme on mount
   */
  useEffect(() => {
    applyTheme(theme);
  }, []);

  /**
   * Listen for system theme changes (only when theme is 'system')
   */
  useEffect(() => {
    if (theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      applyTheme('system');
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Hook to access theme context
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
