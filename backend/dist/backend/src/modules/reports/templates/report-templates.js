"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REPORT_TEMPLATES = void 0;
exports.getTemplateByType = getTemplateByType;
exports.getTemplatesByCategory = getTemplatesByCategory;
exports.getAllTemplates = getAllTemplates;
const entities_1 = require("../../../database/entities");
const date_fns_1 = require("date-fns");
const now = new Date();
const currentMonthStart = (0, date_fns_1.startOfMonth)(now);
const currentMonthEnd = (0, date_fns_1.endOfMonth)(now);
const currentYearStart = (0, date_fns_1.startOfYear)(now);
const currentYearEnd = (0, date_fns_1.endOfYear)(now);
exports.REPORT_TEMPLATES = [
    {
        kind: entities_1.ReportKind.MONTHLY_SUMMARY,
        name: 'Monthly Financial Summary',
        description: 'Comprehensive overview of income, expenses, and savings for the current month',
        category: 'financial',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentMonthStart.toISOString(),
                    end: currentMonthEnd.toISOString(),
                },
            },
            groupBy: ['category'],
            includeCharts: true,
            chartTypes: ['pie', 'bar'],
        },
    },
    {
        kind: entities_1.ReportKind.TAX_REPORT,
        name: 'Tax Report',
        description: 'Income and deductible expenses by category for tax preparation',
        category: 'financial',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentYearStart.toISOString(),
                    end: currentYearEnd.toISOString(),
                },
            },
            groupBy: ['category'],
            includeCharts: true,
            chartTypes: ['bar'],
        },
    },
    {
        kind: entities_1.ReportKind.YEAR_OVER_YEAR,
        name: 'Year-over-Year Comparison',
        description: 'Compare financial performance with the previous year',
        category: 'comparison',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentYearStart.toISOString(),
                    end: currentYearEnd.toISOString(),
                },
            },
            comparison: { type: 'year_over_year', periods: 2 },
            includeCharts: true,
            chartTypes: ['bar', 'line'],
        },
    },
    {
        kind: entities_1.ReportKind.MONTH_OVER_MONTH,
        name: 'Month-over-Month Comparison',
        description: 'Track monthly trends in income and expenses',
        category: 'comparison',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentMonthStart.toISOString(),
                    end: currentMonthEnd.toISOString(),
                },
            },
            comparison: { type: 'month_over_month', periods: 6 },
            includeCharts: true,
            chartTypes: ['line'],
        },
    },
    {
        kind: entities_1.ReportKind.QUARTER_OVER_QUARTER,
        name: 'Quarter-over-Quarter Comparison',
        description: 'Quarterly financial performance analysis',
        category: 'comparison',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentYearStart.toISOString(),
                    end: currentYearEnd.toISOString(),
                },
            },
            comparison: { type: 'quarter_over_quarter', periods: 4 },
            includeCharts: true,
            chartTypes: ['bar'],
        },
    },
    {
        kind: entities_1.ReportKind.BUDGET_VS_ACTUAL,
        name: 'Budget vs Actual Report',
        description: 'Compare actual spending against budgeted amounts by category',
        category: 'analysis',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentMonthStart.toISOString(),
                    end: currentMonthEnd.toISOString(),
                },
            },
            comparison: { type: 'budget_vs_actual' },
            groupBy: ['category'],
            includeCharts: true,
            chartTypes: ['bar'],
        },
    },
    {
        kind: entities_1.ReportKind.CATEGORY_SPENDING,
        name: 'Category Spending Analysis',
        description: 'Detailed breakdown of expenses by category',
        category: 'analysis',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentMonthStart.toISOString(),
                    end: currentMonthEnd.toISOString(),
                },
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
        kind: entities_1.ReportKind.INVESTMENT_PERFORMANCE,
        name: 'Investment Performance Report',
        description: 'Track returns and performance of all investments',
        category: 'investment',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentYearStart.toISOString(),
                    end: currentYearEnd.toISOString(),
                },
            },
            includeCharts: true,
            chartTypes: ['bar', 'line'],
        },
    },
    {
        kind: entities_1.ReportKind.LEDGER_SETTLEMENT,
        name: 'Ledger Settlement Report',
        description: 'Summary of shared expenses and settlement status',
        category: 'group',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentMonthStart.toISOString(),
                    end: currentMonthEnd.toISOString(),
                },
            },
            includeCharts: true,
            chartTypes: ['bar'],
        },
    },
    {
        kind: entities_1.ReportKind.CASH_FLOW,
        name: 'Cash Flow Report',
        description: 'Track cash inflows and outflows over time',
        category: 'financial',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentMonthStart.toISOString(),
                    end: currentMonthEnd.toISOString(),
                },
            },
            groupBy: ['type'],
            includeCharts: true,
            chartTypes: ['line', 'bar'],
        },
    },
    {
        kind: entities_1.ReportKind.NET_WORTH,
        name: 'Net Worth Statement',
        description: 'Comprehensive view of assets, liabilities, and net worth',
        category: 'financial',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: now.toISOString(),
                    end: now.toISOString(),
                },
            },
            includeCharts: true,
            chartTypes: ['pie', 'bar'],
        },
    },
    {
        kind: entities_1.ReportKind.PROFIT_LOSS,
        name: 'Profit & Loss Statement',
        description: 'Income statement showing revenue, expenses, and net profit',
        category: 'financial',
        defaultConfig: {
            filters: {
                dateRange: {
                    start: currentMonthStart.toISOString(),
                    end: currentMonthEnd.toISOString(),
                },
            },
            groupBy: ['category', 'type'],
            includeCharts: true,
            chartTypes: ['bar'],
        },
    },
];
function getTemplateByType(kind) {
    return exports.REPORT_TEMPLATES.find((t) => t.kind === kind);
}
function getTemplatesByCategory(category) {
    return exports.REPORT_TEMPLATES.filter((t) => t.category === category);
}
function getAllTemplates() {
    return exports.REPORT_TEMPLATES;
}
//# sourceMappingURL=report-templates.js.map