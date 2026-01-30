/**
 * AccountsPageHeader - Enterprise page header with design system
 */

import { memo } from 'react';
import { Plus, Search, Filter, LayoutGrid, Table as TableIcon } from 'lucide-react';
import { AccountViewMode } from '../types';
import { UsageLimitBanner } from '@/components/feature-gate';

interface AccountsPageHeaderProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  activeFiltersCount: number;
  viewMode: AccountViewMode;
  onViewModeChange: (mode: AccountViewMode) => void;
  onAddAccount: () => void;
  hasAccounts: boolean;
}

/**
 * Professional page header with design system
 *
 * Design system:
 * - Page title: 30px/600/gray-900 (display-lg)
 * - Breadcrumbs: 13px/400/gray-500
 * - Buttons: h-10 (40px) with 8px border radius
 * - Spacing: 24px vertical, 16px between action groups
 * - Focus rings: 2px with 2px offset
 *
 * NO gradients - solid colors only for enterprise polish
 */
export const AccountsPageHeader = memo<AccountsPageHeaderProps>(
  ({
    searchValue,
    onSearchChange,
    showFilters,
    onToggleFilters,
    activeFiltersCount,
    viewMode,
    onViewModeChange,
    onAddAccount,
    hasAccounts,
  }) => {
    return (
      <div className="space-y-6">
        {/* Usage Limit Banner */}
        <UsageLimitBanner resource="maxAccounts" />

        {/* Main Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          {/* Title & Breadcrumbs */}
          <div>
            <nav className="flex items-center gap-2 text-[13px] leading-[18px] mb-2" aria-label="Breadcrumb">
              <a
                href="/"
                className="text-gray-500 hover:text-gray-700 transition-colors font-normal"
              >
                Home
              </a>
              <span className="text-gray-300">/</span>
              <span className="text-gray-900 font-medium">Accounts</span>
            </nav>
            <h1 className="text-[30px] leading-[38px] font-semibold text-gray-900 tracking-tight">
              Accounts
            </h1>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4 flex-wrap">
            {/* Search */}
            <div className="relative flex-1 lg:flex-initial min-w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" strokeWidth={2} />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search accounts..."
                className="w-full h-10 pl-10 pr-4 text-[14px] leading-[20px] border border-gray-200 rounded-lg bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Filter Toggle */}
            <button
              onClick={onToggleFilters}
              className={`relative h-10 px-4 rounded-lg font-medium text-[14px] leading-[20px] transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                showFilters
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4" strokeWidth={2} />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="ml-1 h-5 px-1.5 bg-white/20 rounded text-[11px] leading-[16px] font-semibold flex items-center justify-center">
                    {activeFiltersCount}
                  </span>
                )}
              </div>
            </button>

            {/* View Mode Toggle (only show if has accounts) */}
            {hasAccounts && (
              <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
                <button
                  onClick={() => onViewModeChange('table')}
                  className={`h-8 px-3 rounded-md transition-all duration-150 flex items-center gap-2 text-[13px] leading-[18px] font-medium ${
                    viewMode === 'table'
                      ? 'bg-white shadow-sm text-gray-900'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  aria-label="Table view"
                  aria-pressed={viewMode === 'table'}
                >
                  <TableIcon className="h-4 w-4" strokeWidth={2} />
                  <span className="hidden sm:inline">Table</span>
                </button>
                <button
                  onClick={() => onViewModeChange('stacked')}
                  className={`h-8 px-3 rounded-md transition-all duration-150 flex items-center gap-2 text-[13px] leading-[18px] font-medium ${
                    viewMode === 'stacked'
                      ? 'bg-white shadow-sm text-gray-900'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  aria-label="Card view"
                  aria-pressed={viewMode === 'stacked'}
                >
                  <LayoutGrid className="h-4 w-4" strokeWidth={2} />
                  <span className="hidden sm:inline">Cards</span>
                </button>
              </div>
            )}

            {/* Add Account Button - PRIMARY ACTION */}
            <button
              onClick={onAddAccount}
              className="h-10 px-5 bg-primary-600 text-white font-medium text-[14px] leading-[20px] rounded-lg hover:bg-primary-700 active:bg-primary-800 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 flex items-center gap-2 shadow-sm"
            >
              <Plus className="h-5 w-5" strokeWidth={2.5} />
              <span>Add Account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
);

AccountsPageHeader.displayName = 'AccountsPageHeader';
