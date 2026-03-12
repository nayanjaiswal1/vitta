import { api, ApiResponse } from './core';

export const lendBorrowApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/lend-borrow', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/lend-borrow/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/lend-borrow', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/lend-borrow/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/lend-borrow/${id}`),
  convertToGroup: (id: string): ApiResponse<any> => api.post(`/lend-borrow/${id}/convert-to-group`),
  recordPayment: (id: string, data: any): ApiResponse<any> =>
    api.post(`/lend-borrow/${id}/payments`, data),
  getPayments: (id: string): ApiResponse<any[]> => api.get(`/lend-borrow/${id}/payments`),
  getSummary: (): ApiResponse<any> => api.get('/lend-borrow/summary'),
};

export const sharedExpensesApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/shared-expenses', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/shared-expenses/${id}`),
  createPersonalDebt: (data: any): ApiResponse<any> =>
    api.post('/shared-expenses/personal-debt', data),
  createGroup: (data: any): ApiResponse<any> => api.post('/shared-expenses/group', data),
  update: (id: string, data: any): ApiResponse<any> => api.put(`/shared-expenses/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/shared-expenses/${id}`),
  addTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/shared-expenses/${id}/transactions`, data),
  getConsolidatedDebts: (): ApiResponse<any[]> => api.get('/shared-expenses/consolidated-debts'),
  checkDuplicate: (identifier: string): ApiResponse<any> =>
    api.get(`/shared-expenses/check-duplicate`, { params: { identifier } }),
};
