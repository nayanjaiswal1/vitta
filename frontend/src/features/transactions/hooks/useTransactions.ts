import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCrud } from '@hooks/useCrud';
import { transactionsApi } from '@services/api';
import { queryKeys } from '@/lib/queryKeys';
import { toast } from 'react-hot-toast';
import type { Transaction } from '@/types/entities';
import type { TransactionsFilters } from '@/types/transaction.types';

/**
 * Basic CRUD hook for transactions
 * For simple use cases that only need standard CRUD operations
 */
export function useTransactions(params?: TransactionsFilters) {
  return useCrud<Transaction>({
    queryKey: 'transactions',
    api: transactionsApi,
    queryParams: params as Record<string, unknown>,
    relatedQueryType: 'transaction',
  });
}

/**
 * Comprehensive hook for transaction management with all operations
 * Includes basic CRUD plus special operations like merge, convert, bulk actions
 */
export function useTransactionsManagement(params?: TransactionsFilters) {
  const queryClient = useQueryClient();

  // Fetch transactions with filters
  const transactionsQuery = useQuery({
    queryKey: queryKeys.transactions.list(params),
    queryFn: () => transactionsApi.getAll(params),
    staleTime: 30 * 1000, // 30 seconds
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: transactionsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all });
      toast.success('Transaction deleted successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to delete transaction';
      toast.error(message);
    },
  });

  // Bulk delete mutation
  const bulkDeleteMutation = useMutation({
    mutationFn: transactionsApi.bulkDelete,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all });
      toast.success(`${ids.length} transactions deleted successfully`);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to delete transactions';
      toast.error(message);
    },
  });

  // Unmerge mutation
  const unmergeMutation = useMutation({
    mutationFn: transactionsApi.unmergeTransaction,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.duplicates() });
      toast.success('Transaction unmerged successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to unmerge transaction';
      toast.error(message);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Transaction> }) =>
      transactionsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all });
      toast.success('Transaction updated successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to update transaction';
      toast.error(message);
    },
  });

  // Add attachments mutation
  const addAttachmentMutation = useMutation({
    mutationFn: ({ id, files }: { id: string; files: FileList }) => {
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append('files', file));
      return transactionsApi.addAttachments(id, formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
      toast.success('Attachments added successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to add attachments';
      toast.error(message);
    },
  });

  // Split a transaction with a group or one-to-one participant (whole-amount or itemized).
  // Replaces the old convertToGroupExpense/convertToLendBorrow redirects — see
  // SplitTransactionModal for the UI that collects group/participant + amounts.
  const splitTransactionMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      transactionsApi.splitTransaction(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
      toast.success('Transaction split successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to split transaction');
    },
  });

  // Merge transactions mutation
  const mergeMutation = useMutation({
    mutationFn: ({ primaryId, duplicateIds }: { primaryId: string; duplicateIds: string[] }) =>
      transactionsApi.mergeTransactions(primaryId, duplicateIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.duplicates() });
      toast.success('Transactions merged successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to merge transactions';
      toast.error(message);
    },
  });

  return {
    // Query data
    transactions: transactionsQuery.data,
    isLoading: transactionsQuery.isLoading,
    error: transactionsQuery.error,
    refetch: transactionsQuery.refetch,

    // Mutation functions
    deleteTransaction: deleteMutation.mutate,
    bulkDelete: bulkDeleteMutation.mutate,
    unmerge: unmergeMutation.mutate,
    update: updateMutation.mutate,
    addAttachments: addAttachmentMutation.mutate,
    splitTransaction: splitTransactionMutation.mutate,
    merge: mergeMutation.mutate,

    // Mutation states
    isDeleting: deleteMutation.isPending,
    isBulkDeleting: bulkDeleteMutation.isPending,
    isUnmerging: unmergeMutation.isPending,
    isUpdating: updateMutation.isPending,
    isAddingAttachments: addAttachmentMutation.isPending,
    isSplitting: splitTransactionMutation.isPending,
    isMerging: mergeMutation.isPending,
  };
}
