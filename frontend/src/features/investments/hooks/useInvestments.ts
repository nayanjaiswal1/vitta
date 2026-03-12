import { useCrud, CrudApiWrapped } from '@hooks/useCrud';
import { investmentsApi } from '@services/api';
import type { Investment } from '@/types';

/**
 * Hook for managing investments
 * Provides all CRUD operations and state management for investments
 */
export function useInvestments() {
  return useCrud<Investment>({
    queryKey: 'investments',
    api: investmentsApi as unknown as CrudApiWrapped<Investment>,
  });
}
