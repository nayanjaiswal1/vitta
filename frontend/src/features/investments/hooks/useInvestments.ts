import { useQuery } from '@tanstack/react-query';
import { investmentsApi, InvestmentsFilters } from '@services/api/investments.api';
import type { Investment } from '@/types';

export function useInvestments(filters?: InvestmentsFilters) {
  return useQuery({
    queryKey: ['investments', filters],
    queryFn: () => investmentsApi.getAll(filters),
  });
}
