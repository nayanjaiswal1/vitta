/**
 * AccountsPage - Main accounts management page
 * Refactored for enterprise-grade architecture
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAccounts } from '../hooks/useAccounts';
import { useAccountFilters } from '../hooks/useAccountFilters';
import { useAccountStatistics } from '../hooks/useAccountStatistics';
import { useAccountModal } from '../hooks/useAccountModal';
import { useConfirm } from '@hooks/useConfirm';
import { AccountsPageHeader } from '../components/AccountsPageHeader';
import { AccountFiltersPanel } from '../components/AccountFiltersPanel';
import { AccountsContent } from '../components/AccountsContent';
import AccountModal from '../components/AccountModal';
import { ConfirmDialog } from '@components/ui/ConfirmDialog';
import { AccountsStatusBar } from '../components/AccountsStatusBar';
import { AccountFilters, AccountViewMode, AccountWithStatus } from '../types';

/**
 * AccountsPage - Orchestration only
 *
 * Responsibilities:
 * - Coordinate child components
 * - Manage filters and view mode
 * - Handle CRUD operations
 * - Route to detail pages
 *
 * Does NOT:
 * - Render UI directly (delegates to children)
 * - Contain business logic (uses hooks)
 * - Mix concerns (clean separation)
 */
export default function AccountsPage() {
  const navigate = useNavigate();

  // Data fetching
  const {
    data: accounts,
    isLoading,
    error,
    delete: deleteAccount,
    isDeleting,
  } = useAccounts();

  const isError = !!error;

  // Filters
  const [filters, setFilters] = useState<AccountFilters>({
    searchTerm: '',
    accountType: '',
    reconciliationStatus: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  // View mode
  const [viewMode, setViewMode] = useState<AccountViewMode>('table');

  // Filtered data
  const filteredAccounts = useAccountFilters(accounts as AccountWithStatus[], filters);
  const statistics = useAccountStatistics(filteredAccounts);

  // Modal management
  const { modalState, accountData, openCreateModal, openEditModal, closeModal } = useAccountModal();

  // Delete confirmation
  const { confirm, confirmState, closeConfirm } = useConfirm();

  // Action handlers
  const handleView = (accountId: string) => {
    navigate(`/accounts/${accountId}`);
  };

  const handleEdit = (account: AccountWithStatus) => {
    openEditModal(account);
  };

  const handleDelete = (accountId: string, accountName: string) => {
    confirm({
      title: 'Delete Account',
      message: `Are you sure you want to delete "${accountName}"? This will permanently delete all associated transactions. This action cannot be undone.`,
      confirmLabel: 'Delete Account',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteAccount(accountId);
          toast.success('Account deleted successfully');
        } catch (error) {
          toast.error('Failed to delete account');
        }
      },
    });
  };

  const handleReconcile = (account: AccountWithStatus) => {
    navigate(
      `/reconciliation?accountId=${account.id}&accountName=${encodeURIComponent(account.name)}`
    );
  };

  const actions = {
    onView: handleView,
    onEdit: handleEdit,
    onDelete: handleDelete,
    onReconcile: handleReconcile,
  };

  const activeFiltersCount = [filters.accountType, filters.reconciliationStatus].filter(Boolean)
    .length;

  return (
    <div className="max-w-screen-2xl mx-auto space-y-6">
      <AccountsPageHeader
        searchValue={filters.searchTerm}
        onSearchChange={(value) => setFilters((f) => ({ ...f, searchTerm: value }))}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters((v) => !v)}
        activeFiltersCount={activeFiltersCount}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onAddAccount={openCreateModal}
        hasAccounts={filteredAccounts.length > 0}
      />

      {showFilters && (
        <AccountFiltersPanel
          filters={filters}
          onFiltersChange={setFilters}
          onClearFilters={() =>
            setFilters({
              searchTerm: '',
              accountType: '',
              reconciliationStatus: '',
            })
          }
        />
      )}

      <AccountsContent
        accounts={filteredAccounts}
        isLoading={isLoading}
        isError={isError}
        viewMode={viewMode}
        actions={actions}
        onAddAccount={openCreateModal}
      />

      <AccountModal
        account={modalState.mode === 'edit' ? accountData : null}
        isOpen={modalState.mode !== 'closed'}
        onClose={closeModal}
      />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} isLoading={isDeleting} />

      {filteredAccounts.length > 0 && <AccountsStatusBar statistics={statistics} />}
    </div>
  );
}
