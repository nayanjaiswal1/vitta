import { api, ApiResponse } from './core';
import type { Session } from '@/types';

export const sessionsApi = {
  getAll: (): ApiResponse<Session[]> => api.get('/sessions'),
  revoke: (sessionId: string): ApiResponse<void> => api.delete(`/sessions/${sessionId}`),
  revokeAll: (): ApiResponse<void> => api.delete('/sessions'),
};
