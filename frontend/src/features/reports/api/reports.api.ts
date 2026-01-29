import { api } from '@services/api';
import {
  Report,
  GeneratedReport,
  ReportTemplate,
  CreateReportDto,
  UpdateReportDto,
  GenerateReportDto,
  QueryReportsDto,
  ReportData,
} from '../types';

export const reportsApi = {
  // Report CRUD operations
  getReports: (query?: QueryReportsDto): Promise<{ reports: Report[]; total: number }> =>
    api.get('/reports', { params: query }),

  getReport: (id: string): Promise<Report> => api.get(`/reports/${id}`),

  createReport: (data: CreateReportDto): Promise<Report> => api.post('/reports', data),

  updateReport: (id: string, data: UpdateReportDto): Promise<Report> =>
    api.put(`/reports/${id}`, data),

  deleteReport: (id: string): Promise<void> => api.delete(`/reports/${id}`),

  duplicateReport: (id: string): Promise<Report> => api.post(`/reports/${id}/duplicate`),

  toggleFavorite: (id: string): Promise<Report> => api.post(`/reports/${id}/favorite`),

  // Report generation
  generateReport: (id: string, data: GenerateReportDto): Promise<GeneratedReport> =>
    api.post(`/reports/${id}/generate`, data),

  previewReport: (id: string): Promise<ReportData> => api.get(`/reports/${id}/preview`),

  // Generated reports
  getGeneratedReports: (reportId: string): Promise<GeneratedReport[]> =>
    api.get(`/reports/${reportId}/generated`),

  getGeneratedReport: (id: string): Promise<GeneratedReport> =>
    api.get(`/reports/generated/${id}`),

  downloadGeneratedReport: (id: string): Promise<Blob> =>
    api.get(`/reports/generated/${id}/download`, {
      responseType: 'blob',
    }),

  deleteGeneratedReport: (id: string): Promise<void> => api.delete(`/reports/generated/${id}`),

  // Templates
  getTemplates: (): Promise<ReportTemplate[]> => api.get('/reports/templates'),

  getTemplate: (type: string): Promise<ReportTemplate> => api.get(`/reports/templates/${type}`),

  createFromTemplate: (type: string, name?: string): Promise<Report> =>
    api.post(`/reports/templates/${type}`, { name }),
};
