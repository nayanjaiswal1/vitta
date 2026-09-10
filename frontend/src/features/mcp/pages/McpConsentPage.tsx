import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, ShieldCheck, XCircle, Bot } from 'lucide-react';
import { mcpOAuthApi } from '@services/api';

const SCOPE_LABELS: Record<string, string> = {
  read: 'View your accounts, transactions, budgets, and analytics',
  write: 'Create and update transactions, accounts, budgets, and groups',
};

export default function McpConsentPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'idle' | 'working' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const clientId = searchParams.get('client_id') || '';
  const clientName = searchParams.get('client_name') || 'An AI application';
  const redirectUri = searchParams.get('redirect_uri') || '';
  const codeChallenge = searchParams.get('code_challenge') || '';
  const scope = searchParams.get('scope') || 'read write';
  const state = searchParams.get('state') || '';
  const scopes = scope.split(' ').filter(Boolean);

  const missingParams = !clientId || !redirectUri || !codeChallenge;

  const handleApprove = async () => {
    setStatus('working');
    try {
      const { redirectTo } = await mcpOAuthApi.consent({
        client_id: clientId,
        redirect_uri: redirectUri,
        code_challenge: codeChallenge,
        scope,
        state,
      });
      window.location.href = redirectTo;
    } catch (error: any) {
      setStatus('error');
      setErrorMessage(error?.response?.data?.message || 'Failed to complete the connection');
    }
  };

  const handleDeny = () => {
    if (!redirectUri) return;
    const denied = new URL(redirectUri);
    denied.searchParams.set('error', 'access_denied');
    if (state) denied.searchParams.set('state', state);
    window.location.href = denied.toString();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="w-full max-w-md rounded-lg bg-card p-8 shadow-card-hover">
        {missingParams ? (
          <div className="text-center">
            <XCircle className="mx-auto h-12 w-12 text-destructive" />
            <h2 className="mt-4 text-xl font-semibold text-foreground">
              Invalid connection request
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              This link is missing required parameters. Ask the AI application to restart the
              connection.
            </p>
          </div>
        ) : status === 'error' ? (
          <div className="text-center">
            <XCircle className="mx-auto h-12 w-12 text-destructive" />
            <h2 className="mt-4 text-xl font-semibold text-foreground">Connection failed</h2>
            <p className="mt-2 text-sm text-muted-foreground">{errorMessage}</p>
          </div>
        ) : (
          <>
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Bot className="h-7 w-7 text-primary" />
              </div>
              <h2 className="mt-4 text-xl font-semibold text-foreground">{clientName}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                wants to connect to your FMS account
              </p>
            </div>

            <div className="mt-6 rounded-md border border-border bg-muted/50 p-4">
              <p className="text-sm font-medium text-foreground">
                This will allow {clientName} to:
              </p>
              <ul className="mt-2 space-y-2">
                {scopes.map((s) => (
                  <li key={s} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{SCOPE_LABELS[s] || s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              Sensitive details (full account numbers, IFSC codes, balances) stay masked unless you
              grant admin access separately from Settings &gt; API Tokens. You can revoke this
              connection any time from there too.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={handleDeny}
                disabled={status === 'working'}
                className="flex-1 rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
              >
                Deny
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={status === 'working'}
                className="flex flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {status === 'working' && <Loader2 className="h-4 w-4 animate-spin" />}
                Approve
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
