import { api, ApiResponse } from './core';
import type { NotificationResponse, UnreadCountResponse } from '@/types';

export const notificationsApi = {
  getAll: (params?: any): ApiResponse<NotificationResponse> =>
    api.get('/notifications', { params }),
  getUnreadCount: (): ApiResponse<UnreadCountResponse> => api.get('/notifications/unread-count'),
  markAsRead: (id: string): ApiResponse<void> => api.patch(`/notifications/${id}/read`),
  markAllAsRead: (): ApiResponse<void> => api.patch('/notifications/mark-all-read'),
  delete: (id: string): ApiResponse<void> => api.delete(`/notifications/${id}`),
  getPreferences: (): ApiResponse<any> => api.get('/notifications/preferences'),
  updatePreferences: (data: any): ApiResponse<any> => api.patch('/notifications/preferences', data),
};

export const remindersApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/reminders', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/reminders/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/reminders', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/reminders/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/reminders/${id}`),
  snooze: (id: string, data: any): ApiResponse<any> => api.post(`/reminders/${id}/snooze`, data),
  dismiss: (id: string): ApiResponse<any> => api.post(`/reminders/${id}/dismiss`),
};
