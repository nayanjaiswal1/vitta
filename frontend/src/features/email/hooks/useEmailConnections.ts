import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { emailApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { queryKeys } from '@/lib/queryKeys';

export interface EmailConnection {
  id: string;
  email: string;
  provider: string;
  status: 'connected' | 'error' | 'syncing' | 'disconnected';
  lastSyncedAt?: string;
  errorMessage?: string;
}

export function useEmailConnections() {
  return useQuery({
    queryKey: queryKeys.emailConnections.list(),
    queryFn: () => emailApi.getConnections(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useEmailConnectionsManagement() {
  const queryClient = useQueryClient();

  const connectionsQuery = useQuery({
    queryKey: queryKeys.emailConnections.list(),
    queryFn: () => emailApi.getConnections(),
    staleTime: 5 * 60 * 1000,
  });

  const disconnectMutation = useMutation({
    mutationFn: (id: string) => emailApi.disconnect(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.emailConnections.all });
      toast.success('Email account disconnected');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to disconnect email');
    },
  });

  const syncMutation = useMutation({
    mutationFn: (connectionId?: string) => emailApi.sync(connectionId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.emailConnections.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });

      const responseData = data?.data;
      const transactionsSaved =
        responseData?.transactionsSaved || responseData?.totalTransactionsSaved || 0;
      const emailsProcessed =
        responseData?.emailsProcessed || responseData?.totalEmailsProcessed || 0;
      const connectionsProcessed = responseData?.connectionsProcessed || 0;

      if (transactionsSaved > 0) {
        const detail =
          connectionsProcessed > 1
            ? `Found ${transactionsSaved} new transaction${transactionsSaved > 1 ? 's' : ''} from ${emailsProcessed} email${emailsProcessed > 1 ? 's' : ''} across ${connectionsProcessed} account${connectionsProcessed > 1 ? 's' : ''}`
            : `Found ${transactionsSaved} new transaction${transactionsSaved > 1 ? 's' : ''} from ${emailsProcessed} email${emailsProcessed > 1 ? 's' : ''}`;

        toast.success(`Email Sync Complete — ${detail}`, {
          duration: 5000,
        });
      } else if (emailsProcessed > 0) {
        toast(
          `Email Sync Complete — Scanned ${emailsProcessed} email${emailsProcessed > 1 ? 's' : ''}, but no new transactions found`,
        );
      } else {
        toast(
          `Email Sync Complete — ${
            connectionsProcessed > 0
              ? `No new emails to process in ${connectionsProcessed} account${connectionsProcessed > 1 ? 's' : ''}`
              : 'No new emails to process'
          }`,
        );
      }
    },
    onError: (error: any) => {
      toast.error(
        `Email Sync Failed — ${error?.response?.data?.message || 'Failed to sync emails. Please try again.'}`,
      );
    },
  });

  return {
    connections: connectionsQuery.data,
    isLoading: connectionsQuery.isLoading,
    isFetching: connectionsQuery.isFetching,
    isError: connectionsQuery.isError,
    error: connectionsQuery.error,
    refetch: connectionsQuery.refetch,
    disconnect: disconnectMutation.mutate,
    sync: syncMutation.mutate,
    syncAll: () => syncMutation.mutate(undefined),
    isDisconnecting: disconnectMutation.isPending,
    isSyncing: syncMutation.isPending,
  };
}
