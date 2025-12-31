import { api } from './api';

export interface OAuthConnection {
  id: string;
  provider: string;
  email: string;
  isActive: boolean;
  lastSyncedAt?: string;
  createdAt: string;
}

export const oauthApi = {
  getConnections: () => api.get<OAuthConnection[]>('/oauth/connections'),

  connect: (provider: string) => api.post<{ url: string }>(`/oauth/connect/${provider}`),

  disconnect: (id: string) => api.delete(`/oauth/connections/${id}`),

  sync: (id: string) => api.post(`/oauth/connections/${id}/sync`),
};
