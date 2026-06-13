import { useState } from 'react';
import { useEmailConnectionsManagement } from '../hooks/useEmailConnections';
import { Plus, Mail, RefreshCw, Trash2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import EmailModal from '../components/EmailModal';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export default function EmailPage() {
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { connections, isLoading, disconnect, sync, syncAll, isDisconnecting, isSyncing } =
    useEmailConnectionsManagement();

  const handleDisconnect = async (id: string) => {
    confirm({
      title: 'Disconnect Email',
      message:
        'Are you sure you want to disconnect this email account? You can reconnect it later.',
      variant: 'warning',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        await disconnect(id);
      },
    });
  };

  const handleSync = async (id?: string) => {
    await sync(id);
  };

  const handleSyncAll = async () => {
    await syncAll();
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
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-foreground">Email Transaction Import</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect your email to automatically import transactions from receipts and confirmations
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3">
        {connections?.length > 0 && (
          <Button
            variant="ghost"
            onClick={handleSyncAll}
            disabled={isSyncing}
            className="border border-primary/20 bg-primary/10 text-primary hover:bg-primary/10"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
            Sync All Accounts
          </Button>
        )}
        <Button
          onClick={() => setIsModalOpen(true)}
          variant="default"
        >
          <Plus className="h-4 w-4" />
          Connect Email Account
        </Button>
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

      {/* Connected Accounts */}
      {isLoading ? (
        <div className="rounded-lg bg-card p-12 text-center shadow">
          <p className="text-muted-foreground">Loading email connections...</p>
        </div>
      ) : connections?.length === 0 ? (
        <div className="rounded-lg bg-card p-12 text-center shadow">
          <Mail className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="mt-4 text-lg font-medium text-foreground">No email accounts connected</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Connect your email to start importing transactions automatically
          </p>
          <Button
            onClick={() => setIsModalOpen(true)}
            variant="default"
            className="mt-4"
          >
            Connect Your First Account
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {connections?.map((connection: any) => (
            <div
              key={connection.id}
              className="flex items-center justify-between rounded-lg bg-card p-6 shadow"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Mail className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-foreground">{connection.email}</p>
                    <span className="text-sm capitalize text-muted-foreground">
                      ({connection.provider})
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    {getStatusIcon(connection.status)}
                    <span
                      className={`text-sm font-medium capitalize ${getStatusColor(connection.status)}`}
                    >
                      {connection.status}
                    </span>
                    {connection.lastSyncedAt && (
                      <>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-sm text-muted-foreground">
                          Last synced {new Date(connection.lastSyncedAt).toLocaleString()}
                        </span>
                      </>
                    )}
                  </div>
                  {connection.errorMessage && (
                    <p className="mt-1 text-sm text-destructive">{connection.errorMessage}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => handleSync(connection.id)}
                  disabled={connection.status === 'syncing' || isSyncing}
                  variant="outline"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${connection.status === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  Sync Now
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => handleDisconnect(connection.id)}
                  className="border border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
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
    </div>
  );
}
