"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REPORT_TEMPLATES = void 0;
exports.getTemplateByType = getTemplateByType;
exports.getTemplatesByCategory = getTemplatesByCategory;
exports.getAllTemplates = getAllTemplates;
const entities_1 = require("../../../database/entities");
exports.REPORT_TEMPLATES = [
    {
        kind: entities_1.ReportKind.MONTHLY_SUMMARY,
        name: 'Monthly Review',
        description: 'Income, spending and savings for a month, with a health score and tips',
        category: 'financial',
        defaultConfig: {
            period: 'month',
            groupBy: ['category'],
            includeCharts: true,
            chartTypes: ['pie', 'bar'],
        },
    },
    {
        kind: entities_1.ReportKind.TAX_REPORT,
        name: 'Tax Report',
        description: 'This year’s income by category and the tax you paid, for filing your return',
        category: 'financial',
        defaultConfig: {
            period: 'year',
            groupBy: ['category'],
            includeCharts: true,
            chartTypes: ['bar'],
        },
    },
    {
        kind: entities_1.ReportKind.YEAR_OVER_YEAR,
        name: 'Year-over-Year Comparison',
        description: 'This year’s income, spending and savings against last year',
        category: 'comparison',
        defaultConfig: {
            period: 'year',
            comparison: { type: 'year_over_year', periods: 2 },
            includeCharts: true,
            chartTypes: ['bar', 'line'],
        },
    },
    {
        kind: entities_1.ReportKind.MONTH_OVER_MONTH,
        name: 'Month-over-Month Comparison',
        description: 'Income and spending for each of the last 6 months',
        category: 'comparison',
        defaultConfig: {
            period: 'month',
            comparison: { type: 'month_over_month', periods: 6 },
            includeCharts: true,
            chartTypes: ['line'],
        },
    },
    {
        kind: entities_1.ReportKind.QUARTER_OVER_QUARTER,
        name: 'Quarter-over-Quarter Comparison',
        description: 'Income and spending for each of the last 4 quarters',
        category: 'comparison',
        defaultConfig: {
            period: 'year',
            comparison: { type: 'quarter_over_quarter', periods: 4 },
            includeCharts: true,
            chartTypes: ['bar'],
        },
    },
    {
        kind: entities_1.ReportKind.BUDGET_VS_ACTUAL,
        name: 'Budget vs Actual',
        description: 'How much of each budget you have used this month',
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
        kind: entities_1.ReportKind.CATEGORY_SPENDING,
        name: 'Spending by Category',
        description: 'Where your money went this month, largest category first',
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
        kind: entities_1.ReportKind.INVESTMENT_PERFORMANCE,
        name: 'Investment Performance',
        description: 'Invested amount, current value and gain for every holding',
        category: 'investment',
        defaultConfig: {
            period: 'year',
            includeCharts: true,
            chartTypes: ['bar', 'line'],
        },
    },
    {
        kind: entities_1.ReportKind.LEDGER_SETTLEMENT,
        name: 'Shared Expenses',
        description: 'Expenses you added to shared groups this month',
        category: 'group',
        defaultConfig: {
            period: 'month',
            includeCharts: true,
            chartTypes: ['bar'],
        },
    },
    {
        kind: entities_1.ReportKind.CASH_FLOW,
        name: 'Cash Flow',
        description: 'Every transaction this month with money in vs money out',
        category: 'financial',
        defaultConfig: {
            period: 'month',
            groupBy: ['type'],
            includeCharts: true,
            chartTypes: ['line', 'bar'],
        },
    },
    {
        kind: entities_1.ReportKind.NET_WORTH,
        name: 'Net Worth Statement',
        description: 'What you own and owe today, account by account',
        category: 'financial',
        defaultConfig: {
            period: 'month',
            includeCharts: true,
            chartTypes: ['pie', 'bar'],
        },
    },
    {
        kind: entities_1.ReportKind.PROFIT_LOSS,
        name: 'Profit & Loss Statement',
        description: 'Income and expenses by category with what is left over',
        category: 'financial',
        defaultConfig: {
            period: 'month',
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
