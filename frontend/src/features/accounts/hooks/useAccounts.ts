/**
 * Accounts data management hook
 * Unified hook for all account CRUD operations
 */

import { useCrud } from '@hooks/useCrud';
import { accountsApi } from '@services/api';
import { AccountWithStatus } from '@/types/account.types';

/**
 * Hook for managing accounts
 * Provides all CRUD operations and state management
 */
export function useAccounts() {
  const result = useCrud<AccountWithStatus>({
    queryKey: 'accounts',
    api: accountsApi,
  });

  // Handle both array and wrapped object response
  const data = Array.isArray(result.data) ? result.data : (result.data as any)?.data || [];

  return {
    ...result,
    data,
  };
}
