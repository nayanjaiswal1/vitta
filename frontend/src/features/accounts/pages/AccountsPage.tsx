import { useState, useCallback, useMemo, useEffect } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from 'react-hot-toast';
import { accountsApi, exportApi } from '@services/api';
import { AccountWithStatus, AccountFilters } from '@/types/account.types';
import { AccountsHeader } from '../components/AccountsHeader';
import { AccountsList } from '../components/AccountsList';
import { AccountsFooter } from '../components/AccountsFooter';
import { AccountFiltersPanel } from '../components/AccountFiltersPanel';
import AccountModal from '../components/AccountModal';
import { useAccountModal } from '../hooks/useAccountModal';
import { AccountStackedView } from '../components/AccountStackedView';
import { useDebounce } from '@/hooks/useDebounce';
import { StatementSyncModal } from '@features/statement-sync/components/StatementSyncModal';

function getErrorMessage(error: unknown, fallback: string): string {
  const message = (error as any)?.response?.data?.message;
  return typeof message === 'string' ? message : fallback;
}

const PAGE_SIZE = 50;

interface UIState {
  viewMode: 'list' | 'grid';
  showFilters: boolean;
}

export default function AccountsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ id?: string }>();
  const queryClient = useQueryClient();
  const [ui, setUI] = useState<UIState>({ viewMode: 'list', showFilters: false });
  const [filters, setFilters] = useState<AccountFilters>({
    searchTerm: '',
    accountType: '',
    reconciliationStatus: '',
    includeArchived: false,
  });
  const [archiveTarget, setArchiveTarget] = useState<{ id: string; name: string } | null>(null);
  // undefined = closed; null = opened from the header (no account preselected).
  const [syncAccountId, setSyncAccountId] = useState<string | null | undefined>(undefined);

  const debouncedFilters = useDebounce(filters, 300);

  const { data, isLoading, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['accounts', debouncedFilters],
      queryFn: ({ pageParam = 1 }) =>
        accountsApi.getAll({ ...debouncedFilters, page: pageParam as number, limit: PAGE_SIZE }),
      initialPageParam: 1,
      getNextPageParam: (lastPage: any) => {
        const pagination = lastPage?.pagination;
        if (!pagination) return undefined;
        return pagination.hasNextPage ? pagination.page + 1 : undefined;
      },
    });

  const { modalState, accountData, openCreateModal, openEditModalById, closeModal } =
    useAccountModal();

  // URL is the source of truth for the modal: /accounts/new and /accounts/edit/:id open it
  // pre-filled, any other /accounts* path keeps it closed. Actions below navigate; this effect
  // reacts to the resulting URL so deep links and the browser back/forward button behave too.
  useEffect(() => {
    if (location.pathname === '/accounts/new') {
      openCreateModal();
    } else if (location.pathname.startsWith('/accounts/edit/') && params.id) {
      openEditModalById(params.id);
    } else {
      closeModal();
    }
  }, [location.pathname, params.id, openCreateModal, openEditModalById, closeModal]);

  const handleModalClose = useCallback(() => {
    navigate('/accounts');
  }, [navigate]);

  // Flatten all pages into a single accounts array
  const accounts: AccountWithStatus[] = (data?.pages ?? []).flatMap((page: any) => {
    const raw = page?.accounts ?? page;
    return Array.isArray(raw) ? raw : [];
  });

  const firstPage = data?.pages?.[0] as any;
  const apiSummary = firstPage?.summary;

  const { totalBalance, reconciledCount } = useMemo(
    () => ({
      totalBalance: Number(apiSummary?.totalBalance) || 0,
      reconciledCount: accounts.filter((a) => a.reconciliationStatus === 'reconciled').length,
    }),
    [apiSummary, accounts],
  );

  const archiveMutation = useMutation({
    mutationFn: (id: string) => accountsApi.delete(id),
    onSuccess: () => {
      toast.success('Account archived — its transactions are kept, restore it anytime.');
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Failed to archive account')),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) => accountsApi.restore(id),
    onSuccess: () => {
      toast.success('Account restored');
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Failed to restore account')),
  });

  const handleRowClick = (id: string) => navigate(`/accounts/${id}`);
  const handleExport = async () => {
    try {
      const response = await exportApi.exportAccountsCSV();
      const blob = new Blob([response as any], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `accounts_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Accounts exported successfully!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to export accounts'));
    }
  };
  const handleActionView = (id: string) => navigate(`/accounts/${id}`);
  const handleActionEdit = (acc: AccountWithStatus) => navigate(`/accounts/edit/${acc.id}`);
  const handleActionDelete = (id: string, name: string) => setArchiveTarget({ id, name });
  const handleActionRestore = (id: string) => restoreMutation.mutate(id);
  const handleActionSyncStatement = (account: AccountWithStatus) => setSyncAccountId(account.id);

  const actions = {
    onView: handleActionView,
    onEdit: handleActionEdit,
    onDelete: handleActionDelete,
    onRestore: handleActionRestore,
    onSyncStatement: handleActionSyncStatement,
  };

  // Infinite scroll sentinel
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <div className="bg-card rounded-xl border border-border shadow-[0_2px_4px_rgba(0,0,0,0.02)] flex flex-col overflow-hidden">
        <AccountsHeader
          searchQuery={filters.searchTerm}
          onSearchChange={(val) => setFilters((f) => ({ ...f, searchTerm: val }))}
          showFilters={ui.showFilters}
          onToggleFilters={() => setUI((prev) => ({ ...prev, showFilters: !prev.showFilters }))}
          viewMode={ui.viewMode}
          onViewModeChange={(mode) => setUI((prev) => ({ ...prev, viewMode: mode }))}
          onAddAccount={() => navigate('/accounts/new')}
          onSyncStatements={() => setSyncAccountId(null)}
          isFetching={isFetching}
        />

        {ui.showFilters && (
          <div className="p-4 bg-muted/10 border-b border-border">
            <AccountFiltersPanel
              filters={filters}
              onFiltersChange={setFilters}
              onClearFilters={() =>
                setFilters({
                  searchTerm: filters.searchTerm,
                  accountType: '',
                  reconciliationStatus: '',
                  includeArchived: false,
                })
              }
            />
          </div>
        )}

        {ui.viewMode === 'list' ? (
          <AccountsList
            accounts={accounts}
            isLoading={isLoading}
            onRowClick={handleRowClick}
            onLoadMore={handleLoadMore}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            actions={actions}
          />
        ) : (
          <div className="p-6 bg-muted/10/50">
            <AccountStackedView accounts={accounts} actions={actions} />
            {hasNextPage && (
              <div className="flex justify-center mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLoadMore}
                  disabled={isFetchingNextPage}
                  className="text-primary border-primary hover:bg-primary/5"
                >
                  {isFetchingNextPage ? 'Loading...' : 'Load More'}
                </Button>
              </div>
            )}
          </div>
        )}

        <AccountsFooter
          totalAccounts={apiSummary?.totalAccounts ?? accounts.length}
          totalBalance={totalBalance}
          reconciledCount={reconciledCount}
          onExport={handleExport}
        />
      </div>

      <AccountModal
        // Remounts the form once the fetched account data actually arrives, so the fields
        // aren't stuck with react-hook-form's initial (blank) defaultValues from before the
        // fetch resolved — matters most for a direct/deep link into /accounts/edit/:id.
        key={modalState.mode === 'edit' ? `edit-${accountData?.id ?? 'loading'}` : modalState.mode}
        account={modalState.mode === 'edit' ? accountData : null}
        isOpen={modalState.mode !== 'closed'}
        onClose={handleModalClose}
      />

      <StatementSyncModal
        isOpen={syncAccountId !== undefined}
        onClose={() => setSyncAccountId(undefined)}
        defaultAccountId={syncAccountId ?? undefined}
      />

      <ConfirmDialog
        isOpen={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => archiveTarget && archiveMutation.mutateAsync(archiveTarget.id)}
        title="Archive this account?"
        message={`"${archiveTarget?.name}" will be hidden from pickers and can no longer receive new transactions. Its existing transactions and history stay fully intact, and you can restore it anytime.`}
        confirmLabel="Archive"
        variant="warning"
        isLoading={archiveMutation.isPending}
      />
    </div>
  );
}
