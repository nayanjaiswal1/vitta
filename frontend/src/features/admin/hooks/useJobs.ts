import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { jobsApi } from '../api/jobs.api';
import { JobQuery, QueueAction } from '../types';
import { toast } from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ApiError } from '@/types/entities';

/**
 * Unified hook for job management with all queries and mutations
 * Provides a centralized interface for job operations
 */
export const useJobsManagement = (query?: JobQuery) => {
  const queryClient = useQueryClient();

  // Query: Get all jobs with filters
  const jobsQuery = useQuery({
    queryKey: ['jobs', query],
    queryFn: () => jobsApi.getJobs(query || {}),
    enabled: !!query,
    staleTime: 30 * 1000, // 30 seconds
  });

  // Query: Get job statistics
  const statisticsQuery = useQuery({
    queryKey: ['job-statistics'],
    queryFn: () => jobsApi.getStatistics(),
    refetchInterval: 10000, // Refresh every 10 seconds
    staleTime: 5 * 1000, // 5 seconds
  });

  // Query: Get all queues
  const queuesQuery = useQuery({
    queryKey: ['queues'],
    queryFn: () => jobsApi.getQueues(),
    staleTime: 60 * 1000, // 1 minute
  });

  // Mutation: Retry job
  const retryJobMutation = useMutation({
    mutationFn: ({ id, resetAttempts }: { id: string; resetAttempts?: boolean }) =>
      jobsApi.retryJob(id, resetAttempts),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job-statistics'] });
      toast.success('Job retried successfully');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error.response?.data?.message || 'Failed to retry job';
      toast.error(message);
    },
  });

  // Mutation: Cancel job
  const cancelJobMutation = useMutation({
    mutationFn: (id: string) => jobsApi.cancelJob(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job-statistics'] });
      toast.success('Job cancelled successfully');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error.response?.data?.message || 'Failed to cancel job';
      toast.error(message);
    },
  });

  // Mutation: Control queue (pause, resume, etc.)
  const controlQueueMutation = useMutation({
    mutationFn: ({
      queueName,
      action,
      grace,
    }: {
      queueName: string;
      action: QueueAction;
      grace?: number;
    }) => jobsApi.controlQueue(queueName, action, grace),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['queue-status', variables.queueName] });
      queryClient.invalidateQueries({ queryKey: ['queues'] });
      toast.success(`Queue ${variables.action} successful`);
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error.response?.data?.message || 'Failed to control queue';
      toast.error(message);
    },
  });

  // Mutation: Clean old jobs
  const cleanJobsMutation = useMutation({
    mutationFn: ({ olderThanDays, status }: { olderThanDays?: number; status?: string }) =>
      jobsApi.cleanJobs(olderThanDays, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job-statistics'] });
      toast.success('Jobs cleaned successfully');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error.response?.data?.message || 'Failed to clean jobs';
      toast.error(message);
    },
  });

  // Mutation: Check for stuck jobs
  const checkStuckJobsMutation = useMutation({
    mutationFn: () => jobsApi.checkStuckJobs(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job-statistics'] });
      toast.success('Stuck jobs check completed');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error.response?.data?.message || 'Failed to check stuck jobs';
      toast.error(message);
    },
  });

  return {
    // Query data
    jobs: jobsQuery.data,
    isLoadingJobs: jobsQuery.isLoading,
    jobsError: jobsQuery.error,
    refetchJobs: jobsQuery.refetch,

    statistics: statisticsQuery.data,
    isLoadingStatistics: statisticsQuery.isLoading,
    statisticsError: statisticsQuery.error,

    queues: queuesQuery.data,
    isLoadingQueues: queuesQuery.isLoading,
    queuesError: queuesQuery.error,

    // Mutation functions
    retryJob: retryJobMutation.mutate,
    cancelJob: cancelJobMutation.mutate,
    controlQueue: controlQueueMutation.mutate,
    cleanJobs: cleanJobsMutation.mutate,
    checkStuckJobs: checkStuckJobsMutation.mutate,

    // Mutation states
    isRetrying: retryJobMutation.isPending,
    isCancelling: cancelJobMutation.isPending,
    isControllingQueue: controlQueueMutation.isPending,
    isCleaning: cleanJobsMutation.isPending,
    isCheckingStuck: checkStuckJobsMutation.isPending,
  };
};

/**
 * Hook for fetching a single job by ID with logs
 */
export const useJob = (id: string) => {
  const jobQuery = useQuery({
    queryKey: ['job', id],
    queryFn: () => jobsApi.getJobById(id),
    enabled: !!id,
    staleTime: 10 * 1000, // 10 seconds
  });

  const logsQuery = useQuery({
    queryKey: ['job-logs', id],
    queryFn: () => jobsApi.getJobLogs(id),
    enabled: !!id,
    refetchInterval: 5000, // Refresh logs every 5 seconds
    staleTime: 5 * 1000, // 5 seconds
  });

  return {
    job: jobQuery.data,
    isLoadingJob: jobQuery.isLoading,
    jobError: jobQuery.error,
    refetchJob: jobQuery.refetch,

    logs: logsQuery.data,
    isLoadingLogs: logsQuery.isLoading,
    logsError: logsQuery.error,
    refetchLogs: logsQuery.refetch,
  };
};

/**
 * Hook for fetching queue status with real-time updates
 */
export const useQueueStatus = (queueName: string) => {
  return useQuery({
    queryKey: ['queue-status', queueName],
    queryFn: () => jobsApi.getQueueStatus(queueName),
    enabled: !!queueName,
    refetchInterval: 5000, // Refresh every 5 seconds
    staleTime: 5 * 1000, // 5 seconds
  });
};

// Legacy exports for backward compatibility
export const useJobs = (query: JobQuery) => {
  return useQuery({
    queryKey: ['jobs', query],
    queryFn: () => jobsApi.getJobs(query),
    staleTime: 30 * 1000,
  });
};

export const useJobById = (id: string) => {
  return useQuery({
    queryKey: ['job', id],
    queryFn: () => jobsApi.getJobById(id),
    enabled: !!id,
    staleTime: 10 * 1000,
  });
};

export const useJobLogs = (id: string) => {
  return useQuery({
    queryKey: ['job-logs', id],
    queryFn: () => jobsApi.getJobLogs(id),
    enabled: !!id,
    refetchInterval: 5000,
    staleTime: 5 * 1000,
  });
};

export const useJobStatistics = () => {
  return useQuery({
    queryKey: ['job-statistics'],
    queryFn: () => jobsApi.getStatistics(),
    refetchInterval: 10000,
    staleTime: 5 * 1000,
  });
};

export const useQueues = () => {
  return useQuery({
    queryKey: ['queues'],
    queryFn: () => jobsApi.getQueues(),
    staleTime: 60 * 1000,
  });
};

export const useRetryJob = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resetAttempts }: { id: string; resetAttempts?: boolean }) =>
      jobsApi.retryJob(id, resetAttempts),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job-statistics'] });
      toast.success('Job retried successfully');
    },
    onError: (error: AxiosError<ApiError>) => {
      toast.error(error.response?.data?.message || 'Failed to retry job');
    },
  });
};

export const useCancelJob = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => jobsApi.cancelJob(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job-statistics'] });
      toast.success('Job cancelled successfully');
    },
    onError: (error: AxiosError<ApiError>) => {
      toast.error(error.response?.data?.message || 'Failed to cancel job');
    },
  });
};

export const useControlQueue = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      queueName,
      action,
      grace,
    }: {
      queueName: string;
      action: QueueAction;
      grace?: number;
    }) => jobsApi.controlQueue(queueName, action, grace),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['queue-status', variables.queueName] });
      queryClient.invalidateQueries({ queryKey: ['queues'] });
      toast.success(`Queue ${variables.action} successful`);
    },
    onError: (error: AxiosError<ApiError>) => {
      toast.error(error.response?.data?.message || 'Failed to control queue');
    },
  });
};

export const useCleanJobs = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ olderThanDays, status }: { olderThanDays?: number; status?: string }) =>
      jobsApi.cleanJobs(olderThanDays, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job-statistics'] });
      toast.success('Jobs cleaned successfully');
    },
    onError: (error: AxiosError<ApiError>) => {
      toast.error(error.response?.data?.message || 'Failed to clean jobs');
    },
  });
};

export const useCheckStuckJobs = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => jobsApi.checkStuckJobs(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job-statistics'] });
      toast.success('Stuck jobs check completed');
    },
    onError: (error: AxiosError<ApiError>) => {
      toast.error(error.response?.data?.message || 'Failed to check stuck jobs');
    },
  });
};
