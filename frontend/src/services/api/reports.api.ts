import { api, ApiResponse } from './core';
import type {
  Report,
  GeneratedReport,
  GenerateReportDto,
  ReportTemplate,
  ReportsResponse,
  ReportData,
  UpdateReportDto,
} from '@/types';

export const reportsApi = {
  getReports: (): ApiResponse<ReportsResponse> => api.get('/reports'),
  updateReport: (id: string, data: UpdateReportDto): ApiResponse<Report> =>
    api.put(`/reports/${id}`, data),
  deleteReport: (id: string): ApiResponse<void> => api.delete(`/reports/${id}`),
  duplicateReport: (id: string): ApiResponse<Report> => api.post(`/reports/${id}/duplicate`),

  generateReport: (id: string, data: GenerateReportDto): ApiResponse<GeneratedReport> =>
    api.post(`/reports/${id}/generate`, data),
  /** `month` (YYYY-MM) applies to monthly reports; omitted = current month. */
  previewReport: (id: string, month?: string, period?: string): ApiResponse<ReportData> =>
    api.get(`/reports/${id}/preview`, { params: { month, period } }),

  getGeneratedReports: (reportId: string): ApiResponse<GeneratedReport[]> =>
    api.get(`/reports/${reportId}/generated`),
  getGeneratedReport: (id: string): ApiResponse<GeneratedReport> =>
    api.get(`/reports/generated/${id}`),
  downloadGeneratedReport: (id: string): ApiResponse<Blob> =>
    api.get(`/reports/generated/${id}/download`, { responseType: 'blob' }),
  deleteGeneratedReport: (id: string): ApiResponse<void> => api.delete(`/reports/generated/${id}`),

  getTemplates: (): ApiResponse<ReportTemplate[]> => api.get('/reports/templates'),
  createFromTemplate: (kind: string, name?: string): ApiResponse<Report> =>
    api.post(`/reports/templates/${kind}`, { name }),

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
