import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@services/dashboard.api';
import { queryKeys } from '@/lib/queryKeys';

export interface UseCashFlowParams {
  period?: 'week' | 'month' | 'year';
  startDate?: string;
  endDate?: string;
}

export function useCashFlow(params?: UseCashFlowParams, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...queryKeys.analytics.cashFlow(params?.period), params?.startDate, params?.endDate],
    queryFn: () =>
      dashboardApi.getCashFlow(params?.period, {
        startDate: params?.startDate,
        endDate: params?.endDate,
      }),
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled,
  });
}
