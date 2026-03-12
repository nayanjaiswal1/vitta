import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useAuthStore } from './authStore';

describe('authStore', () => {
  beforeEach(() => {
    // Reset the store state before each test
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isInitialized: false,
    });
  });

  describe('initial state', () => {
    it('should have null user initially', () => {
      const { user } = useAuthStore.getState();
      expect(user).toBeNull();
    });

    it('should not be authenticated initially', () => {
      const { isAuthenticated } = useAuthStore.getState();
      expect(isAuthenticated).toBe(false);
    });

    it('should not be initialized initially', () => {
      const { isInitialized } = useAuthStore.getState();
      expect(isInitialized).toBe(false);
    });
  });

  describe('setUser', () => {
    it('should update user and set isAuthenticated to true when user is provided', () => {
      const mockUser = {
        id: '123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        subscriptionTier: 'free',
      };

      useAuthStore.getState().setUser(mockUser);

      const state = useAuthStore.getState();
      expect(state.user).toEqual(mockUser);
      expect(state.isAuthenticated).toBe(true);
      expect(state.isInitialized).toBe(true);
    });

    it('should set isAuthenticated to false when user is null', () => {
      const mockUser = {
        id: '123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        subscriptionTier: 'free',
      };

      useAuthStore.getState().setUser(mockUser);
      useAuthStore.getState().setUser(null);

      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
      expect(state.isAuthenticated).toBe(false);
    });

    it('should preserve additional user properties', () => {
      const mockUser = {
        id: '123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'admin',
        subscriptionTier: 'premium',
        isDemo: true,
        twoFactorEnabled: true,
      };

      useAuthStore.getState().setUser(mockUser);

      const state = useAuthStore.getState();
      expect(state.user?.isDemo).toBe(true);
      expect(state.user?.twoFactorEnabled).toBe(true);
    });
  });

  describe('setAuth', () => {
    it('should set user and mark as authenticated', () => {
      const mockUser = {
        id: '456',
        email: 'admin@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'admin',
        subscriptionTier: 'enterprise',
      };

      useAuthStore.getState().setAuth(mockUser);

      const state = useAuthStore.getState();
      expect(state.user).toEqual(mockUser);
      expect(state.isAuthenticated).toBe(true);
      expect(state.isInitialized).toBe(true);
    });
  });

  describe('setInitialized', () => {
    it('should update isInitialized state', () => {
      useAuthStore.getState().setInitialized(true);
      expect(useAuthStore.getState().isInitialized).toBe(true);

      useAuthStore.getState().setInitialized(false);
      expect(useAuthStore.getState().isInitialized).toBe(false);
    });
  });

  describe('logout', () => {
    it('should clear user and set isAuthenticated to false', () => {
      // First, set a user
      const mockUser = {
        id: '123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        subscriptionTier: 'free',
      };

      useAuthStore.getState().setUser(mockUser);

      // Then logout
      useAuthStore.getState().logout();

      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isInitialized).toBe(true);
    });

    it('should preserve isInitialized as true after logout', () => {
      // Ensure initialized is false first
      useAuthStore.getState().setInitialized(false);

      useAuthStore.getState().logout();

      const state = useAuthStore.getState();
      expect(state.isInitialized).toBe(true);
    });
  });
});
