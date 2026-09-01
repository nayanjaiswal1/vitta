import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Theme, Palette, ThemeContextType } from '@/types/context.types';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const PALETTES: Palette[] = ['trust', 'wealth', 'indigo'];

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = localStorage.getItem('theme') as Theme;
    return stored || 'system';
  });

  const [palette, setPaletteState] = useState<Palette>(() => {
    const stored = localStorage.getItem('palette') as Palette;
    return stored && PALETTES.includes(stored) ? stored : 'trust';
  });

  const [actualTheme, setActualTheme] = useState<'light' | 'dark'>('light');

  const getSystemTheme = (): 'light' | 'dark' => {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  const applyTheme = (newTheme: Theme) => {
    const root = document.documentElement;
    const resolvedTheme = newTheme === 'system' ? getSystemTheme() : newTheme;

    setActualTheme(resolvedTheme);

    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  const applyPalette = (newPalette: Palette) => {
    document.documentElement.setAttribute('data-palette', newPalette);
  };

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme);
  };

  const setPalette = (newPalette: Palette) => {
    setPaletteState(newPalette);
    localStorage.setItem('palette', newPalette);
    applyPalette(newPalette);
  };

  // Apply theme and palette on mount
  useEffect(() => {
    applyTheme(theme);
    applyPalette(palette);
  }, []);

  // Listen for system theme changes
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
    <ThemeContext.Provider value={{ theme, setTheme, actualTheme, palette, setPalette }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
