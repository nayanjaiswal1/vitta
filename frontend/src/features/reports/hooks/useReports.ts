import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reportsApi } from '@services/api';
import {
  Report,
  GeneratedReport,
  CreateReportDto,
  UpdateReportDto,
  GenerateReportDto,
  QueryReportsDto,
} from '../types';
import { toast } from 'react-hot-toast';

/**
 * Hook for managing reports with full CRUD operations plus custom actions
 * Uses React Query best practices with proper error handling and cache invalidation
 */
export const useReports = (query?: QueryReportsDto) => {
  const queryClient = useQueryClient();

  // Fetch reports with query parameters
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['reports', query],
    queryFn: () => reportsApi.getReports(query),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateReportDto) => reportsApi.createReport(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report created successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to create report';
      toast.error(message);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateReportDto }) =>
      reportsApi.updateReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report updated successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to update report';
      toast.error(message);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => reportsApi.deleteReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['generatedReports'] });
      toast.success('Report deleted successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to delete report';
      toast.error(message);
    },
  });

  // Duplicate mutation
  const duplicateMutation = useMutation({
    mutationFn: (id: string) => reportsApi.duplicateReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report duplicated successfully');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to duplicate report';
      toast.error(message);
    },
  });

  // Toggle favorite mutation with optimistic update
  const toggleFavoriteMutation = useMutation({
    mutationFn: (id: string) => reportsApi.toggleFavorite(id),
    onMutate: async (id: string) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['reports'] });

      // Snapshot previous value
      const previousData = queryClient.getQueryData(['reports', query]);

      // Optimistically update
      queryClient.setQueryData(['reports', query], (old: any) => {
        if (!old?.reports) return old;
        return {
          ...old,
          reports: old.reports.map((report: Report) =>
            report.id === id ? { ...report, isFavorite: !report.isFavorite } : report,
          ),
        };
      });

      return { previousData };
    },
    onError: (error: any, id, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(['reports', query], context.previousData);
      }
      const message = error.response?.data?.message || 'Failed to update favorite status';
      toast.error(message);
    },
    onSettled: () => {
      // Always refetch after mutation
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });

  return {
    reports: data?.reports || [],
    total: data?.total || 0,
    isLoading,
    error,
    refetch,
    createReport: createMutation.mutate,
    updateReport: updateMutation.mutate,
    deleteReport: deleteMutation.mutate,
    duplicateReport: duplicateMutation.mutate,
    toggleFavorite: toggleFavoriteMutation.mutate,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isDuplicating: duplicateMutation.isPending,
    isTogglingFavorite: toggleFavoriteMutation.isPending,
  };
};

/**
 * Hook for managing a single report with generate and preview functionality
 */
export const useReport = (id: string, month?: string) => {
  const queryClient = useQueryClient();

  const {
    data: report,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['report', id],
    queryFn: () => reportsApi.getReport(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const generateMutation = useMutation({
    mutationFn: (data: GenerateReportDto) => reportsApi.generateReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['generatedReports', id] });
      toast.success('Report generation started');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to generate report';
      toast.error(message);
    },
  });

  const previewQuery = useQuery({
    queryKey: ['reportPreview', id, month],
    queryFn: () => reportsApi.previewReport(id, month),
    enabled: false, // Manual trigger
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  return {
    report,
    isLoading,
    error,
    refetch,
    generateReport: generateMutation.mutate,
    isGenerating: generateMutation.isPending,
    preview: previewQuery.data,
    loadPreview: previewQuery.refetch,
    isLoadingPreview: previewQuery.isFetching,
  };
};

/**
 * Hook for managing generated reports with auto-refresh for pending reports
 * and file download functionality
 */
export const useGeneratedReports = (reportId: string) => {
  const queryClient = useQueryClient();

  const {
    data: generatedReports,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['generatedReports', reportId],
    queryFn: () => reportsApi.getGeneratedReports(reportId),
    enabled: !!reportId,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: (query) => {
      // Auto-refresh if there are pending/generating reports
      const hasPending = query.state.data?.some(
        (r: GeneratedReport) => r.status === 'pending' || r.status === 'generating',
      );
      return hasPending ? 3000 : false;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => reportsApi.deleteGeneratedReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['generatedReports', reportId] });
      toast.success('Generated report deleted');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to delete generated report';
      toast.error(message);
    },
  });

  const downloadReport = async (id: string, fileName: string) => {
    try {
      const blob = await reportsApi.downloadGeneratedReport(id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded successfully');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to download report';
      toast.error(message);
    }
  };

  return {
    generatedReports: generatedReports || [],
    isLoading,
    error,
    refetch,
    deleteGeneratedReport: deleteMutation.mutate,
    downloadReport,
    isDeleting: deleteMutation.isPending,
  };
};

/**
 * Hook for managing report templates with create-from-template functionality
 */
export const useReportTemplates = () => {
  const queryClient = useQueryClient();

  const {
    data: templates,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['reportTemplates'],
    queryFn: () => reportsApi.getTemplates(),
    staleTime: 10 * 60 * 1000, // 10 minutes (templates rarely change)
  });

  const createFromTemplateMutation = useMutation({
    mutationFn: ({ type, name }: { type: string; name?: string }) =>
      reportsApi.createFromTemplate(type, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report created from template');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to create report from template';
      toast.error(message);
    },
  });

  return {
    templates: templates || [],
    isLoading,
    error,
    createFromTemplate: createFromTemplateMutation.mutate,
    isCreating: createFromTemplateMutation.isPending,
  };
};
