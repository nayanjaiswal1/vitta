import { useCrud } from '@hooks/useCrud';
import { accountsApi } from '@services/api';

export interface Account {
  id: string;
  name: string;
  type: 'bank' | 'wallet' | 'cash' | 'card' | 'investment' | 'other';
  balance: number;
  currency: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Hook for managing accounts
 * Provides all CRUD operations and state management for accounts
 */
export function useAccounts() {
  const result = useCrud<Account>({
    queryKey: 'accounts',
    api: accountsApi,
  });

  // Handle both array and wrapped object response
  const data = Array.isArray(result.data)
    ? result.data
    : (result.data as any)?.data || [];

  return {
    ...result,
    data,
  };
}
