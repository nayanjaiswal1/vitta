import { api } from './api';
import type { User, UserSearchParams } from '@/types/auth.types';

export const userApi = {
  search: (params: UserSearchParams) => api.get<User[]>('/users/search', { params }),

  getById: (id: string) => api.get<User>(`/users/${id}`),

  getCurrentUser: () => api.get<User>('/users/me'),
};
