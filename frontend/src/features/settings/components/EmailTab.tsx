import { invalidateTransactionData } from '@config/queryClient';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { oauthApi } from '@services/oauth.api';
import { Plus, Mail, RefreshCw } from 'lucide-react';
import EmailModal from '../../email/components/EmailModal';
import SplitwiseCard from './SplitwiseCard';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge, Button } from '@/design-system';
import { SettingsSection, SettingsListItem } from './SettingsSection';
import { useQueryArray } from '@/hooks/useQueryArray';

const STATUS_BADGE: Record<string, 'success' | 'destructive' | 'info'> = {
  connected: 'success',
  error: 'destructive',
  syncing: 'info',
};

export default function EmailTab() {
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: connections, isLoading } = useQueryArray({
    queryKey: ['oauth-connections'],
    queryFn: () => oauthApi.getConnections() as unknown as Promise<any[]>,
  });

  const disconnectMutation = useMutation({
    mutationFn: oauthApi.disconnect,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['oauth-connections'] });
    },
  });

  const syncMutation = useMutation({
    mutationFn: oauthApi.sync,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['oauth-connections'] });
      invalidateTransactionData(queryClient);
    },
  });

  const handleDisconnect = async (id: string) => {
    confirm({
      title: 'Disconnect Email',
      message:
        'Are you sure you want to disconnect this email account? You can reconnect it later.',
      variant: 'warning',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        await disconnectMutation.mutateAsync(id);
      },
    });
  };

  const handleSync = async (id: string) => {
    await syncMutation.mutateAsync(id);
  };

  return (
    <div className="space-y-4">
      <SettingsSection
        title="Email import"
        description="Pull transactions from receipts and confirmations in Gmail, Outlook or Yahoo."
        flush
        action={
          <Button onClick={() => setIsModalOpen(true)} size="sm">
            <Plus className="h-4 w-4" />
            Connect email
          </Button>
        }
      >
        {isLoading ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">Loading…</p>
        ) : connections?.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">No email accounts connected.</p>
        ) : (
          connections?.map((connection: any) => (
            <SettingsListItem key={connection.id}>
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-foreground">
                      {connection.email}
                    </p>
                    <Badge
                      variant={STATUS_BADGE[connection.status] ?? 'warning'}
                      className="capitalize"
                    >
                      {connection.status}
                    </Badge>
                  </div>
                  <p className="truncate text-xs capitalize text-muted-foreground">
                    {connection.provider}
                    {connection.lastSyncedAt &&
                      ` · synced ${new Date(connection.lastSyncedAt).toLocaleString()}`}
                  </p>
                  {connection.errorMessage && (
                    <p className="text-xs text-destructive break-words">
                      {connection.errorMessage}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-1">
                <Button
                  onClick={() => handleSync(connection.id)}
                  disabled={connection.status === 'syncing' || syncMutation.isPending}
                  variant="ghost"
                  size="sm"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${connection.status === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  Sync
                </Button>
                <Button
                  onClick={() => handleDisconnect(connection.id)}
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  Disconnect
                </Button>
              </div>
            </SettingsListItem>
          ))
        )}
      </SettingsSection>

      <SettingsSection
        title="Splitwise"
        description="Import Splitwise groups and expenses as read-only ledger groups."
      >
        <SplitwiseCard />
      </SettingsSection>

      <EmailModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </div>
  );
}
