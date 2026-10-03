import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '@services/api';

export const USER_SETTINGS_KEY = ['settings'] as const;

/** The signed-in user's saved settings and preferences (`GET /settings`). */
export function useUserSettings(options?: { refetchOnMount?: 'always' }) {
  return useQuery({ queryKey: USER_SETTINGS_KEY, queryFn: () => settingsApi.get(), ...options });
}

/** Save settings; the response replaces the cached settings so every reader updates at once. */
export function useUpdateUserSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.update,
    onSuccess: (settings) => {
      queryClient.setQueryData(USER_SETTINGS_KEY, settings);
    },
  });
}
