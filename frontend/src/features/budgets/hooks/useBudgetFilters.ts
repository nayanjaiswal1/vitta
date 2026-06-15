import { useUrlFilters } from '@hooks/useUrlFilters';
import type { BudgetFilters } from '@/types/budget.types';

export function useBudgetFilters() {
  return useUrlFilters<BudgetFilters>();
}
