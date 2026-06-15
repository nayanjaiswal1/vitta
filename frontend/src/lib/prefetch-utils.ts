import { queryClient } from '@config/queryClient';
import { queryKeys } from '@/lib/queryKeys';
import {
  transactionsApi,
  accountsApi,
  categoriesApi,
  budgetsApi,
  analyticsApi,
} from '@services/api';
import { dashboardApi } from '@/services/dashboard.api';

/**
 * Prefetch utilities for common data patterns
 * These functions can be used directly or with the usePrefetchQuery hook
 */

/**
 * Prefetch transaction details - useful when hovering over transaction links
 */
export async function prefetchTransaction(transactionId: string) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.transactions.detail(transactionId),
    queryFn: () => transactionsApi.getById(transactionId),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Prefetch account details - useful when hovering over account links
 */
export async function prefetchAccount(accountId: string) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.accounts.detail(accountId),
    queryFn: () => accountsApi.getOne(accountId),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Prefetch account with transactions - useful for account detail pages
 */
export async function prefetchAccountWithTransactions(accountId: string) {
  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.accounts.detail(accountId),
      queryFn: () => accountsApi.getOne(accountId),
      staleTime: 1000 * 60 * 5,
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.transactions.list({ accountId, limit: 20 }),
      queryFn: () => transactionsApi.getAll({ accountId, limit: 20 }),
      staleTime: 1000 * 60 * 2,
    }),
  ]);
}

/**
 * Prefetch categories - useful for transaction forms
 */
export async function prefetchCategories() {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.categories.all,
    queryFn: () => categoriesApi.getAll(),
    staleTime: 1000 * 60 * 15, // 15 minutes - categories rarely change
  });
}

/**
 * Prefetch category tree - useful for category selection components
 */
export async function prefetchCategoryTree() {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.categories.tree(),
    queryFn: () => categoriesApi.getTree(),
    staleTime: 1000 * 60 * 15,
  });
}

/**
 * Prefetch budgets for a specific month
 */
export async function prefetchBudgetsByMonth(year: number, month: number) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.budgetsByMonth.list(year, month),
    queryFn: () => budgetsApi.getBudgetsByMonth(year, month),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Prefetch budget progress
 */
export async function prefetchBudgetProgress(budgetId: string) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.budgetProgress.byBudget(budgetId),
    queryFn: () => budgetsApi.getProgress(budgetId),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Prefetch analytics overview
 */
export async function prefetchAnalyticsOverview(startDate: string, endDate: string) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.analytics.overview(startDate, endDate),
    queryFn: () => analyticsApi.getOverview({ startDate, endDate }),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Prefetch accounts list - useful for dashboard and navigation
 */
export async function prefetchAccounts() {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.accounts.list(),
    queryFn: () => accountsApi.getAll(),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Prefetch dashboard data - aggregates common dashboard queries
 */
export async function prefetchDashboard() {
  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.dashboard.stats(),
      queryFn: () => dashboardApi.getSummary(),
      staleTime: 1000 * 60 * 3,
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.dashboard.recentTransactions(10),
      queryFn: () => transactionsApi.getAll({ limit: 10 }),
      staleTime: 1000 * 60 * 2,
    }),
    prefetchAccounts(),
    prefetchCategories(),
  ]);
}

/**
 * Check if data is already cached and fresh
 */
export function isDataFresh(queryKey: readonly unknown[], maxAgeMs = 1000 * 60 * 5): boolean {
  const state = queryClient.getQueryState(queryKey);
  if (!state || state.status !== 'success') {
    return false;
  }

  const age = Date.now() - state.dataUpdatedAt;
  return age < maxAgeMs;
}

/**
 * Get cached data if available
 */
export function getCachedData<T>(queryKey: readonly unknown[]): T | undefined {
  return queryClient.getQueryData(queryKey);
}
