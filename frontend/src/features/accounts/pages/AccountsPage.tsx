import { useState, useCallback, useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { toast } from 'react-hot-toast';
import { accountsApi } from '@services/api';
import { AccountWithStatus, AccountFilters } from '@/types/account.types';
import { AccountsHeader } from '../components/AccountsHeader';
import { AccountsList } from '../components/AccountsList';
import { AccountsFooter } from '../components/AccountsFooter';
import { AccountFiltersPanel } from '../components/AccountFiltersPanel';
import AccountModal from '../components/AccountModal';
import { useAccountModal } from '../hooks/useAccountModal';
import { AccountStackedView } from '../components/AccountStackedView';
import { useDebounce } from '@/hooks/useDebounce';

const PAGE_SIZE = 50;

interface UIState {
  viewMode: 'list' | 'grid';
  showFilters: boolean;
}

export default function AccountsPage() {
  const navigate = useNavigate();
  const [ui, setUI] = useState<UIState>({ viewMode: 'list', showFilters: false });
  const [filters, setFilters] = useState<AccountFilters>({
    searchTerm: '',
    accountType: '',
    reconciliationStatus: '',
  });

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

  const { modalState, accountData, openCreateModal, openEditModal, closeModal } = useAccountModal();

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

  const handleRowClick = (id: string) => navigate(`/accounts/${id}`);
  const handleExport = () => toast.success('Exporting accounts data...');
  const handleActionView = (id: string) => navigate(`/accounts/${id}`);
  const handleActionEdit = (acc: AccountWithStatus) => openEditModal(acc);
  const handleActionDelete = () => toast('Delete coming soon, view item detail to delete');
  const handleActionReconcile = () => toast('Reconcile coming soon');

  const actions = {
    onView: handleActionView,
    onEdit: handleActionEdit,
    onDelete: handleActionDelete,
    onReconcile: handleActionReconcile,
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
          onAddAccount={openCreateModal}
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
        account={modalState.mode === 'edit' ? accountData : null}
        isOpen={modalState.mode !== 'closed'}
        onClose={closeModal}
      />
    </div>
  );
}
