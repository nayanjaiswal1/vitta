/**
 * AccountFiltersPanel - Enterprise filter controls with design system
 */

import { memo } from 'react';
import { X } from 'lucide-react';
import { AccountFilters, ReconciliationStatus } from '../types';
import { AccountType } from '@/types/entities';

interface AccountFiltersPanelProps {
  filters: AccountFilters;
  onFiltersChange: (filters: AccountFilters) => void;
  onClearFilters: () => void;
}

/**
 * Professional filter panel with design system
 *
 * Design system:
 * - Card: rounded-xl, border-border, shadow-card
 * - Labels: 11px/600/gray-700/uppercase/0.5px tracking
 * - Inputs: h-10, border-border, rounded-lg
 * - Grid: 1-2-4 columns responsive
 * - Spacing: 16px gaps (gap-4)
 */
export const AccountFiltersPanel = memo<AccountFiltersPanelProps>(
  ({ filters, onFiltersChange, onClearFilters }) => {
    const hasActiveFilters = !!(
      filters.accountType ||
      filters.reconciliationStatus ||
      filters.minBalance !== undefined ||
      filters.maxBalance !== undefined
    );

    return (
      <div className="bg-card rounded-card shadow-card border border-border p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-[14px] leading-[20px] font-semibold text-foreground">
            Filter Accounts
          </h3>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="flex items-center gap-1.5 h-8 px-3 text-[13px] leading-[18px] font-medium text-error hover:bg-error/10 rounded-button transition-colors"
            >
              <X className="h-4 w-4" strokeWidth={2} />
              <span>Clear All</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Account Type Filter */}
          <div>
            <label className="block text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide mb-2">
              Account Type
            </label>
            <select
              value={filters.accountType}
              onChange={(e) => onFiltersChange({ ...filters, accountType: e.target.value })}
              className="w-full h-10 px-3 text-[14px] leading-[20px] border border-border rounded-input bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            >
              <option value="">All Types</option>
              <option value="bank">Bank</option>
              <option value="card">Card</option>
              <option value="wallet">Wallet</option>
              <option value="cash">Cash</option>
              <option value="investment">Investment</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Reconciliation Status Filter */}
          <div>
            <label className="block text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide mb-2">
              Status
            </label>
            <select
              value={filters.reconciliationStatus}
              onChange={(e) =>
                onFiltersChange({ ...filters, reconciliationStatus: e.target.value })
              }
              className="w-full h-10 px-3 text-[14px] leading-[20px] border border-border rounded-input bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            >
              <option value="">All Statuses</option>
              <option value="reconciled">Reconciled</option>
              <option value="in_progress">In Progress</option>
              <option value="none">Not Reconciled</option>
            </select>
          </div>

          {/* Min Balance Filter */}
          <div>
            <label className="block text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide mb-2">
              Min Balance
            </label>
            <input
              type="number"
              value={filters.minBalance ?? ''}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  minBalance: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="0.00"
              step="0.01"
              className="w-full h-10 px-3 text-[14px] leading-[20px] border border-border rounded-input bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>

          {/* Max Balance Filter */}
          <div>
            <label className="block text-[11px] leading-[16px] font-semibold text-foreground uppercase tracking-wide mb-2">
              Max Balance
            </label>
            <input
              type="number"
              value={filters.maxBalance ?? ''}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  maxBalance: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="10000.00"
              step="0.01"
              className="w-full h-10 px-3 text-[14px] leading-[20px] border border-border rounded-input bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>
        </div>
      </div>
    );
  },
);

AccountFiltersPanel.displayName = 'AccountFiltersPanel';
