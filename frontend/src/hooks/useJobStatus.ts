import { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '@/services/api';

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
 * Hook to poll job status from background queue
 */
export function useJobStatus({
  jobId,
  enabled = true,
  pollInterval = 2000, // 2 seconds default
  onCompleted,
  onFailed,
  onProgress,
}: UseJobStatusOptions) {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const previousProgressRef = useRef<number>(0);

  const fetchStatus = useCallback(async () => {
    if (!jobId) return;

    try {
      const response = await apiClient.get(`/document-processing/job/${jobId}`);
      const data: JobStatusData = response.data;

      setStatus(data.status);
      setProgress(data.progress || 0);

      // Call onProgress callback if progress changed
      if (data.progress !== previousProgressRef.current) {
        previousProgressRef.current = data.progress || 0;
        onProgress?.(data.progress || 0);
      }

      // Handle completion
      if (data.status === 'completed') {
        setResult(data.result);
        setIsPolling(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        onCompleted?.(data.result);
      }

      // Handle failure
      if (data.status === 'failed') {
        setError(data.failedReason || 'Job failed');
        setIsPolling(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        onFailed?.(data.failedReason || 'Job failed');
      }
    } catch (err: any) {
      console.error('Error fetching job status:', err);
      setError(err.message);
      setIsPolling(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [jobId, onCompleted, onFailed, onProgress]);

  // Start polling when jobId is set and enabled
  useEffect(() => {
    if (!jobId || !enabled) {
      return;
    }

    // Fetch immediately
    fetchStatus();

    // Set up polling interval
    setIsPolling(true);
    intervalRef.current = setInterval(() => {
      fetchStatus();
    }, pollInterval);

    // Cleanup on unmount or when jobId changes
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setIsPolling(false);
    };
  }, [jobId, enabled, pollInterval, fetchStatus]);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const restartPolling = useCallback(() => {
    if (jobId && !intervalRef.current) {
      setIsPolling(true);
      fetchStatus();
      intervalRef.current = setInterval(() => {
        fetchStatus();
      }, pollInterval);
    }
  }, [jobId, pollInterval, fetchStatus]);

  return {
    status,
    progress,
    result,
    error,
    isPolling,
    stopPolling,
    restartPolling,
    refetch: fetchStatus,
  };
}
