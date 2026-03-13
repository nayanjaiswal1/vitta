import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@services/api';
import { queryKeys } from '@/lib/queryKeys';

export function useNetWorth() {
  return useQuery({
    queryKey: queryKeys.dashboard.netWorth(),
    queryFn: () => analyticsApi.getNetWorth(),
    staleTime: 5 * 60 * 1000,
  });
}
