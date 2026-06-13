/**
 * Authentication and User TypeScript interfaces
 * Consolidated types for auth flow, user management, and user search
 */

import type { FeatureFlag } from '@/types/settings.types';

// ==================== DTOs (Request Types) ====================

export interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface Login2FADto {
  email: string;
  password: string;
  twoFactorCode: string;
}

export interface SetUserOverrideDto {
  featureKey: string;
  isEnabled: boolean;
  reason?: string;
  expiresAt?: string;
}

export interface BatchUserOverrideDto {
  overrides: Record<string, boolean>;
  reason?: string;
}

// ==================== Auth Response Types ====================

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    subscriptionTier: string;
    twoFactorEnabled?: boolean;
  };
}

export interface Requires2FAResponse {
  requires2FA: true;
  message: string;
}

export interface Enable2FAResponse {
  secret: string;
  qrCode: string;
  message: string;
}

export interface Verify2FAResponse {
  message: string;
  backupCodes: string[];
}

export interface PasswordResetResponse {
  message: string;
  resetToken?: string; // Only in development
  resetUrl?: string; // Only in development
}

// ==================== User Types ====================

/**
 * Core user type used throughout the app
 * Unified from authStore and various API responses
 */
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName?: string;
  avatarUrl?: string;
  role: string;
  subscriptionTier: string;
  isDemo?: boolean;
  twoFactorEnabled?: boolean;
  allowedFeatures?: FeatureFlag[];
}

/**
 * Admin user type with subscription details
 */
export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  subscriptionTier: string;
  createdAt: string;
  subscription?: {
    id: string;
    status: string;
    startDate: string;
    endDate: string | null;
    billingCycle: string;
  };
}

/**
 * User API response type
 */
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  avatarUrl?: string;
}

// ==================== Auth State ====================

/**
 * Zustand auth store state
 */
export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  setAuth: (user: AuthUser) => void;
  setUser: (user: AuthUser | null) => void;
  setInitialized: (initialized: boolean) => void;
  logout: () => void;
}

// ==================== User Search Types ====================

export interface UserSearchParams {
  query: string;
  limit?: number;
}

export interface UserSearchResult {
  status: 'EXISTING_FRIEND' | 'USER_EXISTS_NOT_FRIEND' | 'USER_NOT_FOUND_INVITED' | 'USER_INACTIVE';
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    photo?: string;
    isVerified: boolean;
  };
  connection?: {
    id: string;
    type: string;
    status: string;
    since: Date;
  };
  canAddDirectly: boolean;
  requiresInvitation?: boolean;
  canAddAsPlaceholder?: boolean;
  sharedHistory?: {
    totalExpenses: number;
    totalAmount: number;
    lastExpense?: Date;
  };
}

export interface Connection {
  id: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    photo?: string;
  };
  connectionType: string;
  status: string;
  since: Date;
}

export interface ConnectionRequest {
  id: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    photo?: string;
  };
  message?: string;
  type: string;
  createdAt: Date;
}

// ==================== Session Types ====================

export interface DeviceInfo {
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
}

/**
 * Session type unified from useSessions and api.types
 */
export interface Session {
  id: string;
  userId?: string;
  deviceInfo?: DeviceInfo | string;
  ipAddress?: string;
  userAgent?: string;
  location?: string;
  lastActive?: string;
  lastActiveAt?: string;
  expiresAt?: string;
  createdAt: string;
  isActive?: boolean;
  isCurrent?: boolean;
}

// ==================== Feature Flag Types ====================

export interface UserFeatureOverride {
  id: string;
  userId: string;
  featureFlagId: string;
  isEnabled: boolean;
  reason?: string;
  grantedBy?: string;
  expiresAt?: string;
  featureFlag?: FeatureFlag;
  createdAt: string;
  updatedAt: string;
}
