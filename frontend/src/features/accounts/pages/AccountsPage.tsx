import { useState, useEffect, useCallback } from 'react';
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

export default function AccountsPage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [showFilters, setShowFilters] = useState(false);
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
  const totalBalance = Number(apiSummary?.totalBalance) || 0;
  const reconciledCount = accounts.filter((a) => a.reconciliationStatus === 'reconciled').length;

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
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((prev) => !prev)}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onAddAccount={openCreateModal}
          isFetching={isFetching}
        />

        {showFilters && (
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

        {viewMode === 'list' ? (
          <AccountsList
            accounts={accounts}
            isLoading={isLoading}
            onRowClick={handleRowClick}
            onLoadMore={handleLoadMore}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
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
