import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reconciliationApi } from '@services/api';
import { queryKeys } from '@/lib/queryKeys';

export function useReconciliationHistory(accountId: string) {
  return useQuery({
    queryKey: queryKeys.reconciliation.history(accountId),
    queryFn: () => reconciliationApi.getHistory(accountId),
    enabled: !!accountId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useReconciliation(reconciliationId: string) {
  return useQuery({
    queryKey: queryKeys.reconciliation.detail(reconciliationId),
    queryFn: () => reconciliationApi.getReconciliation(reconciliationId),
    enabled: !!reconciliationId,
    staleTime: 30 * 1000,
  });
}

export function useReconciliationMutations() {
  const queryClient = useQueryClient();

  const startReconciliationMutation = useMutation({
    mutationFn: (data: any) => reconciliationApi.startReconciliation(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
    },
  });

  const uploadStatementMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      reconciliationApi.uploadStatement(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
    },
  });

  const matchTransactionMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      reconciliationApi.matchTransaction(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
    },
  });

  const unmatchTransactionMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      reconciliationApi.unmatchTransaction(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
    },
  });

  const completeReconciliationMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      reconciliationApi.completeReconciliation(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
    },
  });

  const cancelReconciliationMutation = useMutation({
    mutationFn: (id: string) => reconciliationApi.cancelReconciliation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
    },
  });

  const adjustBalanceMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      reconciliationApi.adjustBalance(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
    },
  });

  return {
    startReconciliation: startReconciliationMutation.mutate,
    uploadStatement: uploadStatementMutation.mutate,
    matchTransaction: matchTransactionMutation.mutate,
    unmatchTransaction: unmatchTransactionMutation.mutate,
    completeReconciliation: completeReconciliationMutation.mutate,
    cancelReconciliation: cancelReconciliationMutation.mutate,
    adjustBalance: adjustBalanceMutation.mutate,
    isStarting: startReconciliationMutation.isPending,
    isUploading: uploadStatementMutation.isPending,
    isMatching: matchTransactionMutation.isPending,
    isUnmatching: unmatchTransactionMutation.isPending,
    isCompleting: completeReconciliationMutation.isPending,
    isCancelling: cancelReconciliationMutation.isPending,
    isAdjusting: adjustBalanceMutation.isPending,
  };
}
