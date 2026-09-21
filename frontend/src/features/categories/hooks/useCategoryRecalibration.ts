import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { categoriesApi } from '@services/api';
import type { RecalibrationAction } from '@services/api/categories.api';
import { handleMutationError } from '@/utils/error-handler';

const TERMINAL_STATUSES = new Set(['completed', 'failed']);

/**
 * Drives the AI category recalibration flow: analyze (synchronous) -> apply (queues a
 * background job) -> poll the job until it settles. Applying runs as a background job
 * server-side (see backend/src/modules/categories/category-recalibration.processor.ts), so
 * this hook polls `GET /categories/recalibrate/job/:jobId` rather than waiting on the apply
 * request itself.
 */
export function useCategoryRecalibration() {
  const queryClient = useQueryClient();
  const [jobId, setJobId] = useState<string | null>(null);
  const settledJobId = useRef<string | null>(null);

  const analyzeMutation = useMutation({
    mutationFn: () => categoriesApi.analyzeRecalibration(),
    onError: (error) => handleMutationError(error, 'Failed to analyze categories'),
  });

  const applyMutation = useMutation({
    mutationFn: (actions: RecalibrationAction[]) => categoriesApi.applyRecalibration(actions),
    onSuccess: (data) => setJobId(data.jobId),
    onError: (error) => handleMutationError(error, 'Failed to queue changes'),
  });

  const jobQuery = useQuery({
    queryKey: ['categoryRecalibrationJob', jobId],
    queryFn: () => categoriesApi.getRecalibrationJob(jobId as string),
    enabled: !!jobId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && TERMINAL_STATUSES.has(status) ? false : 1500;
    },
  });

  useEffect(() => {
    const status = jobQuery.data?.status;
    if (!jobId || !status || !TERMINAL_STATUSES.has(status) || settledJobId.current === jobId) {
      return;
    }
    settledJobId.current = jobId;

    if (status === 'completed') {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      const result = jobQuery.data?.result;
      toast.success(
        result
          ? `Applied ${result.applied.length} change${result.applied.length !== 1 ? 's' : ''}` +
              (result.skipped.length ? `, skipped ${result.skipped.length}` : '')
          : 'Recalibration complete',
      );
    } else {
      toast.error(jobQuery.data?.failedReason || 'Recalibration failed');
    }
  }, [jobId, jobQuery.data, queryClient]);

  const reset = () => {
    setJobId(null);
    settledJobId.current = null;
    analyzeMutation.reset();
    applyMutation.reset();
  };

  return {
    analyze: analyzeMutation.mutate,
    analysis: analyzeMutation.data,
    isAnalyzing: analyzeMutation.isPending,
    isAnalyzeError: analyzeMutation.isError,
    apply: applyMutation.mutate,
    isQueuing: applyMutation.isPending,
    job: jobQuery.data,
    isApplyInFlight: !!jobId && (!jobQuery.data || !TERMINAL_STATUSES.has(jobQuery.data.status)),
    reset,
  };
}
