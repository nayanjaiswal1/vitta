import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@services/api';

export const USER_SETTINGS_KEY = ['settings'] as const;

/** The signed-in user's saved settings and preferences (`GET /settings`). */
export function useUserSettings() {
  return useQuery({ queryKey: USER_SETTINGS_KEY, queryFn: () => settingsApi.get() });
}
