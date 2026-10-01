import { api, ApiResponse } from './core';

export const aiApi = {
  categorize: (data: any): ApiResponse<any> => api.post('/ai/categorize', data),
  categorizeTransactions: (transactionIds: string[]): ApiResponse<any> =>
    api.post('/ai/categorize-transactions', { transactionIds }),
  parseReceipt: (data: FormData): ApiResponse<any> =>
    api.post('/ai/parse-receipt', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  /** Runs the AI bulk-edit prompt on the server's AI; returns the raw reply to parse. */
  bulkEdit: (prompt: string): ApiResponse<{ reply: string }> =>
    api.post('/ai/bulk-edit', { prompt }),
  getInsights: (params: any): ApiResponse<any> => api.get('/ai/insights', { params }),
  detectDuplicates: (params?: {
    threshold?: number;
    timeWindow?: number;
    includeCategories?: boolean;
  }): ApiResponse<any[]> => api.get('/ai/detect-duplicates', { params }),
  generateBudget: (data: {
    monthlyIncome: number;
    savingsGoal?: number;
    debtPayments?: number;
    regularExpenses?: string[];
    additionalContext?: string;
  }): ApiResponse<any> => api.post('/ai/generate-budget', data),
};
