import { api, ApiResponse } from './core';
import type { Report, GeneratedReport, ReportTemplate, ReportsResponse, ReportData } from '@/types';

export const reportsApi = {
  // Report CRUD operations
  getReports: (query?: any): ApiResponse<ReportsResponse> => api.get('/reports', { params: query }),
  getReport: (id: string): ApiResponse<Report> => api.get(`/reports/${id}`),
  createReport: (data: any): ApiResponse<Report> => api.post('/reports', data),
  updateReport: (id: string, data: any): ApiResponse<Report> => api.put(`/reports/${id}`, data),
  deleteReport: (id: string): ApiResponse<void> => api.delete(`/reports/${id}`),
  duplicateReport: (id: string): ApiResponse<Report> => api.post(`/reports/${id}/duplicate`),
  toggleFavorite: (id: string): ApiResponse<Report> => api.post(`/reports/${id}/favorite`),

  // Report generation
  generateReport: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reports/${id}/generate`, data),
  /** `month` (YYYY-MM) applies to monthly summaries; omitted = current month. */
  previewReport: (id: string, month?: string): ApiResponse<ReportData> =>
    api.get(`/reports/${id}/preview`, { params: month ? { month } : undefined }),

  // Generated reports
  getGeneratedReports: (reportId: string): ApiResponse<GeneratedReport[]> =>
    api.get(`/reports/${reportId}/generated`),
  getGeneratedReport: (id: string): ApiResponse<GeneratedReport> =>
    api.get(`/reports/generated/${id}`),
  downloadGeneratedReport: (id: string): ApiResponse<Blob> =>
    api.get(`/reports/generated/${id}/download`, { responseType: 'blob' }),
  deleteGeneratedReport: (id: string): ApiResponse<void> => api.delete(`/reports/generated/${id}`),

  // Templates
  getTemplates: (): ApiResponse<ReportTemplate[]> => api.get('/reports/templates'),
  getTemplate: (type: string): ApiResponse<ReportTemplate> => api.get(`/reports/templates/${type}`),
  createFromTemplate: (type: string, name?: string): ApiResponse<Report> =>
    api.post(`/reports/templates/${type}`, { name }),

  // Bank Statement Processing
  processStatement: (formData: FormData): ApiResponse<any> =>
    api.post('/document-processing/process-statement', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  findMatchingAccount: (data: {
    accountNumber?: string;
    bankName?: string;
    keywords?: string[];
  }): ApiResponse<any> => api.post('/document-processing/find-matching-account', data),

  // Training Data (Admin)
  exportTrainingData: (params?: any): ApiResponse<any> =>
    api.get('/training-data/export', { params }),
  getTrainingDataStatistics: (): ApiResponse<any> => api.get('/training-data/statistics'),
};
