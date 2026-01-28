import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCrud } from '@hooks/useCrud';
import { transactionsApi } from '@services/api';
import { toast } from 'react-hot-toast';

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  date: string;
  accountId: string;
  categoryId: string;
  tagIds?: string[];
  tags?: Array<{ id: string; name: string; color: string }>;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TransactionsFilters {
  type?: 'income' | 'expense';
  accountId?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  isMerged?: boolean;
}

/**
 * Basic CRUD hook for transactions
 * For simple use cases that only need standard CRUD operations
 */
export function useTransactions(params?: TransactionsFilters) {
  return useCrud<Transaction>({
    queryKey: 'transactions',
    api: transactionsApi,
    queryParams: params,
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
    queryKey: ['transactions', params],
    queryFn: () => transactionsApi.getAll(params),
    staleTime: 30 * 1000, // 30 seconds
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: transactionsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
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
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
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
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['duplicates'] });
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
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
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
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Attachments added successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to add attachments';
      toast.error(message);
    },
  });

  // Convert to group expense mutation
  const convertToGroupExpenseMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.convertToGroupExpense(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success('Converted to group expense successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to convert to group expense';
      toast.error(message);
    },
  });

  // Convert to lend/borrow mutation
  const convertToLendBorrowMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.convertToLendBorrow(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success('Converted to lend/borrow successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to convert to lend/borrow';
      toast.error(message);
    },
  });

  // Merge transactions mutation
  const mergeMutation = useMutation({
    mutationFn: ({ primaryId, duplicateIds }: { primaryId: string; duplicateIds: string[] }) =>
      transactionsApi.mergeTransactions(primaryId, duplicateIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['duplicates'] });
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
    convertToGroupExpense: convertToGroupExpenseMutation.mutate,
    convertToLendBorrow: convertToLendBorrowMutation.mutate,
    merge: mergeMutation.mutate,

    // Mutation states
    isDeleting: deleteMutation.isPending,
    isBulkDeleting: bulkDeleteMutation.isPending,
    isUnmerging: unmergeMutation.isPending,
    isUpdating: updateMutation.isPending,
    isAddingAttachments: addAttachmentMutation.isPending,
    isConverting:
      convertToGroupExpenseMutation.isPending || convertToLendBorrowMutation.isPending,
    isMerging: mergeMutation.isPending,
  };
}
