import { useQuery } from '@tanstack/react-query';
import { useCrud, CrudApiWrapped } from '@hooks/useCrud';
import { budgetsApi } from '@services/api';
import { queryKeys } from '@/lib/queryKeys';

export interface Budget {
  id: string;
  name: string;
  amount: number;
  period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  startDate: string;
  endDate: string;
  categoryId?: string;
  alertThreshold?: number;
  description?: string;
  spent?: number;
  remaining?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BudgetFilters {
  year?: number;
  month?: number;
  categoryId?: string;
  [key: string]: unknown;
}

/**
 * Basic CRUD hook for budgets
 * Provides standard CRUD operations using the useCrud pattern
 */
export function useBudgets(params?: BudgetFilters) {
  return useCrud<Budget>({
    queryKey: 'budgets',
    api: budgetsApi as unknown as CrudApiWrapped<Budget>,
    queryParams: params as Record<string, unknown>,
    relatedQueryType: 'budget',
  });
}

/**
 * Hook for fetching budget progress
 * Used to monitor budget spending in real-time
 */
export function useBudgetProgress(budgetId: string) {
  return useQuery({
    queryKey: queryKeys.budgetProgress.byBudget(budgetId),
    queryFn: () => budgetsApi.getProgress(budgetId),
    enabled: !!budgetId,
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
  });
}

/**
 * Hook for fetching budget alerts
 * Monitors budgets that have exceeded their alert threshold
 */
export function useBudgetAlerts() {
  return useQuery({
    queryKey: queryKeys.budgetAlerts.list(),
    queryFn: () => budgetsApi.checkAlerts(),
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
  });
}

/**
 * Hook for fetching monthly budget summaries
 * Provides overview of all budgets for a given year
 */
export function useBudgetMonthlySummaries(year?: number) {
  return useQuery({
    queryKey: queryKeys.monthlySummaries.byYear(year || new Date().getFullYear()),
    queryFn: () => budgetsApi.getMonthlySummaries(year),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook for fetching budgets by month
 * Gets all budgets that are active in a specific month
 */
export function useBudgetsByMonth(year: number, month: number) {
  return useQuery({
    queryKey: queryKeys.budgetsByMonth.list(year, month),
    queryFn: () => budgetsApi.getBudgetsByMonth(year, month),
    enabled: !!year && !!month,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
