import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { balanceSnapshotsApi } from '@services/api';
import { toast } from 'react-hot-toast';

export function useBalanceMatrix(year: number, month: number) {
  return useQuery({
    queryKey: ['balance-snapshots', 'monthly', year, month],
    queryFn: () => balanceSnapshotsApi.getMonthlyMatrix(year, month),
    staleTime: 30 * 1000,
  });
}

export function useUpsertSnapshot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      accountId: string;
      date: string;
      balance: number;
      notes?: string;
    }) => balanceSnapshotsApi.upsertSnapshot(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance-snapshots'] });
    },
    onError: () => {
      toast.error('Failed to save balance');
    },
  });
}

export function useCalculateSnapshots() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ year, month }: { year: number; month: number }) =>
      balanceSnapshotsApi.calculateFromTransactions(year, month),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['balance-snapshots'] });
      toast.success(`Calculated ${data?.calculated || 0} balance entries`);
    },
    onError: () => {
      toast.error('Failed to calculate balances');
    },
  });
}
