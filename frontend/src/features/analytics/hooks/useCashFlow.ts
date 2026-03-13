import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@services/dashboard.api';
import { queryKeys } from '@/lib/queryKeys';

export interface UseCashFlowParams {
  period?: 'week' | 'month' | 'year';
}

export function useCashFlow(params?: UseCashFlowParams) {
  return useQuery({
    queryKey: queryKeys.analytics.cashFlow(params?.period),
    queryFn: () => dashboardApi.getCashFlow(params?.period),
    staleTime: 5 * 60 * 1000,
  });
}
