import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { splitwiseApi } from '@services/api';
import { RefreshCw, Trash2, CheckCircle, XCircle, KeyRound } from 'lucide-react';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

/**
 * Splitwise connection card, next to the email connections list in this tab. Offers two
 * connect paths: the normal OAuth redirect, and a personal API key for Splitwise apps that
 * don't have a redirect_uri configured (some only issue a Consumer Key/Secret + API key).
 */
export default function SplitwiseCard() {
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const { toast } = useToast();
  const [apiKey, setApiKey] = useState('');

  const { data: status, isLoading } = useQuery({
    queryKey: ['splitwise-status'],
    queryFn: () => splitwiseApi.getStatus(),
  });

  const connectMutation = useMutation({
    mutationFn: splitwiseApi.getConnectUrl,
    onSuccess: (data) => {
      window.location.href = data.url;
    },
    onError: (error: any) => {
      toast({
        title: error?.response?.data?.message || 'Failed to start Splitwise connection',
        variant: 'destructive',
      });
    },
  });

  const connectWithKeyMutation = useMutation({
    mutationFn: () => splitwiseApi.connectWithApiKey(apiKey),
    onSuccess: () => {
      setApiKey('');
      queryClient.invalidateQueries({ queryKey: ['splitwise-status'] });
      toast({ title: 'Splitwise connected' });
    },
    onError: (error: any) => {
      toast({
        title: error?.response?.data?.message || 'Invalid Splitwise API key',
        variant: 'destructive',
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: splitwiseApi.disconnect,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['splitwise-status'] });
    },
  });

  const syncMutation = useMutation({
    mutationFn: splitwiseApi.sync,
    onSuccess: () => {
      toast({ title: 'Splitwise sync started' });
      queryClient.invalidateQueries({ queryKey: ['splitwise-status'] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
  });

  const handleDisconnect = () => {
    confirm({
      title: 'Disconnect Splitwise',
      message:
        'Groups and expenses already imported from Splitwise will be kept — you can reconnect any time.',
      variant: 'warning',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        await disconnectMutation.mutateAsync();
      },
    });
  };

  const connected = status?.connected;

  return (
    <div className="rounded-lg border bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-semibold text-foreground">Splitwise</p>
            {connected && status?.isActive && (
              <Badge variant="success">
                <CheckCircle className="h-3 w-3" /> Connected
              </Badge>
            )}
            {connected && !status?.isActive && <Badge variant="muted">Disconnected</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Pull your Splitwise groups and expenses into FMS (read-only for now — edit them in
            Splitwise).
          </p>
          {connected && status?.email && (
            <p className="mt-1 text-sm text-muted-foreground break-all">{status.email}</p>
          )}
          {connected && status?.lastSyncedAt && (
            <p className="text-sm text-muted-foreground">
              Last synced {new Date(status.lastSyncedAt).toLocaleString()}
            </p>
          )}
        </div>

        {connected && status?.isActive ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
              variant="outline"
            >
              <RefreshCw className={`h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
              Sync Now
            </Button>
            <Button
              onClick={handleDisconnect}
              variant="outline"
              className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Disconnect
            </Button>
          </div>
        ) : !isLoading ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Button onClick={() => connectMutation.mutate()} disabled={connectMutation.isPending}>
              Connect
            </Button>
            <div className="flex items-end gap-2">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Splitwise API key"
                className="h-9 w-48 rounded-md border border-input bg-background px-3 text-sm"
              />
              <Button
                onClick={() => connectWithKeyMutation.mutate()}
                disabled={!apiKey.trim() || connectWithKeyMutation.isPending}
                variant="outline"
              >
                <KeyRound className="h-4 w-4" />
                Connect with API key
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {connected && !status?.isActive && (
        <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <XCircle className="h-4 w-4" />
          Reconnect to resume syncing. Previously imported groups and expenses are still here.
        </div>
      )}

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </div>
  );
}
