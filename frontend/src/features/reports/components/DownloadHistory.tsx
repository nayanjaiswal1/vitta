import { Download, Loader2, Trash2 } from 'lucide-react';
import { Badge, Skeleton } from '@/design-system';
import { Button } from '@/components/ui/button';
import { useGeneratedReports } from '../hooks/useReports';
import { FORMAT_LABEL } from '../config/reportMeta';
import type { GeneratedReport, Report } from '../types';

const fileNameOf = (file: GeneratedReport) =>
  file.filePath?.split(/[\\/]/).pop() || `report.${file.format === 'excel' ? 'xlsx' : file.format}`;

const sizeOf = (bytes?: string | null) => {
  const n = Number(bytes);
  if (!n) return '';
  return n < 1024 * 1024
    ? `${Math.max(1, Math.round(n / 1024))} KB`
    : `${(n / 1024 / 1024).toFixed(1)} MB`;
};

/** Files made for one report, newest first. */
export default function DownloadHistory({ report }: { report: Report }) {
  const { files, isLoading, remove, download } = useGeneratedReports(report.id);

  if (isLoading) return <Skeleton className="h-32 w-full" />;

  if (files.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        No downloads yet. Use Download on the report to make a PDF, Excel or CSV file.
      </p>
    );
  }

  return (
    <ul className="max-h-[60vh] divide-y overflow-y-auto rounded-lg border">
      {files.map((file) => {
        const busy = file.status === 'pending' || file.status === 'generating';
        return (
          <li key={file.id} className="flex items-center gap-3 px-3 py-2.5">
            <Badge variant="muted" className="w-12 justify-center">
              {FORMAT_LABEL[file.format]}
            </Badge>
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                {new Date(file.createdAt).toLocaleString(undefined, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
                {file.status === 'completed' && (
                  <span className="text-muted-foreground"> · {sizeOf(file.fileSizeBytes)}</span>
                )}
              </p>
              {busy && (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" /> Preparing…
                </p>
              )}
              {file.status === 'failed' && (
                <p className="truncate text-xs text-destructive" title={file.errorMessage ?? ''}>
                  Failed{file.errorMessage ? `: ${file.errorMessage}` : ''}
                </p>
              )}
            </div>
            {file.status === 'completed' && (
              <Button
                size="sm"
                variant="ghost"
                aria-label="Download file"
                onClick={() => download(file, fileNameOf(file))}
              >
                <Download className="h-4 w-4" />
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              aria-label="Delete file"
              disabled={remove.isPending}
              onClick={() => remove.mutate(file.id)}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
