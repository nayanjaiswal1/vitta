import { api, ApiResponse } from './core';
import type { Investment, Portfolio } from '@/types';

export const investmentsApi = {
  getAll: (): ApiResponse<Investment[]> => api.get('/investments'),
  getOne: (id: string): ApiResponse<Investment> => api.get(`/investments/${id}`),
  getById: (id: string): ApiResponse<Investment> => api.get(`/investments/${id}`),
  create: (data: any): ApiResponse<Investment> => api.post('/investments', data),
  update: (id: string, data: any): ApiResponse<Investment> => api.patch(`/investments/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/investments/${id}`),
  getPortfolio: (): ApiResponse<Portfolio> => api.get('/investments/portfolio'),
  getPerformance: (id: string): ApiResponse<any> => api.get(`/investments/${id}/performance`),
};
