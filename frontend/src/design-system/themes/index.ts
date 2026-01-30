/**
 * Theme System
 *
 * Central export for all themes.
 *
 * @usage import { lightTheme, darkTheme, themes } from '@/design-system/themes'
 */

export * from './theme.types';
export * from './light.theme';
export * from './dark.theme';

import { lightTheme } from './light.theme';
import { darkTheme } from './dark.theme';
import type { Theme, ThemeName } from './theme.types';

/**
 * Available themes registry
 */
export const themes: Record<Exclude<ThemeName, 'system'>, Theme> = {
  light: lightTheme,
  dark: darkTheme,
} as const;

/**
 * Get theme by name
 */
export function getTheme(name: Exclude<ThemeName, 'system'>): Theme {
  return themes[name];
}
