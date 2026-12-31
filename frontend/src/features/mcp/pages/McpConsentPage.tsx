import { Button, Checkbox } from '@/design-system';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2, XCircle, Plug } from 'lucide-react';
import { mcpOAuthApi } from '@services/api';
import { useAuthStore } from '@stores/authStore';
import { rememberReturnPath } from '@/features/auth/lib/return-path';

const SCOPE_LABELS: Record<string, string> = {
  read: 'View your accounts, transactions, budgets, and analytics',
  write: 'Create and update transactions, accounts, budgets, and groups',
};

function errorText(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: { error?: { message?: unknown } } } })?.response
    ?.data?.error;
  return typeof data?.message === 'string' ? data.message : fallback;
}

function Centered({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="text-center">
      <XCircle className="mx-auto h-12 w-12 text-destructive" />
      <h2 className="mt-4 text-xl font-semibold text-foreground">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

export default function McpConsentPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isInitialized } = useAuthStore();
  const [status, setStatus] = useState<{ kind: 'idle' | 'working' | 'error'; message?: string }>({
    kind: 'idle',
  });
  const [unchecked, setUnchecked] = useState<string[]>([]);

  const request = {
    client_id: searchParams.get('client_id') || '',
    redirect_uri: searchParams.get('redirect_uri') || '',
    scope: searchParams.get('scope') || '',
    state: searchParams.get('state') || '',
  };
  const codeChallenge = searchParams.get('code_challenge') || '';
  const missingParams = !request.client_id || !request.redirect_uri || !codeChallenge;

  // Signed out: sign in first, then come straight back here with the same request.
  useEffect(() => {
    if (isInitialized && !isAuthenticated) {
      rememberReturnPath(location.pathname + location.search);
      navigate('/login', { replace: true });
    }
  }, [isInitialized, isAuthenticated, location.pathname, location.search, navigate]);

  const details = useQuery({
    queryKey: ['mcp-consent', request.client_id, request.redirect_uri, request.scope],
    queryFn: () =>
      mcpOAuthApi.consentDetails({
        client_id: request.client_id,
        redirect_uri: request.redirect_uri,
        scope: request.scope,
      }),
    enabled: isAuthenticated && !missingParams,
    retry: false,
  });

  const granted = (details.data?.scopes ?? []).filter((s) => !unchecked.includes(s));
  const newScopes = (details.data?.newScopes ?? []).filter((s) => granted.includes(s));

  const toggle = (scope: string, on: boolean) =>
    setUnchecked((prev) => (on ? prev.filter((s) => s !== scope) : [...prev, scope]));

  const handleApprove = async () => {
    setStatus({ kind: 'working' });
    try {
      const { redirectTo } = await mcpOAuthApi.consent({
        ...request,
        code_challenge: codeChallenge,
        granted_scopes: granted,
        confirm_new_scopes: true,
      });
      window.location.href = redirectTo;
    } catch (error) {
      setStatus({ kind: 'error', message: errorText(error, 'Failed to complete the connection') });
    }
  };

  const handleDeny = async () => {
    setStatus({ kind: 'working' });
    try {
      const { redirectTo } = await mcpOAuthApi.deny(request);
      window.location.href = redirectTo;
    } catch (error) {
      setStatus({ kind: 'error', message: errorText(error, 'Failed to send your answer back') });
    }
  };

  const clientName = details.data?.clientName ?? '';

  let body: React.ReactNode;
  if (missingParams) {
    body = (
      <Centered title="Invalid connection request">
        This link is missing required parameters. Ask the AI application to restart the connection.
      </Centered>
    );
  } else if (details.isError) {
    body = (
      <Centered title="Invalid connection request">
        {errorText(details.error, 'This app or its return address is not registered.')}
      </Centered>
    );
  } else if (status.kind === 'error') {
    body = <Centered title="Connection failed">{status.message}</Centered>;
  } else if (!details.data) {
    body = (
      <div className="flex justify-center py-10" role="status" aria-label="Loading">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  } else {
    body = (
      <>
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Plug className="h-7 w-7 text-primary" />
          </div>
          <h2 className="mt-4 break-words text-xl font-semibold text-foreground">{clientName}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            wants to connect to your Vitta account
          </p>
          <p className="mt-1 break-all text-xs text-muted-foreground">
            Returns to {details.data.redirectHost}
          </p>
        </div>

        <fieldset className="mt-6 rounded-md border border-border bg-muted/50 p-4">
          <legend className="px-1 text-sm font-medium text-foreground">
            {details.data.reapproval ? 'Already connected. Allow it to:' : 'Allow it to:'}
          </legend>
          <ul className="mt-1 space-y-3">
            {details.data.scopes.map((s) => (
              <li key={s}>
                <label className="flex cursor-pointer items-start gap-3 text-sm text-muted-foreground">
                  <Checkbox
                    className="mt-0.5"
                    checked={granted.includes(s)}
                    onCheckedChange={(on) => toggle(s, on)}
                    disabled={status.kind === 'working'}
                  />
                  <span>
                    {SCOPE_LABELS[s] || s}
                    {details.data.newScopes.includes(s) && (
                      <span className="ml-1.5 rounded-sm bg-warning/15 px-1 text-xs text-warning">
                        new
                      </span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        {newScopes.length > 0 && (
          <p className="mt-3 text-xs text-warning">
            Approving gives {clientName} more access than it has today.
          </p>
        )}

        <p className="mt-4 text-xs text-muted-foreground">
          Sensitive details (full account numbers, IFSC codes, balances) stay masked unless you
          grant admin access separately from Settings &gt; API Tokens. You can disconnect this app
          any time from there too.
        </p>

        <div className="mt-6 flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleDeny}
            disabled={status.kind === 'working'}
            className="flex-1"
          >
            Deny
          </Button>
          <Button
            type="button"
            onClick={handleApprove}
            disabled={status.kind === 'working' || granted.length === 0}
            className="flex-1"
          >
            {status.kind === 'working' && <Loader2 className="h-4 w-4 animate-spin" />}
            Approve
          </Button>
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted p-4">
      <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-card-hover sm:p-8">{body}</div>
    </div>
  );
}
