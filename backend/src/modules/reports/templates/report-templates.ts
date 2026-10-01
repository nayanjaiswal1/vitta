import { ReportKind } from '@database/entities';

export interface ReportTemplate {
  kind: ReportKind;
  name: string;
  description: string;
  /** `period` ('month' | 'year') is relative to the day the report runs. */
  defaultConfig: Record<string, any>;
  category: 'financial' | 'comparison' | 'analysis' | 'investment' | 'group';
}

export const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    kind: ReportKind.MONTHLY_SUMMARY,
    name: 'Monthly Financial Summary',
    description: 'Comprehensive overview of income, expenses, and savings for the current month',
    category: 'financial',
    defaultConfig: {
      period: 'month',
      groupBy: ['category'],
      includeCharts: true,
      chartTypes: ['pie', 'bar'],
    },
  },
  {
    kind: ReportKind.TAX_REPORT,
    name: 'Tax Report',
    description: 'Income and deductible expenses by category for tax preparation',
    category: 'financial',
    defaultConfig: {
      period: 'year',
      groupBy: ['category'],
      includeCharts: true,
      chartTypes: ['bar'],
    },
  },
  {
    kind: ReportKind.YEAR_OVER_YEAR,
    name: 'Year-over-Year Comparison',
    description: 'Compare financial performance with the previous year',
    category: 'comparison',
    defaultConfig: {
      period: 'year',
      comparison: { type: 'year_over_year', periods: 2 },
      includeCharts: true,
      chartTypes: ['bar', 'line'],
    },
  },
  {
    kind: ReportKind.MONTH_OVER_MONTH,
    name: 'Month-over-Month Comparison',
    description: 'Track monthly trends in income and expenses',
    category: 'comparison',
    defaultConfig: {
      period: 'month',
      comparison: { type: 'month_over_month', periods: 6 },
      includeCharts: true,
      chartTypes: ['line'],
    },
  },
  {
    kind: ReportKind.QUARTER_OVER_QUARTER,
    name: 'Quarter-over-Quarter Comparison',
    description: 'Quarterly financial performance analysis',
    category: 'comparison',
    defaultConfig: {
      period: 'year',
      comparison: { type: 'quarter_over_quarter', periods: 4 },
      includeCharts: true,
      chartTypes: ['bar'],
    },
  },
  {
    kind: ReportKind.BUDGET_VS_ACTUAL,
    name: 'Budget vs Actual Report',
    description: 'Compare actual spending against budgeted amounts by category',
    category: 'analysis',
    defaultConfig: {
      period: 'month',
      comparison: { type: 'budget_vs_actual' },
      groupBy: ['category'],
      includeCharts: true,
      chartTypes: ['bar'],
    },
  },
  {
    kind: ReportKind.CATEGORY_SPENDING,
    name: 'Category Spending Analysis',
    description: 'Detailed breakdown of expenses by category',
    category: 'analysis',
    defaultConfig: {
      period: 'month',
      filters: {
        transactionTypes: ['expense'],
      },
      groupBy: ['category'],
      sortBy: 'amount',
      sortOrder: 'desc',
      includeCharts: true,
      chartTypes: ['pie', 'bar'],
    },
  },
  {
    kind: ReportKind.INVESTMENT_PERFORMANCE,
    name: 'Investment Performance Report',
    description: 'Track returns and performance of all investments',
    category: 'investment',
    defaultConfig: {
      period: 'year',
      includeCharts: true,
      chartTypes: ['bar', 'line'],
    },
  },
  {
    kind: ReportKind.LEDGER_SETTLEMENT,
    name: 'Ledger Settlement Report',
    description: 'Summary of shared expenses and settlement status',
    category: 'group',
    defaultConfig: {
      period: 'month',
      includeCharts: true,
      chartTypes: ['bar'],
    },
  },
  {
    kind: ReportKind.CASH_FLOW,
    name: 'Cash Flow Report',
    description: 'Track cash inflows and outflows over time',
    category: 'financial',
    defaultConfig: {
      period: 'month',
      groupBy: ['type'],
      includeCharts: true,
      chartTypes: ['line', 'bar'],
    },
  },
  {
    kind: ReportKind.NET_WORTH,
    name: 'Net Worth Statement',
    description: 'Comprehensive view of assets, liabilities, and net worth',
    category: 'financial',
    defaultConfig: {
      period: 'month',
      includeCharts: true,
      chartTypes: ['pie', 'bar'],
    },
  },
  {
    kind: ReportKind.PROFIT_LOSS,
    name: 'Profit & Loss Statement',
    description: 'Income statement showing revenue, expenses, and net profit',
    category: 'financial',
    defaultConfig: {
      period: 'month',
      groupBy: ['category', 'type'],
      includeCharts: true,
      chartTypes: ['bar'],
    },
  },
];

export function getTemplateByType(kind: ReportKind): ReportTemplate | undefined {
  return REPORT_TEMPLATES.find((t) => t.kind === kind);
}

export function getTemplatesByCategory(category: string): ReportTemplate[] {
  return REPORT_TEMPLATES.filter((t) => t.category === category);
}

export function getAllTemplates(): ReportTemplate[] {
  return REPORT_TEMPLATES;
}
