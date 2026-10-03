export type ReportKind =
  | 'custom'
  | 'monthly_summary'
  | 'tax_report'
  | 'year_over_year'
  | 'month_over_month'
  | 'quarter_over_quarter'
  | 'budget_vs_actual'
  | 'category_spending'
  | 'investment_performance'
  | 'ledger_settlement'
  | 'cash_flow'
  | 'net_worth'
  | 'profit_loss';

export type ReportFormat = 'pdf' | 'excel' | 'csv' | 'json';

export type ReportPeriod = 'month' | 'year';

export interface ReportConfig {
  /** Relative to the day the report runs; ignored when `filters.dateRange` is set. */
  period?: ReportPeriod;
  filters?: { dateRange?: { start: string; end: string } } & Record<string, unknown>;
  [key: string]: unknown;
}

export interface Report {
  id: string;
  name: string;
  kind: ReportKind;
  format: ReportFormat;
  config: ReportConfig | null;
  isScheduled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GeneratedReport {
  id: string;
  reportId: string;
  format: ReportFormat;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  filePath?: string | null;
  fileSizeBytes?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  completedAt?: string | null;
  expiresAt?: string | null;
}

export interface ReportTemplate {
  kind: ReportKind;
  name: string;
  description: string;
  defaultConfig: ReportConfig;
  category: 'financial' | 'comparison' | 'analysis' | 'investment' | 'group';
}

export interface UpdateReportDto {
  name?: string;
  config?: ReportConfig;
}

export interface GenerateReportDto {
  format: ReportFormat;
  /** YYYY-MM: run a monthly report for that month. */
  month?: string;
  /** One-off period for this file only; the saved report is unchanged. */
  overrideConfig?: { period: ReportPeriod };
}

/** Monthly summary: rule-based health score and advice for the month. */
export interface MonthlyReview {
  score: number;
  rating: 'Excellent' | 'Good' | 'Fair' | 'Needs attention';
  highlights: string[];
  suggestions: string[];
}

export interface ReportData {
  /** Flat figures (nested ones are flattened by the server). */
  summary: Record<string, unknown>;
  /** Rows; sectioned reports carry a `section` column. Capped in previews. */
  details: Record<string, unknown>[];
  review?: MonthlyReview;
  /** Monthly summary: every expense of the month, newest first. */
  expenses?: Array<{
    date: string;
    description: string;
    category: string;
    account: string;
    amount: number;
  }>;
  metadata: {
    generatedAt: string;
    dataRange: { start: string; end: string };
    recordCount: number;
  };
}
