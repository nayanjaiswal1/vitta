import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { reportsApi } from '@services/api';
import type {
  GeneratedReport,
  Report,
  ReportFormat,
  ReportPeriod,
  UpdateReportDto,
} from '../types';
import { FORMAT_LABEL, fileNameFor } from '../config/reportMeta';

const REPORTS_KEY = ['reports'] as const;
const GENERATED_KEY = 'generatedReports';
const POLL_MS = 1500;
const POLL_TIMEOUT_MS = 90_000;

const errorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || error?.message || fallback;

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function useReports() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: REPORTS_KEY });

  const { data, isLoading } = useQuery({
    queryKey: REPORTS_KEY,
    queryFn: () => reportsApi.getReports(),
  });

  const addFromTemplate = useMutation({
    mutationFn: ({ kind, name }: { kind: string; name?: string }) =>
      reportsApi.createFromTemplate(kind, name),
    onSuccess: (report) => {
      invalidate();
      toast.success(`Added “${report.name}”`);
    },
    onError: (e) => toast.error(errorMessage(e, 'Could not add the report')),
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateReportDto }) =>
      reportsApi.updateReport(id, data),
    onSuccess: () => {
      invalidate();
      toast.success('Report saved');
    },
    onError: (e) => toast.error(errorMessage(e, 'Could not save the report')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => reportsApi.deleteReport(id),
    onSuccess: () => {
      invalidate();
      toast.success('Report deleted');
    },
    onError: (e) => toast.error(errorMessage(e, 'Could not delete the report')),
  });

  const duplicate = useMutation({
    mutationFn: (id: string) => reportsApi.duplicateReport(id),
    onSuccess: () => {
      invalidate();
      toast.success('Report duplicated');
    },
    onError: (e) => toast.error(errorMessage(e, 'Could not duplicate the report')),
  });

  return { reports: data?.reports ?? [], isLoading, addFromTemplate, update, remove, duplicate };
}

export function useReportTemplates() {
  const { data } = useQuery({
    queryKey: ['reportTemplates'],
    queryFn: () => reportsApi.getTemplates(),
    staleTime: Infinity,
  });
  return data ?? [];
}

/**
 * `month` (YYYY-MM) applies to monthly reports; undefined = current month. `period` is the saved
 * choice, only part of the key so each choice caches separately and a switch doesn't refetch twice.
 */
export function useReportPreview(id: string, month?: string, period?: string) {
  return useQuery({
    queryKey: ['reportPreview', id, period, month],
    queryFn: () => reportsApi.previewReport(id, month),
    enabled: !!id,
    placeholderData: (previous) => previous,
  });
}

/** Generates a file, waits until the server has written it, then saves it. */
export function useDownloadReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      report,
      format,
      month,
      period,
    }: {
      report: Report;
      format: ReportFormat;
      month?: string;
      period?: ReportPeriod;
    }) => {
      const toastId = toast.loading(`Preparing ${FORMAT_LABEL[format]}…`);
      try {
        let job: GeneratedReport = await reportsApi.generateReport(report.id, {
          format,
          month,
          overrideConfig: period ? { period } : undefined,
        });
        const deadline = Date.now() + POLL_TIMEOUT_MS;
        while (job.status === 'pending' || job.status === 'generating') {
          if (Date.now() > deadline) {
            throw new Error('Still preparing. It will appear in Download history when ready.');
          }
          await new Promise((resolve) => setTimeout(resolve, POLL_MS));
          job = await reportsApi.getGeneratedReport(job.id);
        }
        if (job.status === 'failed')
          throw new Error(job.errorMessage || 'The file could not be made');
        saveBlob(
          await reportsApi.downloadGeneratedReport(job.id),
          fileNameFor(report.name, format, month),
        );
        toast.success('Downloaded', { id: toastId });
      } catch (e) {
        toast.error(errorMessage(e, 'Download failed'), { id: toastId });
      } finally {
        queryClient.invalidateQueries({ queryKey: [GENERATED_KEY, report.id] });
      }
    },
  });
}

export function useGeneratedReports(reportId: string) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: [GENERATED_KEY, reportId],
    queryFn: () => reportsApi.getGeneratedReports(reportId),
    enabled: !!reportId,
    refetchInterval: (query) =>
      query.state.data?.some((r) => r.status === 'pending' || r.status === 'generating')
        ? 3000
        : false,
  });

  const remove = useMutation({
    mutationFn: (id: string) => reportsApi.deleteGeneratedReport(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [GENERATED_KEY, reportId] }),
    onError: (e) => toast.error(errorMessage(e, 'Could not delete the file')),
  });

  const download = async (file: GeneratedReport, fileName: string) => {
    try {
      saveBlob(await reportsApi.downloadGeneratedReport(file.id), fileName);
    } catch (e) {
      toast.error(errorMessage(e, 'Download failed'));
    }
  };

  return { files: data ?? [], isLoading, remove, download };
}
