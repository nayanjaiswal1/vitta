import { api, ApiResponse } from './core';

export const documentProcessingApi = {
  uploadDocument: (file: File, provider?: string): ApiResponse<any> => {
    const formData = new FormData();
    formData.append('file', file);
    if (provider) formData.append('provider', provider);

    return api.post('/document-processing/process', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  reprocessDocument: (requestId: string, newProvider: string): ApiResponse<any> =>
    api.post(`/document-processing/${requestId}/reprocess`, { provider: newProvider }),
  saveEditedData: (responseId: string, editedData: any): ApiResponse<any> =>
    api.patch(`/document-processing/response/${responseId}/edit`, { editedData }),
  getRetryHistory: (requestId: string): ApiResponse<any[]> =>
    api.get(`/document-processing/${requestId}/retry-history`),
  mergeResults: (responseIds: string[]): ApiResponse<any> =>
    api.post('/document-processing/merge', { responseIds }),
  getHistory: (limit?: number, offset?: number): ApiResponse<any[]> =>
    api.get('/document-processing/history', { params: { limit, offset } }),
  getRequest: (requestId: string): ApiResponse<any> => api.get(`/document-processing/${requestId}`),
};
