import { useQuery } from '@tanstack/react-query';
import { transactionsApi } from '@services/api';

export interface UseTransactionByIdParams {
  id: string;
}

export function useTransactionById(id: string) {
  return useQuery({
    // Under 'transactions' so every invalidateQueries(['transactions']) after a write refreshes it.
    queryKey: ['transactions', 'detail', id],
    queryFn: () => transactionsApi.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}
