import { useState } from 'react';
import { useEmailConnectionsManagement } from '../hooks/useEmailConnections';
import { Plus, Mail, RefreshCw, Trash2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import EmailModal from '../components/EmailModal';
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
        return <XCircle className="h-5 w-5 text-danger" />;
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
        return 'text-danger';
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
          <button
            onClick={handleSyncAll}
            disabled={isSyncing}
            className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
            Sync All Accounts
          </button>
        )}
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-white hover:bg-primary/10"
        >
          <Plus className="h-4 w-4" />
          Connect Email Account
        </button>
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
          <Mail className="mx-auto h-12 w-12 text-muted" />
          <p className="mt-4 text-lg font-medium text-foreground">No email accounts connected</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Connect your email to start importing transactions automatically
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="mt-4 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-white hover:bg-primary/10"
          >
            Connect Your First Account
          </button>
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
                        <span className="text-muted">•</span>
                        <span className="text-sm text-muted-foreground">
                          Last synced {new Date(connection.lastSyncedAt).toLocaleString()}
                        </span>
                      </>
                    )}
                  </div>
                  {connection.errorMessage && (
                    <p className="mt-1 text-sm text-danger">{connection.errorMessage}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleSync(connection.id)}
                  disabled={connection.status === 'syncing' || isSyncing}
                  className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${connection.status === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  Sync Now
                </button>
                <button
                  onClick={() => handleDisconnect(connection.id)}
                  className="flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-danger hover:bg-danger/10"
                >
                  <Trash2 className="h-4 w-4" />
                  Disconnect
                </button>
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
