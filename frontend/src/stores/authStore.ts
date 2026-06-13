import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AuthUser, AuthState } from '@/types/auth.types';

// Persist auth state to sessionStorage for better security
// sessionStorage clears on tab/window close, localStorage persists across sessions
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isInitialized: false,
      setAuth: (user: AuthUser) => set({ user, isAuthenticated: true, isInitialized: true }),
      setUser: (user: AuthUser | null) =>
        set({ user, isAuthenticated: !!user, isInitialized: true }),
      setInitialized: (initialized: boolean) => set({ isInitialized: initialized }),
      logout: () => set({ user: null, isAuthenticated: false, isInitialized: true }),
    }),
    {
      name: 'fms-auth-storage',
      storage: createJSONStorage(() => sessionStorage),
      // Only persist user data and auth status, not initialization state
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      // Skip hydration errors
      skipHydration: false,
      version: 1,
    },
  ),
);
