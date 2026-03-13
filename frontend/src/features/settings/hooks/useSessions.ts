import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionsApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { queryKeys } from '@/lib/queryKeys';

interface DeviceInfo {
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
}

export interface Session {
  id: string;
  deviceInfo: DeviceInfo;
  ipAddress: string;
  location?: string;
  lastActive: string;
  createdAt: string;
  isActive: boolean;
  isCurrent: boolean;
}

export function useSessions() {
  return useQuery<Session[]>({
    queryKey: queryKeys.sessions.list(),
    queryFn: () => sessionsApi.getAll(),
    staleTime: 30 * 1000,
    refetchInterval: 30000,
  });
}

export function useSessionsManagement() {
  const queryClient = useQueryClient();

  const sessionsQuery = useQuery<Session[]>({
    queryKey: queryKeys.sessions.list(),
    queryFn: () => sessionsApi.getAll(),
    staleTime: 30 * 1000,
    refetchInterval: 30000,
  });

  const revokeMutation = useMutation({
    mutationFn: (sessionId: string) => sessionsApi.revoke(sessionId),
    onSuccess: () => {
      toast.success('Session revoked successfully');
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to revoke session');
    },
  });

  const revokeAllMutation = useMutation({
    mutationFn: () => sessionsApi.revokeAll(),
    onSuccess: (data: any) => {
      toast.success(data.message || 'All other sessions revoked successfully');
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions.all });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to revoke sessions');
    },
  });

  return {
    sessions: sessionsQuery.data,
    isLoading: sessionsQuery.isLoading,
    error: sessionsQuery.error,
    refetch: sessionsQuery.refetch,
    revokeSession: revokeMutation.mutate,
    revokeAll: revokeAllMutation.mutate,
    isRevoking: revokeMutation.isPending,
    isRevokingAll: revokeAllMutation.isPending,
  };
}
