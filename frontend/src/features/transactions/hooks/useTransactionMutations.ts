import { useMutation, useQueryClient } from '@tanstack/react-query';
import { transactionsApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { handleMutationError } from '@/utils/error-handler';

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => transactionsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      toast.success('Transaction created successfully');
    },
    onError: (error) => {
      handleMutationError(error, 'Failed to create transaction');
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => transactionsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      toast.success('Transaction updated successfully');
    },
    onError: (error) => {
      handleMutationError(error, 'Failed to update transaction');
    },
  });
}

export function useVerifyTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, version }: { id: string; version?: number }) =>
      transactionsApi.update(id, { reviewRequired: false, status: 'confirmed', version }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Transaction verified');
    },
    onError: (error) => {
      handleMutationError(error, 'Failed to verify transaction');
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => transactionsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      toast.success('Transaction deleted successfully');
    },
    onError: (error) => {
      handleMutationError(error, 'Failed to delete transaction');
    },
  });
}
