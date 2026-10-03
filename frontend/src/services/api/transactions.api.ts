import { api, ApiResponse } from './core';
import type { TransactionSourceData, Suggestion, BulkImportResponse } from '@/types';

export const transactionsApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/transactions', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/transactions/${id}`),
  getById: (id: string): ApiResponse<any> => api.get(`/transactions/${id}`),
  getSource: (id: string): ApiResponse<TransactionSourceData> =>
    api.get(`/transactions/${id}/source`),
  create: (data: any): ApiResponse<any> => api.post('/transactions', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/transactions/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/transactions/${id}`),
  getStats: (startDate: string, endDate: string): ApiResponse<any> =>
    api.get('/transactions/stats', { params: { startDate, endDate } }),
  bulkCreate: (data: any): ApiResponse<BulkImportResponse> => api.post('/transactions/bulk', data),
  bulkDelete: (ids: string[]): ApiResponse<void> => api.post('/transactions/bulk-delete', { ids }),
  bulkApply: (data: {
    updates?: Record<string, unknown>[];
    deleteIds?: string[];
    splits?: Record<string, unknown>[];
    theyPaid?: object[];
    newAccounts?: { name: string; type: string }[];
    newCategories?: { name: string; parent?: string }[];
  }): ApiResponse<{
    updatedCount: number;
    deletedCount: number;
    errors?: { id: string; error: string }[];
    splitErrors?: { id: string; error: string }[];
  }> => api.post('/transactions/bulk-apply', data),
  settleTrades: (data: {
    transactionIds: string[];
    tradingAccountId: string;
    bookProfitLoss: boolean;
  }): ApiResponse<{ converted: number; profitLoss: number; booked: boolean }> =>
    api.post('/transactions/settle-trades', data),
  mergeTransactions: (primaryId: string, duplicateIds: string[]): ApiResponse<any> =>
    api.post(`/transactions/${primaryId}/merge`, { duplicateIds }),
  unmergeTransaction: (id: string): ApiResponse<any> => api.post(`/transactions/${id}/unmerge`),
  markNotDuplicate: (id: string, comparedWithId: string): ApiResponse<void> =>
    api.post(`/transactions/${id}/mark-not-duplicate`, { comparedWithId }),
  getMergedTransactions: (id: string): ApiResponse<any[]> => api.get(`/transactions/${id}/merged`),
  addAttachments: (id: string, formData: FormData): ApiResponse<any> =>
    api.post(`/transactions/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  recordSettlement: (
    id: string,
    data: {
      fromParticipantId: string;
      toParticipantId: string;
      amount: number;
      note?: string;
      recordedAt?: string;
    },
  ): ApiResponse<any> => api.post(`/transactions/${id}/settlements`, data),
  // Transaction suggestions/patterns
  getSuggestions: (description: string, limit?: number): ApiResponse<Suggestion[]> =>
    api.get('/transactions/suggestions/search', { params: { q: description, limit } }),
  getPatterns: (activeOnly: boolean = true): ApiResponse<any[]> =>
    api.get('/transactions/patterns', { params: { activeOnly } }),
  markPatternUsed: (patternId: string): ApiResponse<void> =>
    api.post(`/transactions/patterns/${patternId}/use`),
  disablePattern: (patternId: string): ApiResponse<void> =>
    api.post(`/transactions/patterns/${patternId}/disable`),
  deletePattern: (patternId: string): ApiResponse<void> =>
    api.delete(`/transactions/patterns/${patternId}`),
  // Splitwise-style split (whole-amount or itemized) with a group or one-to-one participant
  splitTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/transactions/${id}/split`, data),
  deleteSplit: (id: string): ApiResponse<void> => api.delete(`/transactions/${id}/split`),
  parseFile: (file: File): ApiResponse<any> => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/transactions/parse-file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  confirmParsed: (data: {
    accountId: string;
    extractedData: Record<string, any>;
    status?: 'pending' | 'confirmed';
  }): ApiResponse<any> => api.post('/transactions/confirm-parsed', data),
  getParseJobStatus: (jobId: string): ApiResponse<any> =>
    api.get(`/transactions/parse-file/job/${jobId}`),
  getParseHistory: (limit?: number, offset?: number): ApiResponse<any> =>
    api.get('/transactions/parse-history', { params: { limit, offset } }),
};
