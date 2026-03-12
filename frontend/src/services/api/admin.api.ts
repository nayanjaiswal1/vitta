import { api, ApiResponse } from './core';

export const adminApi = {
  getUsers: (params?: any): ApiResponse<{ users: any[]; pages: number }> =>
    api.get('/admin/users', { params }) as any,
  getUser: (id: string): ApiResponse<any> => api.get(`/admin/users/${id}`),
  updateUser: (id: string, data: any): ApiResponse<any> => api.patch(`/admin/users/${id}`, data),
  updateUserRole: (id: string, role: string): ApiResponse<any> =>
    api.patch('/admin/users/${id}/role', { role }),
  updateUserSubscription: (
    id: string,
    tier: string,
    featureOverrides?: Record<string, boolean>,
  ): ApiResponse<any> => api.patch('/admin/users/${id}/subscription', { tier, featureOverrides }),
  suspendUser: (id: string, suspended: boolean): ApiResponse<any> =>
    api.post(`/admin/users/${id}/suspend`, { suspended }),
  getSystemStats: (days?: number): ApiResponse<any> =>
    api.get('/admin/stats', { params: { days } }),
  getActivityLogs: (params?: any): ApiResponse<any[]> =>
    api.get('/admin/activity-logs', { params }),
  getPerformanceMetrics: (): ApiResponse<any> => api.get('/admin/performance'),
  getSystemSettings: (): ApiResponse<any> => api.get('/admin/system-settings'),
  updateSystemSettings: (settings: any): ApiResponse<any> =>
    api.patch('/admin/system-settings', settings),
};

export const auditApi = {
  getAll: (filters?: any): ApiResponse<any> => api.get('/audit', { params: filters }),
  getEntityLogs: (entity: string, entityId: string): ApiResponse<any[]> =>
    api.get(`/audit/entity/${entity}/${entityId}`),
  getTransactionHistory: (transactionId: string): ApiResponse<any[]> =>
    api.get(`/audit/transaction/${transactionId}/history`),
  getUserActivity: (dateRange?: { startDate?: string; endDate?: string }): ApiResponse<any[]> =>
    api.get('/audit/activity', { params: dateRange }),
  getStatistics: (): ApiResponse<any> => api.get('/audit/statistics'),
};
