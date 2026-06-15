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
  return useCrud<AccountWithStatus>({
    queryKey: 'accounts',
    api: accountsApi,
  });
}
