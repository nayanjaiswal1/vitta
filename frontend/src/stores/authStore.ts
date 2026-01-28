import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { FeatureFlag } from '@/config/subscription-config';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  subscriptionTier: string;
  isDemo?: boolean;
  twoFactorEnabled?: boolean;
  allowedFeatures?: FeatureFlag[]; // Features allowed based on backend
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  setAuth: (user: User) => void;
  setUser: (user: User | null) => void;
  setInitialized: (initialized: boolean) => void;
  logout: () => void;
}

// Persist auth state to sessionStorage for better security
// sessionStorage clears on tab/window close, localStorage persists across sessions
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isInitialized: false,
      setAuth: (user) => set({ user, isAuthenticated: true, isInitialized: true }),
      setUser: (user) => set({ user, isAuthenticated: !!user, isInitialized: true }),
      setInitialized: (initialized) => set({ isInitialized: initialized }),
      logout: () => set({ user: null, isAuthenticated: false, isInitialized: false }),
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
