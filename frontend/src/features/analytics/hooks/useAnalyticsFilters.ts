import { useUrlFilters } from '@hooks/useUrlFilters';
import type { AnalyticsFilters } from '@/types/budget.types';

export function useAnalyticsFilters() {
  return useUrlFilters<AnalyticsFilters>();
}
