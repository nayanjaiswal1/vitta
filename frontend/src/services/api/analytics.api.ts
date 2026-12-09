import { api, ApiResponse } from './core';
import type { SalaryFlow } from '@shared/types/salary-flow';
import type { RepeatPurchases } from '@shared/types/repeat-purchases';

export const analyticsApi = {
  getSummary: (params: { startDate: string; endDate: string }): ApiResponse<any> =>
    api.get('/analytics/summary', { params }),
  getOverview: (params: any): ApiResponse<any> => api.get('/analytics/overview', { params }),
  getCategoryBreakdown: (params: any): ApiResponse<any[]> =>
    api.get('/analytics/spending/by-category', { params }),
  getTrends: (params: any): ApiResponse<any[]> => api.get('/analytics/trends/monthly', { params }),
  getComparison: (params: any): ApiResponse<any> => api.get('/analytics/comparison', { params }),
  getAccountHistory: (accountId: string, params: any): ApiResponse<any[]> =>
    api.get(`/analytics/account-history/${accountId}`, { params }),
  getNetWorth: (): ApiResponse<any> => api.get('/analytics/net-worth'),
  // The client's interceptor collapses a one-array payload ({currency, items}) to the bare array,
  // so put the object back before the page reads `.items`.
  getRepeatPurchases: async (): Promise<RepeatPurchases> => {
    const res: any = await api.get('/analytics/repeat-purchases');
    return Array.isArray(res) ? { currency: '', items: res } : res;
  },
  getSalaryFlow: (params: { month?: string; accountId?: string }): ApiResponse<SalaryFlow> =>
    api.get('/analytics/salary-flow', { params }),
};
