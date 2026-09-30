import { api, ApiResponse } from './core';

export interface SplitwiseStatus {
  connected: boolean;
  isActive?: boolean;
  email?: string;
  lastSyncedAt?: string | null;
  connectedAt?: string;
}

export const splitwiseApi = {
  getConnectUrl: (): ApiResponse<{ url: string }> => api.get('/splitwise/connect'),
  handleCallback: (code: string, state: string): ApiResponse<unknown> =>
    api.post('/splitwise/callback', { code, state }),
  connectWithApiKey: (apiKey: string): ApiResponse<unknown> =>
    api.post('/splitwise/connect-key', { apiKey }),
  getStatus: (): ApiResponse<SplitwiseStatus> => api.get('/splitwise/status'),
  disconnect: (): ApiResponse<{ message: string }> => api.delete('/splitwise'),
  sync: (): ApiResponse<{ queued: boolean; jobId: string }> => api.post('/splitwise/sync'),
};
