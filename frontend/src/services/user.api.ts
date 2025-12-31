import { api } from './api';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  avatarUrl?: string;
}

export interface UserSearchParams {
  query: string;
  limit?: number;
}

export const userApi = {
  search: (params: UserSearchParams) =>
    api.get<User[]>('/users/search', { params }),

  getById: (id: string) => api.get<User>(`/users/${id}`),

  getCurrentUser: () => api.get<User>('/users/me'),
};
