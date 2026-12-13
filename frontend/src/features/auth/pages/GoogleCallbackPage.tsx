import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@stores/authStore';
import { authApi } from '@services/api';
import { Loader, AlertCircle, CheckCircle } from 'lucide-react';
import { takeReturnPath } from '../lib/return-path';

interface CallbackError {
  message: string;
  details?: string;
}

interface CallbackState {
  status: 'loading' | 'success' | 'error';
  error: CallbackError | null;
}

export default function GoogleCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth, logout } = useAuthStore();
  const [state, setState] = useState<CallbackState>({
    status: 'loading',
    error: null,
  });

  const handleError = useCallback(
    (errorMessage: string, details?: string) => {
      console.error('Google OAuth callback error:', { message: errorMessage, details });
      setState({
        status: 'error',
        error: { message: errorMessage, details },
      });

      // Clear any partial auth state
      logout();

      // Redirect to login after delay
      setTimeout(() => navigate('/login', { replace: true }), 4000);
    },
    [navigate, logout],
  );

  const handleSuccess = useCallback(() => {
    setState((prev) => ({ ...prev, status: 'success' }));
    setTimeout(() => navigate(takeReturnPath(), { replace: true }), 1500);
  }, [navigate]);

  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        // Check for OAuth provider errors
        const oauthError = searchParams.get('error');
        if (oauthError) {
          const errorDescription = searchParams.get('error_description') || 'Authorization denied';
          handleError('Google authorization failed', errorDescription);
          return;
        }

        // Check if backend already handled the OAuth (success/error params)
        const success = searchParams.get('success');
        const backendError = searchParams.get('error');

        if (success === 'true') {
          // Backend already handled OAuth and set cookies
          handleSuccess();
          return;
        }

        if (backendError) {
          handleError(backendError);
          return;
        }

        // Handle OAuth code ourselves
        const code = searchParams.get('code');

        if (!code) {
          handleError('Missing authorization code', 'No code received from Google');
          return;
        }

        // Validate state parameter (CSRF protection)
        const state = searchParams.get('state');
        if (state) {
          try {
            const stateData = JSON.parse(atob(state));
            // Optional: Validate timestamp to prevent replay attacks
            if (stateData.timestamp) {
              const stateAge = Date.now() - stateData.timestamp;
              const MAX_STATE_AGE = 10 * 60 * 1000; // 10 minutes

              if (stateAge > MAX_STATE_AGE) {
                handleError('Session expired', 'Please try logging in again');
                return;
              }
            }
          } catch (stateError) {
            console.error('Invalid state parameter:', stateError);
            handleError('Invalid request', 'Security validation failed');
            return;
          }
        }

        // Call backend API to exchange code for tokens
        const response = await authApi.googleOAuth(code, state || undefined);
        const user = (response as any)?.data?.user || response?.user;

        if (!user || !user.id) {
          throw new Error('Invalid user data received from server');
        }

        // Tokens are stored in httpOnly cookies by the backend
        setAuth(user);
        handleSuccess();
      } catch (err: any) {
        // Extract error message, ensuring it's always a string
        let errorMessage = 'Failed to authenticate with Google';

        if (err.response?.data) {
          const data = err.response.data;
          // Handle various error response formats
          if (typeof data === 'string') {
            errorMessage = data;
          } else if (data.message) {
            errorMessage = String(data.message);
          } else if (data.error) {
            errorMessage = String(data.error);
          }
        } else if (err.message) {
          errorMessage = String(err.message);
        }

        const errorDetails = err.response?.status
          ? `Server returned status ${err.response.status}`
          : undefined;

        handleError(errorMessage, errorDetails);
      }
    };

    handleGoogleCallback();
  }, [searchParams, setAuth, handleError, handleSuccess]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center max-w-md w-full">
        {state.status === 'error' && state.error ? (
          <div className="rounded-xl bg-destructive/10 border border-destructive/30 p-8 shadow-card-hover">
            <AlertCircle className="mx-auto h-16 w-16 text-destructive" />
            <h2 className="mt-6 text-xl font-semibold text-destructive">Authentication Failed</h2>
            <p className="mt-3 text-sm text-destructive font-medium">{state.error.message}</p>
            {state.error.details && (
              <p className="mt-2 text-xs text-destructive">{state.error.details}</p>
            )}
            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-destructive">
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-destructive/10" />
              <span>Redirecting to login page...</span>
            </div>
          </div>
        ) : state.status === 'success' ? (
          <div className="rounded-xl bg-success/10 border border-success/30 p-8 shadow-card-hover">
            <CheckCircle className="mx-auto h-16 w-16 text-success" />
            <h2 className="mt-6 text-xl font-semibold text-success">Authentication Successful</h2>
            <p className="mt-3 text-sm text-success">Welcome! Redirecting to dashboard...</p>
          </div>
        ) : (
          <div className="rounded-xl bg-card border border-border p-8 shadow-card-hover">
            <Loader className="mx-auto h-16 w-16 animate-spin text-primary" />
            <h2 className="mt-6 text-xl font-semibold text-foreground">
              Completing Google Sign In
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Please wait while we securely verify your account
            </p>
            <div className="mt-6 flex items-center justify-center gap-2">
              <div className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
              <div className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
              <div className="h-2 w-2 animate-bounce rounded-full bg-primary" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
