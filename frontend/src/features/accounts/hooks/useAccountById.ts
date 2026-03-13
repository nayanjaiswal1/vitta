import { useQuery } from '@tanstack/react-query';
import { accountsApi } from '@services/api';

export interface UseAccountByIdParams {
  id: string;
}

export function useAccountById(id: string) {
  return useQuery({
    queryKey: ['account', id],
    queryFn: () => accountsApi.getOne(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}
