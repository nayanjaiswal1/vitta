import { api } from './api';
import type { CategoryStat, Bill, Goal, CashFlowData } from '@/types/api.types';

export interface DashboardSummary {
  categoryStats: CategoryStat[];
  bills: Bill[];
  goals: Goal[];
  cashFlow: CashFlowData[];
  summary: {
    totalIncome: number;
    totalExpenses: number;
    netSavings: number;
    savingsRate: number;
  };
}

export const dashboardApi = {
  getCategoryStats: (params?: { startDate?: string; endDate?: string }): Promise<CategoryStat[]> =>
    api.get<CategoryStat[]>('/dashboard/category-stats', { params }) as unknown as Promise<
      CategoryStat[]
    >,

  getBills: (): Promise<Bill[]> =>
    api.get<Bill[]>('/dashboard/bills') as unknown as Promise<Bill[]>,

  getGoals: (): Promise<Goal[]> =>
    api.get<Goal[]>('/dashboard/goals') as unknown as Promise<Goal[]>,

  getCashFlow: (
    period?: 'week' | 'month' | 'year',
    range?: { startDate?: string; endDate?: string },
  ): Promise<CashFlowData[]> =>
    api.get<CashFlowData[]>('/dashboard/cash-flow', {
      params: { period: period || 'month', ...range },
    }) as unknown as Promise<CashFlowData[]>,

  getSummary: (): Promise<DashboardSummary> =>
    api.get<DashboardSummary>('/dashboard/summary') as unknown as Promise<DashboardSummary>,
};
