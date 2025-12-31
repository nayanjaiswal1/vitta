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
  getCategoryStats: (params?: { startDate?: string; endDate?: string }) =>
    api.get<CategoryStat[]>('/dashboard/category-stats', { params }),

  getBills: () => api.get<Bill[]>('/dashboard/bills'),

  getGoals: () => api.get<Goal[]>('/dashboard/goals'),

  getCashFlow: (period?: 'week' | 'month' | 'year') =>
    api.get<CashFlowData[]>('/dashboard/cash-flow', {
      params: { period: period || 'month' },
    }),

  getSummary: () => api.get<DashboardSummary>('/dashboard/summary'),
};
