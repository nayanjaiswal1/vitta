import { api, ApiResponse } from './core';

export const gdprApi = {
  exportData: (): ApiResponse<any> => api.get('/gdpr/export'),
  deleteAccount: (password: string, reason?: string): ApiResponse<void> =>
    api.delete('/gdpr/delete-account', { data: { password, reason } }),
};
