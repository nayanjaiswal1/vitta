/**
 * Account statistics calculation hook
 * Computes aggregate metrics for status bar
 */

import { useMemo } from 'react';
import { AccountWithStatus, AccountStatistics } from '@/types/account.types';
import { AccountType } from '@/types/entities';

/**
 * Calculate account statistics from filtered accounts
 * Memoized to prevent recalculation on unrelated renders
 */
export function useAccountStatistics(accounts: AccountWithStatus[]): AccountStatistics {
  return useMemo(() => {
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
    const totalAccounts = accounts.length;

    const accountsByType = accounts.reduce(
      (counts, acc) => {
        counts[acc.type] = (counts[acc.type] || 0) + 1;
        return counts;
      },
      {} as Record<AccountType, number>,
    );

    const reconciledCount = accounts.filter(
      (acc) => acc.reconciliationStatus === 'reconciled',
    ).length;

    const inProgressCount = accounts.filter(
      (acc) => acc.reconciliationStatus === 'in_progress',
    ).length;

    const notReconciledCount = totalAccounts - reconciledCount - inProgressCount;

    return {
      totalBalance,
      totalAccounts,
      accountsByType,
      reconciledCount,
      inProgressCount,
      notReconciledCount,
    };
  }, [accounts]);
}
