import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@lib/api';
import type { ApiToken } from '@/types';

export interface CreateTokenDto {
  name: string;
  scopes: string[];
  expiresAt?: string;
}

export interface UpdateTokenDto {
  name?: string;
  scopes?: string[];
  expiresAt?: string;
  isActive?: boolean;
}

export const tokenKeys = {
  all: ['api-tokens'] as const,
  lists: () => [...tokenKeys.all, 'list'] as const,
  list: () => [...tokenKeys.lists()] as const,
  details: () => [...tokenKeys.all, 'detail'] as const,
  detail: (id: string) => [...tokenKeys.details(), id] as const,
  stats: () => [...tokenKeys.all, 'stats'] as const,
};

export function useApiTokens() {
  return useQuery({
    queryKey: tokenKeys.list(),
    queryFn: async () => {
      const response = await apiRequest<ApiToken[]>('/api-tokens');
      return response;
    },
  });
}

export function useApiToken(id: string) {
  return useQuery({
    queryKey: tokenKeys.detail(id),
    queryFn: async () => {
      const response = await apiRequest<ApiToken>(`/api-tokens/${id}`);
      return response;
    },
    enabled: !!id,
  });
}

export function useTokenStats() {
  return useQuery({
    queryKey: tokenKeys.stats(),
    queryFn: async () => {
      const response = await apiRequest<{ total: number; active: number; expired: number }>(
        '/api-tokens/stats',
      );
      return response;
    },
  });
}

export function useCreateToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (dto: CreateTokenDto) => {
      const response = await apiRequest<ApiToken>('/api-tokens', {
        method: 'POST',
        body: JSON.stringify(dto),
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tokenKeys.all });
    },
  });
}

export function useUpdateToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...dto }: UpdateTokenDto & { id: string }) => {
      const response = await apiRequest<ApiToken>(`/api-tokens/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      });
      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: tokenKeys.all });
      queryClient.invalidateQueries({ queryKey: tokenKeys.detail(variables.id) });
    },
  });
}

export function useDeleteToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api-tokens/${id}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tokenKeys.all });
    },
  });
}

export function useRevokeToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api-tokens/${id}/revoke`, { method: 'POST' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tokenKeys.all });
    },
  });
}
