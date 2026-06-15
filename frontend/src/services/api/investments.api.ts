import { api, ApiResponse } from './core';
import type { Investment, Portfolio, PaginationParams, QueryParams } from '@/types';

/**
 * Filters for investments API queries
 * Extends QueryParams for type-safe filtering
 */
export interface InvestmentsFilters extends Partial<QueryParams> {
  isActive?: boolean;
  search?: string;
  type?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export const investmentsApi = {
  getAll: (filters?: InvestmentsFilters): ApiResponse<Investment[]> =>
    api.get('/investments', { params: filters }),
  getOne: (id: string): ApiResponse<Investment> => api.get(`/investments/${id}`),
  getById: (id: string): ApiResponse<Investment> => api.get(`/investments/${id}`),
  create: (data: any): ApiResponse<Investment> => api.post('/investments', data),
  update: (id: string, data: any): ApiResponse<Investment> => api.patch(`/investments/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/investments/${id}`),
  getPortfolio: (): ApiResponse<Portfolio> => api.get('/investments/portfolio'),
  getPerformance: (id: string): ApiResponse<any> => api.get(`/investments/${id}/performance`),
};
