import { useState, useCallback, useEffect } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GOOGLE_CONFIG, API_CONFIG } from '../config/oauth';
import api from '../api';
import useStore from '../store';

WebBrowser.maybeCompleteAuthSession();

export const useGoogleAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setToken = useStore((s) => s.setToken);

  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: GOOGLE_CONFIG.clientId,
    redirectUri: GOOGLE_CONFIG.redirectUri,
    scopes: GOOGLE_CONFIG.scopes,
    extraParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
  });

  useEffect(() => {
    if (response?.type === 'success') {
      handleAuthResponse(response);
    } else if (response?.type === 'cancel') {
      setError('Sign in was cancelled');
    } else if (response?.type === 'error') {
      setError('Authentication failed');
    }
  }, [response]);

  const handleAuthResponse = useCallback(
    async (authResponse: any) => {
      setIsLoading(true);
      setError(null);

      try {
        const code = authResponse.params.code;
        const state = authResponse.params.state || '';

        const backendResponse = await fetch(`${API_CONFIG.baseUrl}/auth/oauth/google`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Return-Tokens': 'true',
          },
          body: JSON.stringify({
            code,
            state,
            redirectUri: GOOGLE_CONFIG.redirectUri,
          }),
        });

        if (!backendResponse.ok) {
          const errorData = await backendResponse.json().catch(() => ({}));
          throw new Error(errorData.message || 'Failed to authenticate with Google');
        }

        const data: { user?: any; accessToken?: string; refreshToken?: string } =
          await backendResponse.json();

        if (data.accessToken) {
          await AsyncStorage.setItem('fms_access_token', data.accessToken);
          if (data.refreshToken) {
            await AsyncStorage.setItem('fms_refresh_token', data.refreshToken);
          }
          api.setAuthToken(data.accessToken);
          setToken(data.accessToken);
        } else if (data.user) {
          await AsyncStorage.setItem('fms_user', JSON.stringify(data.user));
          setToken('google_oauth');
        } else {
          throw new Error('Authentication failed - no user data received');
        }
      } catch (err: any) {
        const errorMessage = err.message || 'Failed to sign in with Google';
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [setToken],
  );

  const signInWithGoogle = useCallback(async () => {
    if (!GOOGLE_CONFIG.clientId) {
      setError('Google OAuth is not configured. Please contact support.');
      return { success: false, message: 'Google OAuth not configured' };
    }

    setError(null);
    setIsLoading(true);

    try {
      const result = await promptAsync();

      if (result.type === 'success') {
        return { success: true };
      } else if (result.type === 'cancel') {
        return { success: false, message: 'Sign in was cancelled' };
      } else {
        return { success: false, message: 'Authentication failed' };
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to sign in with Google';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, [promptAsync]);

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
