import { api, ApiResponse } from './core';
import type { AuthResponse, TwoFactorSetupResponse } from '@/types';

// API functions for authentication
export const authApi = {
  register: (data: any): ApiResponse<AuthResponse> => api.post('/auth/register', data),
  login: (data: any): ApiResponse<AuthResponse> => api.post('/auth/login', data),
  login2FA: (data: any): ApiResponse<AuthResponse> => api.post('/auth/login/2fa', data),
  demoLogin: (): ApiResponse<AuthResponse> => api.post('/auth/demo-login', {}),
  googleOAuth: (code: string, state?: string): ApiResponse<AuthResponse> =>
    api.post('/auth/oauth/google', { code, state }),
  getCurrentUser: (): ApiResponse<{ user: any }> => api.get('/auth/me'),
  refresh: (): ApiResponse<void> => api.post('/auth/refresh', {}),
  logout: (): ApiResponse<void> => api.post('/auth/logout', {}),
  enable2FA: (): ApiResponse<TwoFactorSetupResponse> => api.post('/auth/2fa/enable'),
  verify2FASetup: (code: string): ApiResponse<{ success: boolean; backupCodes: string[] }> =>
    api.post('/auth/2fa/verify-setup', { code }),
  disable2FA: (code: string): ApiResponse<{ success: boolean }> =>
    api.post('/auth/2fa/disable', { code }),
  requestPasswordReset: (email: string): ApiResponse<{ message: string }> =>
    api.post('/auth/password/reset-request', { email }),
  resetPassword: (token: string, newPassword: string): ApiResponse<{ message: string }> =>
    api.post('/auth/password/reset', { token, newPassword }),
};
