import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type ApiResponse } from '@/services/api/core';
import type { ApiToken, CreateTokenDto, UpdateTokenDto } from '@/types/settings.types';
export type { CreateTokenDto } from '@/types/settings.types';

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
      return api.get('/api-tokens') as ApiResponse<ApiToken[]>;
    },
  });
}

export function useApiToken(id: string) {
  return useQuery({
    queryKey: tokenKeys.detail(id),
    queryFn: async () => {
      return api.get(`/api-tokens/${id}`) as ApiResponse<ApiToken>;
    },
    enabled: !!id,
  });
}

export function useTokenStats() {
  return useQuery({
    queryKey: tokenKeys.stats(),
    queryFn: async () => {
      return api.get('/api-tokens/stats') as ApiResponse<{
        total: number;
        active: number;
        expired: number;
      }>;
    },
  });
}

export function useCreateToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (dto: CreateTokenDto) => {
      return api.post('/api-tokens', dto) as ApiResponse<ApiToken & { token: string }>;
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
      return api.patch(`/api-tokens/${id}`, dto) as ApiResponse<ApiToken>;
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
      await api.delete(`/api-tokens/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tokenKeys.all });
    },
  });
}

export function useRevokeAllTokens() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.post('/api-tokens/revoke-all') as ApiResponse<{ revoked: number }>,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tokenKeys.all });
    },
  });
}

export function useRevokeToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/api-tokens/${id}/revoke`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tokenKeys.all });
    },
  });
}

export function useBulkDeleteTokens() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) =>
      api.post('/api-tokens/bulk-delete', { ids }) as ApiResponse<{ deleted: number }>,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tokenKeys.all });
    },
  });
}
