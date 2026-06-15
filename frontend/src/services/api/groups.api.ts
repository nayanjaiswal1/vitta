import { api, ApiResponse } from './core';
import type { GroupWithMembers, AddMemberResponse, GroupsFilters } from '@/types/group.types';

export const groupsApi = {
  getAll: (filters?: GroupsFilters): ApiResponse<any[]> => api.get('/groups', { params: filters }),
  getOne: (id: string): ApiResponse<GroupWithMembers> => api.get(`/groups/${id}`),
  getUnifiedBalances: (): ApiResponse<any[]> => api.get('/groups/unified-balances'),
  create: (data: any): ApiResponse<any> => api.post('/groups', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/groups/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/groups/${id}`),
  addMember: (id: string, data: any): ApiResponse<AddMemberResponse> =>
    api.post(`/groups/${id}/members`, data),
  removeMember: (id: string, memberId: string): ApiResponse<void> =>
    api.delete(`/groups/${id}/members/${memberId}`),
  updateMemberRole: (id: string, memberId: string, data: any): ApiResponse<any> =>
    api.patch(`/groups/${id}/members/${memberId}`, data),
  getExpenses: (id: string): ApiResponse<any[]> => api.get(`/groups/${id}/transactions`),
  createExpense: (id: string, data: any): ApiResponse<any> =>
    api.post(`/groups/${id}/transactions`, data),
  addTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/groups/${id}/transactions`, data),
  getBalances: (id: string): ApiResponse<any[]> => api.get(`/groups/${id}/balances`),
  getSettlements: (id: string): ApiResponse<any[]> => api.get(`/groups/${id}/settlements`),
  settleUp: (id: string, data: any): ApiResponse<any> => api.post(`/groups/${id}/settle`, data),
};
