import { api, ApiResponse } from './core';
import type { InsightsResponse, FinancialHealth } from '@/types';

export const insightsApi = {
  getAll: (options?: any): ApiResponse<InsightsResponse> =>
    api.get('/insights', { params: options }),
  getSpending: (options?: any): ApiResponse<any> =>
    api.get('/insights/spending', { params: options }),
  getBudget: (): ApiResponse<any> => api.get('/insights/budget'),
  getSavings: (options?: any): ApiResponse<any> =>
    api.get('/insights/savings', { params: options }),
  getAnomalies: (options?: any): ApiResponse<any> =>
    api.get('/insights/anomalies', { params: options }),
  getTrends: (): ApiResponse<any> => api.get('/insights/trends'),
  getHealth: (): ApiResponse<FinancialHealth> => api.get('/insights/health'),
  getPredictions: (): ApiResponse<any> => api.get('/insights/predictions'),
  generate: (options?: any): ApiResponse<any> => api.post('/insights/generate', options),
};
