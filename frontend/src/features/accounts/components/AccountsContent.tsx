/**
 * AccountsContent - State-based content renderer
 */

import { memo } from 'react';
import { AccountWithStatus, AccountActions, AccountViewMode } from '../types';
import { AccountsTable } from './AccountsTable';
import { AccountsEmptyState } from './AccountsEmptyState';
import { AccountsLoadingState } from './AccountsLoadingState';
import { AccountStackedView } from './AccountStackedView';
import { AlertCircle } from 'lucide-react';

interface AccountsContentProps {
  accounts: AccountWithStatus[];
  isLoading: boolean;
  isError: boolean;
  viewMode: AccountViewMode;
  actions: AccountActions;
  onAddAccount: () => void;
}

/**
 * Content renderer with explicit state handling
 *
 * States:
 * - Loading: Skeleton loader
 * - Error: Error message with retry
 * - Empty: Contextual empty state
 * - Success: Table or stacked view
 */
export const AccountsContent = memo<AccountsContentProps>(
  ({ accounts, isLoading, isError, viewMode, actions, onAddAccount }) => {
    // Loading state
    if (isLoading) {
      return <AccountsLoadingState />;
    }

    // Error state
    if (isError) {
      return (
        <div className="bg-card rounded-xl shadow-card border border-red-200 p-16 text-center">
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="h-8 w-8 text-red-600" strokeWidth={1.5} />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">Failed to load accounts</h3>
            <p className="text-sm text-muted-foreground mb-6">
              There was an error loading your accounts. Please try refreshing the page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    // Empty state
    if (accounts.length === 0) {
      return <AccountsEmptyState onAddAccount={onAddAccount} isFiltered={false} />;
    }

    // Success state - render based on view mode
    if (viewMode === 'stacked') {
      return <AccountStackedView accounts={accounts} actions={actions} />;
    }

    return <AccountsTable accounts={accounts} actions={actions} onRowClick={actions.onView} />;
  },
);

AccountsContent.displayName = 'AccountsContent';
