import { useState } from 'react';
import { AlertCircle, Download } from 'lucide-react';
import { Badge, Skeleton } from '@/design-system';
import { MonthInput } from '@/components/ui/month-input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCurrency } from '@/hooks/useCurrency';
import { useDownloadReport, useReportPreview } from '../hooks/useReports';
import {
  DOWNLOAD_FORMATS,
  KIND_META,
  formatValue,
  humanize,
  isMonthly,
  isNumeric,
  valueKind,
} from '../config/reportMeta';
import ReportChart from './ReportChart';
import type { MonthlyReview, Report } from '../types';

const RATING_VARIANT: Record<MonthlyReview['rating'], 'success' | 'info' | 'warning' | 'error'> = {
  Excellent: 'success',
  Good: 'info',
  Fair: 'warning',
  'Needs attention': 'error',
};

const HIDDEN_COLUMNS = new Set(['id']);
/** Matches the server's preview cap (`PREVIEW_ROW_LIMIT` in reports.service.ts). */
const PREVIEW_ROW_LIMIT = 200;

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function DownloadMenu({
  report,
  month,
  size = 'sm',
}: {
  report: Report;
  month?: string;
  size?: 'sm' | 'default';
}) {
  const download = useDownloadReport();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={size} disabled={download.isPending}>
          <Download className="mr-1.5 h-4 w-4" />
          {download.isPending ? 'Preparing…' : 'Download'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {DOWNLOAD_FORMATS.map((f) => (
          <DropdownMenuItem
            key={f.value}
            onClick={() => download.mutate({ report, format: f.value, month })}
          >
            {f.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function ReportPreview({ report }: { report: Report }) {
  const monthly = isMonthly(report);
  const [month, setMonth] = useState('');
  const { data, isLoading, isFetching, error } = useReportPreview(report.id, month || undefined);
  const { formatLocale } = useCurrency();
  const fmt = (key: string, value: unknown) => formatValue(key, value, formatLocale);

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        This report could not be loaded. Try again in a moment.
      </div>
    );
  }

  const range = data.metadata?.dataRange;
  const summary = Object.entries(data.summary ?? {}).filter(([, v]) => v !== null && v !== '');
  const rows = data.details ?? [];
  const columns = rows.length ? Object.keys(rows[0]).filter((k) => !HIDDEN_COLUMNS.has(k)) : [];
  // A column's kind comes from its first non-empty value (the first row may be blank).
  const numericColumns = new Set(
    columns.filter((k) => isNumeric(k, rows.find((r) => r[k] !== null && r[k] !== undefined)?.[k])),
  );

  return (
    <div className={`space-y-5 transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-muted-foreground">
          {KIND_META[report.kind]?.snapshot
            ? 'As of today'
            : range && `${fmtDate(range.start)} – ${fmtDate(range.end)}`}
        </p>
        {monthly && (
          <MonthInput
            aria-label="Month"
            value={month || String(range?.start ?? '').slice(0, 7)}
            onChange={setMonth}
          />
        )}
        <DownloadMenu report={report} month={monthly ? month || undefined : undefined} />
      </div>

      {summary.length > 0 && (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3 lg:grid-cols-4">
          {summary.map(([key, value]) => (
            <div key={key} className="bg-card p-3">
              <dt className="text-xs text-muted-foreground">{humanize(key)}</dt>
              <dd
                className={`mt-0.5 text-lg font-semibold tabular-nums ${
                  valueKind(key, value) === 'money' && (value as number) < 0
                    ? 'text-destructive'
                    : ''
                }`}
              >
                {fmt(key, value)}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {data.review && (
        <section className="rounded-lg border p-4">
          <div className="mb-3 flex items-center gap-2">
            <h4 className="font-medium">Financial health</h4>
            <span className="text-lg font-semibold tabular-nums">{data.review.score}/100</span>
            <Badge variant={RATING_VARIANT[data.review.rating]}>{data.review.rating}</Badge>
          </div>
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <ul className="list-disc space-y-1 pl-5">
              {data.review.highlights.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <div>
              <p className="mb-1 font-medium">What to do next</p>
              <ul className="list-disc space-y-1 pl-5">
                {data.review.suggestions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <ReportChart rows={rows} />

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h4 className="font-medium">{KIND_META[report.kind]?.rowsTitle ?? 'Details'}</h4>
          {rows.length >= PREVIEW_ROW_LIMIT && (
            <span className="text-xs text-muted-foreground">
              First {rows.length} rows · download for all
            </span>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nothing to show for this period.
          </p>
        ) : (
          <div className="max-h-[420px] overflow-auto rounded-lg border">
            <Table>
              <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                  {columns.map((key) => (
                    <TableHead key={key} className={numericColumns.has(key) ? 'text-right' : ''}>
                      {humanize(key)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow key={i}>
                    {columns.map((key) => (
                      <TableCell
                        key={key}
                        className={
                          numericColumns.has(key) ? 'whitespace-nowrap text-right tabular-nums' : ''
                        }
                      >
                        {fmt(key, row[key])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {data.expenses && data.expenses.length > 0 && (
        <section>
          <h4 className="mb-2 font-medium">Every expense ({data.expenses.length})</h4>
          <div className="max-h-[420px] overflow-auto rounded-lg border">
            <Table>
              <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.expenses.map((e, i) => (
                  <TableRow key={i}>
                    <TableCell className="whitespace-nowrap">{fmtDate(e.date)}</TableCell>
                    <TableCell>{e.description}</TableCell>
                    <TableCell>{e.category}</TableCell>
                    <TableCell>{e.account}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatLocale(e.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  );
}
