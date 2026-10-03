import {
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  CalendarRange,
  FileText,
  Landmark,
  LineChart,
  PieChart,
  Receipt,
  Scale,
  Target,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { formatReportValue, reportValueKind } from '@shared/reports/format';
import type { Report, ReportFormat, ReportKind } from '../types';

interface KindMeta {
  label: string;
  icon: LucideIcon;
  /** Title of the row table in the viewer. */
  rowsTitle: string;
  /** Snapshot reports (as of today) have no period to pick. */
  snapshot?: boolean;
}

export const KIND_META: Record<ReportKind, KindMeta> = {
  monthly_summary: { label: 'Monthly review', icon: CalendarDays, rowsTitle: 'By category' },
  category_spending: { label: 'Spending', icon: PieChart, rowsTitle: 'By category' },
  budget_vs_actual: { label: 'Budgets', icon: Target, rowsTitle: 'Budgets' },
  cash_flow: { label: 'Cash flow', icon: ArrowLeftRight, rowsTitle: 'Transactions' },
  profit_loss: { label: 'Income & expenses', icon: Scale, rowsTitle: 'By category' },
  month_over_month: { label: 'Trend', icon: LineChart, rowsTitle: 'By month' },
  quarter_over_quarter: { label: 'Trend', icon: BarChart3, rowsTitle: 'By quarter' },
  year_over_year: { label: 'Comparison', icon: CalendarRange, rowsTitle: 'Details' },
  tax_report: { label: 'Tax', icon: Receipt, rowsTitle: 'By category' },
  net_worth: {
    label: 'Net worth',
    icon: Landmark,
    rowsTitle: 'Accounts & holdings',
    snapshot: true,
  },
  investment_performance: {
    label: 'Investments',
    icon: TrendingUp,
    rowsTitle: 'Holdings',
    snapshot: true,
  },
  ledger_settlement: { label: 'Shared', icon: Users, rowsTitle: 'Shared expenses' },
  custom: { label: 'Custom', icon: FileText, rowsTitle: 'Transactions' },
};

/** Formats offered for download (JSON is for developers; the API still accepts it). */
export const DOWNLOAD_FORMATS: { value: ReportFormat; label: string }[] = [
  { value: 'pdf', label: 'PDF' },
  { value: 'excel', label: 'Excel' },
  { value: 'csv', label: 'CSV' },
];

export const FORMAT_LABEL: Record<ReportFormat, string> = {
  pdf: 'PDF',
  excel: 'Excel',
  csv: 'CSV',
  json: 'JSON',
};

const FORMAT_EXT: Record<ReportFormat, string> = {
  pdf: 'pdf',
  excel: 'xlsx',
  csv: 'csv',
  json: 'json',
};

export const fileNameFor = (reportName: string, format: ReportFormat, month?: string) =>
  `${reportName.replace(/[^\w-]+/g, '_')}${month ? `_${month}` : ''}.${FORMAT_EXT[format]}`;

/** Monthly reports can be run for any month; yearly, fixed-date and snapshot ones can't. */
export const isMonthly = (report: Report) =>
  !KIND_META[report.kind]?.snapshot &&
  report.config?.period !== 'year' &&
  !report.config?.filters?.dateRange;

/** Snapshots and fixed date ranges have no month/year choice. */
export const canChangePeriod = (report: Report) =>
  !KIND_META[report.kind]?.snapshot && !report.config?.filters?.dateRange;

export function periodLabel(report: Report): string {
  if (KIND_META[report.kind]?.snapshot) return 'As of today';
  const range = report.config?.filters?.dateRange;
  if (range) {
    const fmt = (d: string) =>
      new Date(d).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    return `${fmt(range.start)} – ${fmt(range.end)}`;
  }
  return report.config?.period === 'year' ? 'Yearly' : 'Monthly';
}

export {
  humanizeKey as humanize,
  reportValueKind as valueKind,
  pickReportChart,
} from '@shared/reports/format';

/** Numbers are right-aligned in tables; labels, dates and months are not. */
export const isNumeric = (key: string, value: unknown) =>
  ['money', 'count', 'percent'].includes(reportValueKind(key, value));

export const formatValue = (key: string, value: unknown, formatMoney: (n: number) => string) =>
  formatReportValue(key, value, formatMoney);
