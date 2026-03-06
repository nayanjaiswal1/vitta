import { useState, useCallback } from 'react';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { GOOGLE_CONFIG, API_CONFIG } from '../config/oauth';
import api from '../api';

WebBrowser.maybeCompleteAuthSession();

interface GoogleAuthResult {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  accessToken?: string;
  refreshToken?: string;
}

export const useGoogleAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signInWithGoogle = useCallback(async (): Promise<{
    success: boolean;
    message?: string;
  }> => {
    if (!GOOGLE_CONFIG.clientId) {
      setError('Google OAuth is not configured. Please contact support.');
      return { success: false, message: 'Google OAuth not configured' };
    }

    setIsLoading(true);
    setError(null);

    try {
      const state = btoa(
        JSON.stringify({
          timestamp: Date.now(),
          mode: 'signin',
        }),
      );

      const authUrl = new URL(GOOGLE_CONFIG.authUrl);
      authUrl.searchParams.set('client_id', GOOGLE_CONFIG.clientId);
      authUrl.searchParams.set('redirect_uri', GOOGLE_CONFIG.redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', GOOGLE_CONFIG.scopes.join(' '));
      authUrl.searchParams.set('access_type', 'offline');
      authUrl.searchParams.set('state', state);
      authUrl.searchParams.set('prompt', 'consent');

      const result = await AuthSession.startAsync({
        authUrl: authUrl.toString(),
        returnUrl: GOOGLE_CONFIG.redirectUri,
      });

      if (result.type === 'success' && result.params.code) {
        const code = result.params.code;
        const returnedState = result.params.state || '';

        const response = await fetch(`${API_CONFIG.baseUrl}/auth/oauth/google`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code,
            state: returnedState,
            redirectUri: GOOGLE_CONFIG.redirectUri,
          }),
          credentials: 'include',
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || 'Failed to authenticate with Google');
        }

        const data: { user: any; accessToken?: string } = await response.json();

        if (data.accessToken) {
          api.setAuthToken(data.accessToken);
        }

        return { success: true };
      } else if (result.type === 'cancel') {
        return { success: false, message: 'Sign in was cancelled' };
      } else {
        throw new Error('Authentication failed');
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to sign in with Google';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    signInWithGoogle,
    isLoading,
    error,
    clearError,
  };
};
