import { api, ApiResponse } from './core';

export const importApi = {
  createLog: (data: { type: string; fileName: string; description?: string }): ApiResponse<any> =>
    api.post('/import/create', data),
  parse: (data: {
    fileContent: string;
    fileType: string;
    mappingConfig?: Record<string, any>;
  }): ApiResponse<any> => api.post('/import/parse', data),
  confirm: (data: {
    importId: string;
    transactions: any[];
    defaultAccountId?: string;
    autoCategorize?: boolean;
  }): ApiResponse<any> => api.post('/import/confirm', data),
  getHistory: (): ApiResponse<any[]> => api.get('/import/history'),
};

export const exportApi = {
  // Email-based export (new centralized method)
  requestEmailExport: (data: {
    entities: string[];
    format: string;
    includeFilters?: boolean;
  }): ApiResponse<any> => api.post('/export/email', data),

  // Transaction exports (legacy - kept for backward compatibility)
  exportTransactionsCSV: (filters: any): ApiResponse<Blob> =>
    api.post('/export/transactions/csv', filters, { responseType: 'blob' }),
  exportTransactionsExcel: (filters: any): ApiResponse<Blob> =>
    api.post('/export/transactions/excel', filters, { responseType: 'blob' }),
  exportTransactionsPDF: (filters: any): ApiResponse<Blob> =>
    api.post('/export/transactions/pdf', filters, { responseType: 'blob' }),

  // Budget exports (legacy)
  exportBudgetsCSV: (filters: any): ApiResponse<Blob> =>
    api.post('/export/budgets/csv', filters, { responseType: 'blob' }),
  exportBudgetsExcel: (filters: any): ApiResponse<Blob> =>
    api.post('/export/budgets/excel', filters, { responseType: 'blob' }),
  exportBudgetsPDF: (filters: any): ApiResponse<Blob> =>
    api.post('/export/budgets/pdf', filters, { responseType: 'blob' }),

  // Analytics exports
  exportAnalyticsCSV: (filters: any): ApiResponse<Blob> =>
    api.post('/export/analytics/csv', filters, { responseType: 'blob' }),
  exportAnalyticsPDF: (filters: any): ApiResponse<Blob> =>
    api.post('/export/analytics/pdf', filters, { responseType: 'blob' }),

  // Account exports
  exportAccountsCSV: (): ApiResponse<Blob> =>
    api.post('/export/accounts/csv', {}, { responseType: 'blob' }),
  exportAccountsPDF: (): ApiResponse<Blob> =>
    api.post('/export/accounts/pdf', {}, { responseType: 'blob' }),
};

export const emailApi = {
  getConnections: (): ApiResponse<any[]> => api.get('/email/connections'),
  getGmailAuthUrl: (): ApiResponse<{ url: string }> => api.get('/email/gmail/auth-url'),
  handleGmailCallback: (code: string): ApiResponse<any> =>
    api.post('/email/gmail/callback', { code }),
  connect: (data: any): ApiResponse<any> => api.post('/email/connect', data),
  disconnect: (id: string): ApiResponse<void> => api.delete(`/email/connections/${id}`),
  sync: (connectionId?: string): ApiResponse<any> =>
    api.post('/email/sync', connectionId ? { connectionId } : {}),
  syncAll: (): ApiResponse<any> => api.post('/email/sync', {}), // Sync all connections
  getPreferences: (): ApiResponse<any> => api.get('/email/preferences'),
  updatePreferences: (data: any): ApiResponse<any> => api.patch('/email/preferences', data),
};
