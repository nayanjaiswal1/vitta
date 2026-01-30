import { useQuery, useQueryClient } from '@tanstack/react-query';
import { auditApi } from '@services/api';

export interface AuditFilters {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  search?: string;
}

/**
 * Hook for fetching audit logs with filters and pagination
 */
export const useAuditLogs = (filters: AuditFilters = {}) => {
  return useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: () => auditApi.getAll(filters),
    staleTime: 60 * 1000, // 1 minute
    refetchOnWindowFocus: true,
  });
};

/**
 * Hook for fetching audit statistics
 */
export const useAuditStatistics = () => {
  return useQuery({
    queryKey: ['audit-statistics'],
    queryFn: () => auditApi.getStatistics(),
    refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds
    staleTime: 15 * 1000, // 15 seconds
    retry: 1, // Only retry once
    enabled: true, // Always enabled
  });
};

/**
 * Hook for fetching entity-specific audit logs
 */
export const useEntityAuditLogs = (entityType: string, entityId: string) => {
  return useQuery({
    queryKey: ['audit-logs', 'entity', entityType, entityId],
    queryFn: () => auditApi.getEntityLogs(entityType, entityId),
    enabled: !!entityType && !!entityId,
    staleTime: 30 * 1000,
  });
};

/**
 * Hook for fetching transaction history
 */
export const useTransactionHistory = (transactionId: string) => {
  return useQuery({
    queryKey: ['audit-logs', 'transaction', transactionId],
    queryFn: () => auditApi.getTransactionHistory(transactionId),
    enabled: !!transactionId,
    staleTime: 30 * 1000,
  });
};

/**
 * Hook to manually refresh audit logs
 */
export const useRefreshAuditLogs = () => {
  const queryClient = useQueryClient();

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    queryClient.invalidateQueries({ queryKey: ['audit-statistics'] });
  };

  return { refresh };
};
