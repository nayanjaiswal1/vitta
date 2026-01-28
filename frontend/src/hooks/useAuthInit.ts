import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@stores/authStore';
import { authApi } from '@services/api';

/**
 * Hook to initialize authentication state on app mount
 * Attempts to restore user session from httpOnly cookie using React Query
 *
 * Flow:
 * 1. Check if auth state exists in sessionStorage (from previous page loads)
 * 2. Verify session with backend by calling /auth/me
 * 3. Update auth store with fresh user data or clear if session invalid
 */
export const useAuthInit = () => {
  const { setAuth, setUser, setInitialized, isInitialized, isAuthenticated } = useAuthStore();

  // Use React Query to fetch current user
  // This verifies the httpOnly cookie session is still valid
  const { data, error, isLoading, isError } = useQuery({
    queryKey: ['auth', 'currentUser'],
    queryFn: authApi.getCurrentUser,
    retry: false, // Don't retry on 401
    staleTime: 0, // Always fetch fresh data to get updated allowedFeatures
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    refetchOnMount: 'always', // Always verify session on mount and get fresh features
    refetchOnWindowFocus: false, // Don't refetch on every focus
  });

  useEffect(() => {
    // Skip if still loading
    if (isLoading) return;

    // Handle successful user fetch - session is valid
    if (data && !isError) {
      // Handle wrapped API response (data.data.user or data.user)
      const user = data?.data?.user || data?.user || data;

      // Validate that we have a proper user object with required fields
      if (user && user.id && user.email) {
        setAuth(user);
        return;
      } else {
        console.warn('Invalid user data received:', data);
        setInitialized(true);
      }
    }

    // Handle error (no session, 401, etc.) - clear auth state
    if (isError) {
      // Clear the persisted auth state since session is invalid
      setUser(null);
      setInitialized(true);
      console.log('No active session found, clearing persisted auth state');
    }
  }, [data, isError, isLoading]);

  return { isInitialized: isInitialized || (!isLoading && (!!data || isError)) };
};
