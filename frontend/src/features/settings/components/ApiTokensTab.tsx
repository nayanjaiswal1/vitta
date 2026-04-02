import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bot,
  Plus,
  Copy,
  Trash2,
  CheckCircle,
  XCircle,
  RefreshCw,
  Key,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  useApiTokens,
  useTokenStats,
  useCreateToken,
  useDeleteToken,
  useRevokeToken,
  type CreateTokenDto,
} from '../hooks/useApiTokens';
import { useToast } from '@/hooks/use-toast';

export default function ApiTokensTab() {
  const { t } = useTranslation('settings');
  const { toast } = useToast();
  const { data: tokens, isLoading } = useApiTokens();
  const { data: stats } = useTokenStats();
  const createToken = useCreateToken();
  const deleteToken = useDeleteToken();
  const revokeToken = useRevokeToken();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [newToken, setNewToken] = useState<{ name: string; scopes: string[] }>({
    name: '',
    scopes: ['read'],
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [createdToken, setCreatedToken] = useState<string | null>(null);

  const handleCreateToken = async () => {
    try {
      const result = await createToken.mutateAsync({
        name: newToken.name,
        scopes: newToken.scopes,
      });
      setCreatedToken(result.token);
      setNewToken({ name: '', scopes: ['read'] });
      toast({ title: 'Token created successfully' });
    } catch (error) {
      toast({ title: 'Failed to create token', variant: 'destructive' });
    }
  };

  const handleDeleteToken = async (id: string) => {
    try {
      await deleteToken.mutateAsync(id);
      setShowDeleteModal(null);
      toast({ title: 'Token deleted successfully' });
    } catch (error) {
      toast({ title: 'Failed to delete token', variant: 'destructive' });
    }
  };

  const handleRevokeToken = async (id: string) => {
    try {
      await revokeToken.mutateAsync(id);
      toast({ title: 'Token revoked successfully' });
    } catch (error) {
      toast({ title: 'Failed to revoke token', variant: 'destructive' });
    }
  };

  const handleCopyToken = (token: string, id: string) => {
    navigator.clipboard.writeText(token);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleScope = (scope: string) => {
    setNewToken((prev) => ({
      ...prev,
      scopes: prev.scopes.includes(scope)
        ? prev.scopes.filter((s) => s !== scope)
        : [...prev.scopes, scope],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">API Tokens</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create API tokens to use FMS with AI tools and external integrations
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Token
        </Button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg border bg-card p-4">
            <div className="text-2xl font-bold">{stats.total}</div>
            <div className="text-sm text-muted-foreground">Total Tokens</div>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <div className="text-2xl font-bold text-success">{stats.active}</div>
            <div className="text-sm text-muted-foreground">Active</div>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <div className="text-2xl font-bold text-muted-foreground">{stats.expired}</div>
            <div className="text-sm text-muted-foreground">Expired</div>
          </div>
        </div>
      )}

      {/* Info Box */}
      <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-foreground">AI Agent Integration</p>
            <p className="mt-1 text-muted-foreground">
              Use these tokens with OpenClaw, Claude Desktop, or any MCP-compatible AI tool. The
              token should be passed as the{' '}
              <code className="px-1 py-0.5 bg-muted rounded text-xs">x-agent-api-key</code> header.
            </p>
          </div>
        </div>
      </div>

      {/* Tokens List */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : tokens?.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <Bot className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 font-medium text-foreground">No API tokens</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first API token to integrate with AI tools
          </p>
          <Button onClick={() => setShowCreateModal(true)} className="mt-4 gap-2">
            <Plus className="h-4 w-4" />
            Create Token
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {tokens?.map((token) => (
            <div
              key={token.id}
              className="rounded-lg border bg-card p-4 transition-colors hover:bg-card/50"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Key className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">{token.name}</h4>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {token.scopes.map((scope) => (
                        <span
                          key={scope}
                          className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium"
                        >
                          {scope}
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                      {token.lastUsedAt && (
                        <span>Last used: {new Date(token.lastUsedAt).toLocaleDateString()}</span>
                      )}
                      <span>Created: {new Date(token.createdAt).toLocaleDateString()}</span>
                      {token.expiresAt && (
                        <span>Expires: {new Date(token.expiresAt).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {token.isActive ? (
                    <CheckCircle className="h-4 w-4 text-success" />
                  ) : (
                    <XCircle className="h-4 w-4 text-muted-foreground" />
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyToken(token.token, token.id)}
                    className="gap-1"
                  >
                    <Copy className="h-4 w-4" />
                    {copiedId === token.id ? 'Copied!' : 'Copy'}
                  </Button>
                  {token.isActive ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRevokeToken(token.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      Revoke
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowDeleteModal(token.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Token Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create API Token</DialogTitle>
          </DialogHeader>
          {createdToken ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-success/10 border border-success/20 p-4">
                <p className="text-sm font-medium text-success">Token Created!</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Copy this token now. You won't be able to see it again.
                </p>
              </div>
              <div className="flex gap-2">
                <Input value={createdToken} readOnly className="font-mono text-xs" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(createdToken);
                    toast({ title: 'Copied to clipboard' });
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <Button
                onClick={() => {
                  setCreatedToken(null);
                  setShowCreateModal(false);
                }}
                className="w-full"
              >
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Token Name</Label>
                <Input
                  id="name"
                  value={newToken.name}
                  onChange={(e) => setNewToken((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., OpenClaw Agent, Claude Desktop"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Scopes</Label>
                <div className="mt-2 space-y-2">
                  {['read', 'write', 'admin'].map((scope) => (
                    <div
                      key={scope}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="font-medium capitalize">{scope}</p>
                        <p className="text-xs text-muted-foreground">
                          {scope === 'read' &&
                            'View accounts, transactions, budgets, and analytics'}
                          {scope === 'write' &&
                            'Create and update transactions, accounts, and budgets'}
                          {scope === 'admin' && 'Full access including user management'}
                        </p>
                      </div>
                      <Switch
                        checked={newToken.scopes.includes(scope)}
                        onCheckedChange={() => toggleScope(scope)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            {!createdToken && (
              <>
                <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateToken}
                  disabled={!newToken.name || newToken.scopes.length === 0}
                >
                  Create Token
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!showDeleteModal} onOpenChange={() => setShowDeleteModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete API Token</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete this token? This action cannot be undone and any AI
            tools using this token will stop working.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteModal(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => showDeleteModal && handleDeleteToken(showDeleteModal)}
            >
              Delete Token
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
