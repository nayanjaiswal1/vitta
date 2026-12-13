import { useState } from 'react';
import { Bot, Plus, Copy, Trash2, Key, Ban, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge, Button, Checkbox, Input, Label, Switch, QueryBoundary } from '@/design-system';
import {
  useApiTokens,
  useTokenStats,
  useCreateToken,
  useDeleteToken,
  useRevokeToken,
  useRevokeAllTokens,
  useBulkDeleteTokens,
} from '../hooks/useApiTokens';
import { backendPublicOrigin } from '@/services/api/mcp.api';
import { buildSetupPrompt } from '../lib/mcp-setup-prompt';
import { useToast } from '@/hooks/use-toast';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import { SettingsSection, SettingsListItem } from './SettingsSection';

export default function ApiTokensTab() {
  const { toast } = useToast();
  const { data: tokens, isLoading, isFetching, isError, refetch } = useApiTokens();
  const { data: stats } = useTokenStats();
  const createToken = useCreateToken();
  const deleteToken = useDeleteToken();
  const revokeToken = useRevokeToken();
  const revokeAllTokens = useRevokeAllTokens();
  const bulkDelete = useBulkDeleteTokens();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [picked, setPicked] = useState<string[]>([]);
  // Only ids still in the list count: a refetch may have dropped some.
  const selected = picked.filter((id) => tokens?.some((t) => t.id === id));

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newToken, setNewToken] = useState<{ name: string; scopes: string[] }>({
    name: '',
    scopes: ['read'],
  });
  const [createdToken, setCreatedToken] = useState<string | null>(null);

  const closeCreateModal = () => {
    setCreatedToken(null);
    setShowCreateModal(false);
  };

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

  const handleDeleteToken = (id: string) =>
    confirm({
      title: 'Delete API token',
      message: 'This cannot be undone. AI tools using this token will stop working.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          await deleteToken.mutateAsync(id);
          toast({ title: 'Token deleted' });
        } catch {
          toast({ title: 'Failed to delete token', variant: 'destructive' });
        }
      },
    });

  const handleRevokeToken = async (id: string) => {
    try {
      await revokeToken.mutateAsync(id);
      toast({ title: 'Token revoked successfully' });
    } catch (error) {
      toast({ title: 'Failed to revoke token', variant: 'destructive' });
    }
  };

  const handleRevokeAll = () =>
    confirm({
      title: 'Revoke all tokens',
      message: 'Every connected AI tool will lose access immediately.',
      variant: 'danger',
      confirmLabel: 'Revoke all',
      onConfirm: async () => {
        try {
          const { revoked } = await revokeAllTokens.mutateAsync();
          toast({ title: `Revoked ${revoked} token${revoked === 1 ? '' : 's'}` });
        } catch {
          toast({ title: 'Failed to revoke tokens', variant: 'destructive' });
        }
      },
    });

  const copySetupPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildSetupPrompt(backendPublicOrigin()));
      toast({ title: 'Setup prompt copied', description: 'Paste it into your AI tool.' });
    } catch {
      toast({ title: 'Could not copy to the clipboard', variant: 'destructive' });
    }
  };

  const togglePicked = (id: string, on: boolean) =>
    setPicked((prev) => (on ? [...new Set([...prev, id])] : prev.filter((p) => p !== id)));

  const handleDeleteSelected = () =>
    confirm({
      title: `Delete ${selected.length} token${selected.length === 1 ? '' : 's'}`,
      message: 'This cannot be undone. AI tools and connected apps using them will stop working.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          const { deleted } = await bulkDelete.mutateAsync(selected);
          setPicked([]);
          toast({ title: `Deleted ${deleted} token${deleted === 1 ? '' : 's'}` });
        } catch {
          toast({ title: 'Failed to delete tokens', variant: 'destructive' });
        }
      },
    });

  const toggleScope = (scope: string) => {
    setNewToken((prev) => ({
      ...prev,
      scopes: prev.scopes.includes(scope)
        ? prev.scopes.filter((s) => s !== scope)
        : [...prev.scopes, scope],
    }));
  };

  return (
    <div>
      <SettingsSection
        title="Tokens"
        description={
          <>
            Connect an AI tool with the setup prompt (it signs in with OAuth), or create a token and
            send it as the <code className="rounded bg-muted px-1 text-xs">x-agent-api-key</code>{' '}
            header.
            {stats && ` ${stats.total} total · ${stats.active} active · ${stats.expired} expired.`}
          </>
        }
        flush
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={copySetupPrompt}
              variant="outline"
              size="sm"
              title="Copies a prompt to paste into Claude, ChatGPT, Codex or Cursor"
            >
              <Sparkles className="h-4 w-4" />
              Connect your AI tool
            </Button>
            {selected.length > 0 && (
              <Button onClick={handleDeleteSelected} variant="destructive" size="sm">
                <Trash2 className="h-4 w-4" />
                Delete {selected.length}
              </Button>
            )}
            {(stats?.active ?? 0) > 0 && (
              <Button onClick={handleRevokeAll} variant="outline" size="sm">
                Revoke all
              </Button>
            )}
            <Button onClick={() => setShowCreateModal(true)} size="sm">
              <Plus className="h-4 w-4" />
              Create token
            </Button>
          </div>
        }
      >
        <QueryBoundary
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          data={tokens}
          onRetry={refetch}
          errorTitle="Failed to load API tokens"
          empty={{
            icon: Bot,
            title: 'No API tokens',
            description: 'Create a token to connect an AI tool.',
          }}
        >
          {(list) => (
            <>
              <label className="flex cursor-pointer items-center gap-3 border-b border-border px-4 py-2 text-xs text-muted-foreground">
                <Checkbox
                  aria-label="Select all tokens"
                  checked={selected.length === list.length}
                  ref={(el) => {
                    if (el) el.indeterminate = selected.length > 0 && selected.length < list.length;
                  }}
                  onCheckedChange={(on) => setPicked(on ? list.map((t) => t.id) : [])}
                />
                {selected.length > 0 ? `${selected.length} selected` : 'Select all'}
              </label>
              {list.map((token) => (
                <SettingsListItem key={token.id}>
                  <div
                    className={cn(
                      'flex min-w-0 items-center gap-3',
                      !token.isActive && 'opacity-60',
                    )}
                  >
                    <Checkbox
                      aria-label={`Select ${token.name}`}
                      checked={selected.includes(token.id)}
                      onCheckedChange={(on) => togglePicked(token.id, on)}
                    />
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <Key className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <p className="truncate text-sm font-medium text-foreground">{token.name}</p>
                        {!token.isActive && <Badge variant="muted">Revoked</Badge>}
                        {token.scopes.map((scope) => (
                          <Badge
                            key={scope}
                            variant="muted"
                            className="shrink-0 px-1.5 py-0 text-xs font-normal capitalize"
                          >
                            {scope}
                          </Badge>
                        ))}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {[
                          token.tokenPrefix && `${token.tokenPrefix}…`,
                          `Created ${new Date(token.createdAt).toLocaleDateString()}`,
                          token.lastUsedAt &&
                            `last used ${new Date(token.lastUsedAt).toLocaleDateString()}`,
                          token.expiresAt &&
                            `expires ${new Date(token.expiresAt).toLocaleDateString()}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                    {/* Kept in layout when revoked so every row's buttons line up. */}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Revoke token"
                      title="Revoke"
                      onClick={() => handleRevokeToken(token.id)}
                      className={cn(
                        'h-8 w-8 text-muted-foreground hover:text-destructive',
                        !token.isActive && 'invisible',
                      )}
                    >
                      <Ban className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete token"
                      title="Delete"
                      onClick={() => handleDeleteToken(token.id)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </SettingsListItem>
              ))}
            </>
          )}
        </QueryBoundary>
      </SettingsSection>

      {/* Create Token Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeCreateModal}
        title="Create API token"
        footer={
          createdToken ? (
            <Button size="sm" onClick={closeCreateModal}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={closeCreateModal}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleCreateToken}
                disabled={!newToken.name || newToken.scopes.length === 0 || createToken.isPending}
              >
                Create token
              </Button>
            </>
          )
        }
      >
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
                        {scope === 'read' && 'View accounts, transactions, budgets, and analytics'}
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
      </Modal>

      <ConfirmDialog
        {...confirmState}
        onClose={closeConfirm}
        isLoading={revokeAllTokens.isPending || deleteToken.isPending || bulkDelete.isPending}
      />
    </div>
  );
}
