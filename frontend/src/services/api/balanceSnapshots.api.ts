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
