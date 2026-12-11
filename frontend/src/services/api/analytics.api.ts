import { api, ApiResponse } from './core';
import type { SalaryFlow } from '@shared/types/salary-flow';
import type { Purchases } from '@shared/types/purchases';

/** A price noted without buying; see backend CreatePriceNoteDto. */
export interface PriceNoteInput {
  product: string;
  price: number;
  quantity?: number;
  unit?: string;
  merchant?: string;
  location?: string;
  category?: string;
  icon?: string;
  notedOn?: string;
}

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
  getPurchases: async (): Promise<Purchases> => {
    const res: any = await api.get('/analytics/purchases');
    return Array.isArray(res) ? { currency: '', items: res } : res;
  },
  addPriceNote: (note: PriceNoteInput): ApiResponse<unknown> =>
    api.post('/analytics/price-notes', note),
  deletePriceNote: (id: string): ApiResponse<unknown> => api.delete(`/analytics/price-notes/${id}`),
  getSalaryFlow: (params: { month?: string; accountId?: string }): ApiResponse<SalaryFlow> =>
    api.get('/analytics/salary-flow', { params }),
};
