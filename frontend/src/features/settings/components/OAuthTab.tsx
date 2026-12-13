import { useState, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { API_CONFIG } from '@config/api.config';
import { Chrome, CheckCircle, ExternalLink, Info } from 'lucide-react';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { oauthApi } from '@services/oauth.api';
import { toast } from 'react-hot-toast';
import { Button } from '@/design-system';

export default function OAuthTab() {
  const queryClient = useQueryClient();
  const { data: connections } = useQuery({
    queryKey: ['oauth-connections'],
    queryFn: () => oauthApi.getConnections(),
  });
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [isConnecting, setIsConnecting] = useState(false);
  const popupCheckInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (popupCheckInterval.current) {
        clearInterval(popupCheckInterval.current);
      }
    };
  }, []);

  const handleGoogleLogin = () => {
    const { clientId, redirectUri, scope, authUrl } = API_CONFIG.oauth.google;

    if (!clientId) {
      toast.error(
        'Google OAuth is not configured. Please add VITE_GOOGLE_CLIENT_ID to your environment variables.',
      );
      return;
    }

    setIsConnecting(true);

    // Build OAuth URL
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: scope,
      access_type: 'offline',
      prompt: 'consent',
    });

    const oauthUrl = `${authUrl}?${params.toString()}`;

    // Open OAuth popup
    const width = 500;
    const height = 600;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;

    const popup = window.open(
      oauthUrl,
      'Google OAuth',
      `width=${width},height=${height},left=${left},top=${top}`,
    );

    // Listen for OAuth callback
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;

      if (event.data.type === 'GOOGLE_OAUTH_SUCCESS') {
        clearInterval(popupCheckInterval.current!);
        setIsConnecting(false);
        queryClient.invalidateQueries({ queryKey: ['oauth-connections'] });
        window.removeEventListener('message', handleMessage);
        popup?.close();
      } else if (event.data.type === 'GOOGLE_OAUTH_ERROR') {
        clearInterval(popupCheckInterval.current!);
        setIsConnecting(false);
        toast.error('Failed to connect Google account. Please try again.');
        window.removeEventListener('message', handleMessage);
        popup?.close();
      }
    };

    window.addEventListener('message', handleMessage);

    // Handle popup close - store interval in ref for cleanup
    popupCheckInterval.current = setInterval(() => {
      if (popup?.closed) {
        clearInterval(popupCheckInterval.current!);
        setIsConnecting(false);
        window.removeEventListener('message', handleMessage);
      }
    }, 500);
  };

  const handleDisconnect = async (provider: string) => {
    confirm({
      title: 'Disconnect Account',
      message: `Are you sure you want to disconnect your ${provider} account? You can reconnect it later.`,
      variant: 'warning',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        // Implement disconnect logic
        // await api.delete(`/oauth/${provider}`);
        queryClient.invalidateQueries({ queryKey: ['oauth-connections'] });
      },
    });
  };

  const isGoogleConfigured = Boolean(API_CONFIG.oauth.google.clientId);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground">Connected Accounts</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Link external accounts to your profile (currently for future integrations)
        </p>
      </div>

      {/* Important Notice */}
      <div className="rounded-lg border-2 border-primary/20 bg-primary/10 p-4">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 flex-shrink-0 text-primary mt-0.5" />
          <div>
            <h4 className="font-semibold text-primary">This is NOT for signing in</h4>
            <p className="mt-1 text-sm text-primary">
              This section is for linking external accounts (like Google) to your{' '}
              <strong>existing</strong> Vitta account for future features like Gmail transaction
              import. To log in, use the regular email/password on the login page.
            </p>
          </div>
        </div>
      </div>

      {/* Google OAuth */}
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <Chrome className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <h4 className="font-semibold text-foreground">Google Account</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                Link your Google account to this profile (for future features like Gmail import)
              </p>

              {!isGoogleConfigured && (
                <div className="mt-2 rounded-md bg-warning/10 p-3">
                  <p className="text-sm text-warning">
                    Google OAuth is not configured. Add{' '}
                    <code className="font-mono text-xs">VITE_GOOGLE_CLIENT_ID</code> to your
                    environment variables.
                  </p>
                  <a
                    href="https://console.cloud.google.com/apis/credentials"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-sm text-warning underline"
                  >
                    Get credentials <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}

              {connections?.data?.find((c: any) => c.provider === 'google') ? (
                <div className="mt-2 flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-success" />
                  <span className="text-sm font-medium text-success">Connected</span>
                </div>
              ) : null}
            </div>
          </div>

          <div>
            {connections?.data?.find((c: any) => c.provider === 'google') ? (
              <Button
                onClick={() => handleDisconnect('google')}
                variant="outline"
                className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                Disconnect
              </Button>
            ) : (
              <Button
                onClick={handleGoogleLogin}
                disabled={isConnecting || !isGoogleConfigured}
                variant="default"
              >
                {isConnecting ? 'Connecting...' : 'Connect'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* OAuth Setup Instructions */}
      <div className="rounded-lg bg-primary/10 p-4">
        <h4 className="font-medium text-primary">Setup Instructions</h4>
        <ol className="mt-2 space-y-1 text-sm text-primary">
          <li>1. Create a project in Google Cloud Console</li>
          <li>2. Enable Google+ API</li>
          <li>3. Create OAuth 2.0 credentials</li>
          <li>
            4. Add authorized redirect URI:{' '}
            <code className="rounded bg-primary/10 px-1 font-mono text-xs">
              {API_CONFIG.oauth.google.redirectUri}
            </code>
          </li>
          <li>
            5. Add Client ID to your{' '}
            <code className="rounded bg-primary/10 px-1 font-mono text-xs">.env</code> file
          </li>
        </ol>
      </div>

      {/* Benefits */}
      <div className="rounded-lg bg-card p-6 shadow">
        <h4 className="font-semibold text-foreground">Why Link Accounts?</h4>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>Prepare for future Gmail transaction import feature</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>Securely connect without sharing passwords</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>Easy to disconnect at any time</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
            <span>One-time setup for future integrations</span>
          </li>
        </ul>
      </div>

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </div>
  );
}
