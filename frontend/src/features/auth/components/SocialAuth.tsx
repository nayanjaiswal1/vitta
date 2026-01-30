import { API_CONFIG } from '@config/api.config';
import { useState } from 'react';
import { Button, Alert, AlertDescription } from '@/design-system';

interface SocialAuthProps {
  mode: 'signin' | 'signup';
}

export function SocialAuth({ mode }: SocialAuthProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = () => {
    try {
      const { clientId, redirectUri, scope, authUrl } = API_CONFIG.oauth.google;

      // Validate configuration
      if (!clientId || !redirectUri) {
        const errorMsg = 'Google OAuth is not configured. Please contact support.';
        setError(errorMsg);
        console.error('Missing Google OAuth configuration:', {
          hasClientId: !!clientId,
          hasRedirectUri: !!redirectUri,
        });
        return;
      }

      setIsLoading(true);
      setError(null);

      // Enhanced scope including Gmail for email sync features
      const enhancedScope = `${scope} https://www.googleapis.com/auth/gmail.readonly`;

      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: enhancedScope,
        access_type: 'offline',
        prompt: 'consent',
        state: btoa(JSON.stringify({ timestamp: Date.now(), mode })), // CSRF protection
      });

      window.location.href = `${authUrl}?${params.toString()}`;
    } catch (err) {
      const errorMsg = 'Failed to initiate Google login. Please try again.';
      setError(errorMsg);
      setIsLoading(false);
      console.error('Google OAuth initiation failed:', err);
    }
  };

  return (
    <div className="space-y-4 pt-2">
      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-divider" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-background px-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Google button */}
      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleLogin}
        disabled={isLoading}
        className="w-full gap-3"
      >
        {isLoading ? (
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span>Redirecting...</span>
          </div>
        ) : (
          <>
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </>
        )}
      </Button>
    </div>
  );
}
