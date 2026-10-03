import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@services/api';

export interface UseCategoryStatsParams {
  startDate?: string;
  endDate?: string;
}

export function useCategoryStats(params?: UseCategoryStatsParams, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['category-stats', params],
    queryFn: () => analyticsApi.getCategoryBreakdown(params || {}),
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled,
  });
}
