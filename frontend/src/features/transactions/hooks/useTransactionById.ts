import { useQuery } from '@tanstack/react-query';
import { transactionsApi } from '@services/api';

export interface UseTransactionByIdParams {
  id: string;
}

export function useTransactionById(id: string) {
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: () => transactionsApi.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}
