/**
 * Client-side account filtering hook
 * TODO: Move to server-side for >100 accounts
 */

import { useMemo } from 'react';
import { AccountWithStatus, AccountFilters } from '@/types/account.types';

/**
 * Filter accounts based on multiple criteria
 * Memoized to prevent unnecessary recalculations
 */
export function useAccountFilters(
  accounts: AccountWithStatus[] | undefined,
  filters: AccountFilters,
): AccountWithStatus[] {
  return useMemo(() => {
    if (!accounts) return [];

    let filtered = accounts;

    // Search filter (name or type)
    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase().trim();
      filtered = filtered.filter(
        (acc) =>
          acc.name.toLowerCase().includes(term) ||
          acc.type.toLowerCase().includes(term) ||
          acc.institutionName?.toLowerCase().includes(term) ||
          acc.accountNumber?.toLowerCase().includes(term),
      );
    }

    // Type filter
    if (filters.accountType) {
      filtered = filtered.filter((acc) => acc.type === filters.accountType);
    }

    // Reconciliation status filter
    if (filters.reconciliationStatus) {
      filtered = filtered.filter(
        (acc) => (acc.reconciliationStatus || 'none') === filters.reconciliationStatus,
      );
    }

    // Balance range filters
    if (filters.minBalance !== undefined) {
      filtered = filtered.filter((acc) => acc.balance >= filters.minBalance!);
    }
    if (filters.maxBalance !== undefined) {
      filtered = filtered.filter((acc) => acc.balance <= filters.maxBalance!);
    }

    return filtered;
  }, [accounts, filters]);
}
