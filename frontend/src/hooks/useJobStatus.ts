import { useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@services/api';

export type JobStatus = 'waiting' | 'active' | 'completed' | 'failed' | 'delayed';

export interface JobStatusData {
  id: string;
  status: JobStatus;
  progress: number;
  result?: any;
  failedReason?: string;
  data?: {
    fileName: string;
    userId: string;
  };
}

export interface UseJobStatusOptions {
  jobId: string | null;
  enabled?: boolean;
  pollInterval?: number; // milliseconds
  onCompleted?: (result: any) => void;
  onFailed?: (reason: string) => void;
  onProgress?: (progress: number) => void;
}

/**
 * Hook to poll job status from background queue using React Query
 */
export function useJobStatus({
  jobId,
  enabled = true,
  pollInterval = 2000, // 2 seconds default
  onCompleted,
  onFailed,
  onProgress,
}: UseJobStatusOptions) {
  const previousProgressRef = useRef<number>(0);
  const hasCompletedRef = useRef(false);
  const hasFailedRef = useRef(false);

  // Reset refs when jobId changes
  useEffect(() => {
    previousProgressRef.current = 0;
    hasCompletedRef.current = false;
    hasFailedRef.current = false;
  }, [jobId]);

  const {
    data,
    error,
    refetch,
    isLoading,
    isFetching,
  } = useQuery<JobStatusData>({
    queryKey: ['job-status', jobId],
    queryFn: () => api.get(`/document-processing/job/${jobId}`),
    enabled: enabled && !!jobId,
    refetchInterval: (query) => {
      const data = query.state.data;
      // Stop polling if job is completed or failed
      if (data?.status === 'completed' || data?.status === 'failed') {
        return false;
      }
      return pollInterval;
    },
    retry: 3,
    retryDelay: 1000,
  });

  // Handle progress updates
  useEffect(() => {
    if (data?.progress !== undefined && data.progress !== previousProgressRef.current) {
      previousProgressRef.current = data.progress;
      onProgress?.(data.progress);
    }
  }, [data?.progress, onProgress]);

  // Handle completion
  useEffect(() => {
    if (data?.status === 'completed' && !hasCompletedRef.current) {
      hasCompletedRef.current = true;
      onCompleted?.(data.result);
    }
  }, [data?.status, data?.result, onCompleted]);

  // Handle failure
  useEffect(() => {
    if (data?.status === 'failed' && !hasFailedRef.current) {
      hasFailedRef.current = true;
      onFailed?.(data.failedReason || 'Job failed');
    }
  }, [data?.status, data?.failedReason, onFailed]);

  return {
    status: data?.status ?? null,
    progress: data?.progress ?? 0,
    result: data?.result ?? null,
    error: error ? String(error) : data?.failedReason ?? null,
    isPolling: isFetching && (data?.status === 'waiting' || data?.status === 'active'),
    isLoading,
    stopPolling: () => {
      // React Query will automatically stop polling when status is completed/failed
    },
    restartPolling: refetch,
    refetch,
  };
}
