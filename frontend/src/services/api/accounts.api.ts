import { api, ApiResponse } from './core';

export const accountsApi = {
  getAll: (filters?: {
    searchTerm?: string;
    accountType?: string;
    reconciliationStatus?: string;
    minBalance?: number;
    maxBalance?: number;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    includeArchived?: boolean;
  }): ApiResponse<any> => {
    const params = new URLSearchParams();
    if (filters?.searchTerm?.trim()) params.append('searchTerm', filters.searchTerm.trim());
    if (filters?.accountType?.trim()) params.append('accountType', filters.accountType.trim());
    if (filters?.reconciliationStatus?.trim())
      params.append('reconciliationStatus', filters.reconciliationStatus.trim());
    if (filters?.minBalance !== undefined && filters.minBalance !== null)
      params.append('minBalance', String(filters.minBalance));
    if (filters?.maxBalance !== undefined && filters.maxBalance !== null)
      params.append('maxBalance', String(filters.maxBalance));
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    if (filters?.sortBy) params.append('sortBy', filters.sortBy);
    if (filters?.sortOrder) params.append('sortOrder', filters.sortOrder);
    if (filters?.includeArchived) params.append('includeArchived', 'true');
    const query = params.toString();
    return api.get(`/accounts${query ? `?${query}` : ''}`);
  },
  getOne: (id: string): ApiResponse<any> => api.get(`/accounts/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/accounts', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/accounts/${id}`, data),
  /** Archives the account (soft delete) — transactions and history are kept intact. */
  delete: (id: string): ApiResponse<void> => api.delete(`/accounts/${id}`),
  /** Undoes `delete` — the account becomes usable again. */
  restore: (id: string): ApiResponse<any> => api.patch(`/accounts/${id}/restore`, {}),
  /** Permanently removes the account. Only succeeds when it has zero transactions. */
  hardDelete: (id: string): ApiResponse<void> => api.delete(`/accounts/${id}/permanent`),
};
