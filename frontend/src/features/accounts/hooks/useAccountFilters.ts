import { useUrlFilters } from '@hooks/useUrlFilters';

export interface AccountFilters extends Record<string, unknown> {
  type?: 'bank' | 'card' | 'wallet' | 'cash';
  currency?: string;
  search?: string;
  minBalance?: number;
  maxBalance?: number;
}

export function useAccountFilters() {
  return useUrlFilters<AccountFilters>();
}
