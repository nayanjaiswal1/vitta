import { api, ApiResponse } from './core';

export const balanceSnapshotsApi = {
  getMonthlyMatrix: (year: number, month: number): ApiResponse<any> =>
    api.get('/balance-snapshots/monthly', { params: { year, month } }),
  upsertSnapshot: (data: {
    accountId: string;
    date: string;
    balance: number;
    notes?: string;
  }): ApiResponse<any> => api.put('/balance-snapshots', data),
  bulkUpsert: (
    snapshots: Array<{
      accountId: string;
      date: string;
      balance: number;
      notes?: string;
    }>,
  ): ApiResponse<any> => api.post('/balance-snapshots/bulk-upsert', { snapshots }),
  calculateFromTransactions: (year: number, month: number): ApiResponse<any> =>
    api.post('/balance-snapshots/calculate', { year, month }),
};

export const reconciliationApi = {
  startReconciliation: (data: any): ApiResponse<any> => api.post('/reconciliations/start', data),
  getReconciliation: (id: string): ApiResponse<any> => api.get(`/reconciliations/${id}`),
  getHistory: (accountId: string): ApiResponse<any[]> =>
    api.get(`/reconciliations/history/${accountId}`),
  uploadStatement: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/upload-statement`, data),
  matchTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/match`, data),
  unmatchTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/unmatch`, data),
  completeReconciliation: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/complete`, data),
  cancelReconciliation: (id: string): ApiResponse<void> =>
    api.delete(`/reconciliations/${id}/cancel`),
  adjustBalance: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/adjust-balance`, data),
};
