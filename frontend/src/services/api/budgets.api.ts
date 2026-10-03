import { api, ApiResponse } from './core';

export const budgetsApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/budgets', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/budgets/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/budgets', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/budgets/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/budgets/${id}`),
  duplicateToNextMonth: (id: string): ApiResponse<any> =>
    api.post(`/budgets/${id}/duplicate-next-month`),
  getProgress: (id: string): ApiResponse<any> => api.get(`/budgets/${id}/progress`),
  checkAlerts: (): ApiResponse<any[]> => api.get('/budgets/alerts'),
  getMonthlySummaries: (year?: number): ApiResponse<any[]> =>
    api.get('/budgets/monthly-summaries', { params: { year } }),
  getBudgetsByMonth: (year: number, month: number): ApiResponse<any[]> =>
    api.get('/budgets/by-month', { params: { year, month } }),
};
