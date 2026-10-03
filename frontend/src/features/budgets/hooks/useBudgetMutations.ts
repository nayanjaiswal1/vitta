import { useMutation, useQueryClient } from '@tanstack/react-query';
import { budgetsApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { handleMutationError } from '@/utils/error-handler';
import { queryKeys } from '@/lib/queryKeys';

export function useCreateBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => budgetsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.budgets.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.budgetAlerts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.monthlySummaries.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.budgetsByMonth.all });
      toast.success('Budget created successfully');
    },
    onError: (error) => {
      handleMutationError(error, 'Failed to create budget');
    },
  });
}

export function useUpdateBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => budgetsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.budgets.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.budgetAlerts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.budgetProgress.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.monthlySummaries.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.budgetsByMonth.all });
      toast.success('Budget updated successfully');
    },
    onError: (error) => {
      handleMutationError(error, 'Failed to update budget');
    },
  });
}

export function useDuplicateBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => budgetsApi.duplicateToNextMonth(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.budgets.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.monthlySummaries.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.budgetsByMonth.all });
      toast.success('Budget copied to next month');
    },
    onError: (error) => {
      handleMutationError(error, 'Failed to duplicate budget');
    },
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => budgetsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.budgets.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.budgetAlerts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.monthlySummaries.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.budgetsByMonth.all });
      toast.success('Budget deleted successfully');
    },
    onError: (error) => {
      handleMutationError(error, 'Failed to delete budget');
    },
  });
}
