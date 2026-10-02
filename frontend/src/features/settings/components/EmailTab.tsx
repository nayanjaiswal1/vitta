import { invalidateTransactionData } from '@config/queryClient';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { oauthApi } from '@services/oauth.api';
import { Plus, Mail, RefreshCw, Trash2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import EmailModal from '../../email/components/EmailModal';
import SplitwiseCard from './SplitwiseCard';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { useQueryArray } from '@/hooks/useQueryArray';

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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="h-5 w-5 text-success" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-destructive" />;
      case 'syncing':
        return <RefreshCw className="h-5 w-5 animate-spin text-primary" />;
      default:
        return <AlertCircle className="h-5 w-5 text-warning" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
        return 'text-success';
      case 'error':
        return 'text-destructive';
      case 'syncing':
        return 'text-primary';
      default:
        return 'text-warning';
    }
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div>
        <h3 className="text-lg font-semibold text-foreground">Email Transaction Import</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect your email to automatically import transactions from receipts and confirmations
        </p>
      </div>

      {/* Info Banner */}
      <div className="rounded-lg border border-primary/20 bg-primary/10 p-4">
        <div className="flex gap-3">
          <Mail className="h-6 w-6 flex-shrink-0 text-primary" />
          <div>
            <p className="font-medium text-primary">How Email Import Works</p>
            <ul className="mt-2 space-y-1 text-sm text-primary">
              <li>• Connect your Gmail, Outlook, or Yahoo account</li>
              <li>• We scan your inbox for transaction receipts and confirmations</li>
              <li>• Purchases, bills, and payments are automatically extracted</li>
              <li>• Sync manually or schedule automatic imports</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Connect Email Button */}
      <div className="flex justify-end">
        <Button onClick={() => setIsModalOpen(true)} variant="default">
          <Plus className="h-4 w-4" />
          Connect Email Account
        </Button>
      </div>

      {/* Connected Accounts */}
      {isLoading ? (
        <div className="rounded-lg bg-muted/50 p-12 text-center">
          <p className="text-muted-foreground">Loading email connections...</p>
        </div>
      ) : connections?.length === 0 ? (
        <div className="rounded-lg bg-muted/50 p-12 text-center">
          <Mail className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="mt-4 text-lg font-medium text-foreground">No email accounts connected</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Connect your email to start importing transactions automatically
          </p>
          <Button onClick={() => setIsModalOpen(true)} variant="default" className="mt-4">
            Connect Your First Account
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {connections?.map((connection: any) => (
            <div
              key={connection.id}
              className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:flex-row md:items-center md:justify-between md:p-6"
            >
              <div className="flex items-start gap-3 md:gap-4">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 md:h-12 md:w-12">
                  <Mail className="h-5 w-5 text-primary md:h-6 md:w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-foreground break-all">{connection.email}</p>
                    <span className="text-sm capitalize text-muted-foreground">
                      ({connection.provider})
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {getStatusIcon(connection.status)}
                    <span
                      className={`text-sm font-medium capitalize ${getStatusColor(connection.status)}`}
                    >
                      {connection.status}
                    </span>
                    {connection.lastSyncedAt && (
                      <>
                        <span className="text-muted-foreground hidden sm:inline">•</span>
                        <span className="text-sm text-muted-foreground w-full sm:w-auto">
                          Last synced {new Date(connection.lastSyncedAt).toLocaleString()}
                        </span>
                      </>
                    )}
                  </div>
                  {connection.errorMessage && (
                    <p className="mt-1 text-sm text-destructive break-words">
                      {connection.errorMessage}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-shrink-0">
                <Button
                  onClick={() => handleSync(connection.id)}
                  disabled={connection.status === 'syncing' || syncMutation.isPending}
                  variant="outline"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${connection.status === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  Sync Now
                </Button>
                <Button
                  onClick={() => handleDisconnect(connection.id)}
                  variant="outline"
                  className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  Disconnect
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <EmailModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />

      {/* Splitwise — a separate pull-only sync, not part of the OAuth email connections above */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold text-foreground">Splitwise</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Import your Splitwise groups and expenses as read-only ledger groups.
        </p>
        <div className="mt-4">
          <SplitwiseCard />
        </div>
      </div>
    </div>
  );
}
