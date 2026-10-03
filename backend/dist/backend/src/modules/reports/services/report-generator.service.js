"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var ReportGeneratorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportGeneratorService = void 0;
exports.flattenSummary = flattenSummary;
exports.detailRows = detailRows;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../../database/entities");
const monthly_review_1 = require("./monthly-review");
const date_fns_1 = require("date-fns");
function flattenSummary(summary, prefix = '') {
    return Object.entries(summary).reduce((out, [key, value]) => {
        const name = prefix ? prefix + key.charAt(0).toUpperCase() + key.slice(1) : key;
        if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
            Object.assign(out, flattenSummary(value, name));
        }
        else {
            out[name] = value;
        }
        return out;
    }, {});
}
const changePercent = (now, before) => before !== 0 ? ((now - before) / Math.abs(before)) * 100 : null;
function detailRows(details) {
    if (Array.isArray(details))
        return details;
    if (!details || typeof details !== 'object')
        return [];
    return Object.entries(details).flatMap(([section, rows]) => (Array.isArray(rows) ? rows : []).map((row) => ({
        section: section.charAt(0).toUpperCase() + section.slice(1),
        ...row,
    })));
}
let ReportGeneratorService = ReportGeneratorService_1 = class ReportGeneratorService {
    constructor(transactionRepository, budgetRepository, investmentRepository, accountRepository, groupTransactionRepository) {
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.investmentRepository = investmentRepository;
        this.accountRepository = accountRepository;
        this.groupTransactionRepository = groupTransactionRepository;
        this.logger = new common_1.Logger(ReportGeneratorService_1.name);
    }
    async generateReportData(report, userId) {
        this.logger.log(`Generating report data for report ${report.id}, type: ${report.kind}`);
        const config = report.config;
        const dateRange = this.getDateRange(config);
        let reportData;
        switch (report.kind) {
            case 'monthly_summary':
                reportData = await this.generateMonthlySummary(userId, config, dateRange);
                break;
            case 'tax_report':
                reportData = await this.generateTaxReport(userId, config, dateRange);
                break;
            case 'year_over_year':
                reportData = await this.generateYearOverYearReport(userId, config, dateRange);
                break;
            case 'month_over_month':
                reportData = await this.generateMonthOverMonthReport(userId, config, dateRange);
                break;
            case 'quarter_over_quarter':
                reportData = await this.generateQuarterOverQuarterReport(userId, config, dateRange);
                break;
            case 'budget_vs_actual':
                reportData = await this.generateBudgetVsActualReport(userId, config, dateRange);
                break;
            case 'category_spending':
                reportData = await this.generateCategorySpendingReport(userId, config, dateRange);
                break;
            case 'investment_performance':
                reportData = await this.generateInvestmentPerformanceReport(userId, config, dateRange);
                break;
            case 'ledger_settlement':
                reportData = await this.generateGroupExpenseSettlementReport(userId, config, dateRange);
                break;
            case 'cash_flow':
                reportData = await this.generateCashFlowReport(userId, config, dateRange);
                break;
            case 'net_worth':
                reportData = await this.generateNetWorthReport(userId, config, dateRange);
                break;
            case 'profit_loss':
                reportData = await this.generateProfitLossReport(userId, config, dateRange);
                break;
            case 'custom':
                reportData = await this.generateCustomReport(userId, config, dateRange);
                break;
            default:
                throw new Error(`Unknown report type: ${report.kind}`);
        }
        return {
            ...reportData,
            summary: flattenSummary(reportData.summary),
            details: detailRows(reportData.details),
        };
    }
    getDateRange(config) {
        if (typeof config.month === 'string' && /^\d{4}-\d{2}$/.test(config.month)) {
            const month = new Date(`${config.month}-01T00:00:00`);
            return { start: (0, date_fns_1.startOfMonth)(month), end: (0, date_fns_1.endOfMonth)(month) };
        }
        if (config.filters?.dateRange) {
            return {
                start: new Date(config.filters.dateRange.start),
                end: new Date(config.filters.dateRange.end),
            };
        }
        const now = new Date();
        return config.period === 'year'
            ? { start: (0, date_fns_1.startOfYear)(now), end: (0, date_fns_1.endOfYear)(now) }
            : { start: (0, date_fns_1.startOfMonth)(now), end: (0, date_fns_1.endOfMonth)(now) };
    }
    async generateMonthlySummary(userId, config, dateRange) {
        const previousMonth = (0, date_fns_1.subMonths)(dateRange.start, 1);
        const [transactions, previous, budgets] = await Promise.all([
            this.getTransactions(userId, config, dateRange),
            this.getTransactions(userId, config, {
                start: (0, date_fns_1.startOfMonth)(previousMonth),
                end: (0, date_fns_1.endOfMonth)(previousMonth),
            }),
            this.budgetRepository.find({
                where: { userId, isActive: true, period: entities_1.RecurrencePeriod.MONTHLY },
                relations: ['category'],
            }),
        ]);
        const sumOf = (list, type) => list.filter((t) => t.type === type).reduce((sum, t) => sum + Number(t.amount), 0);
        const income = sumOf(transactions, 'income');
        const expenses = sumOf(transactions, 'expense');
        const expenseRows = transactions.filter((t) => t.type === 'expense');
        const previousByCategory = new Map(this.groupByCategory(previous.filter((t) => t.type === 'expense')).map((c) => [
            c.category,
            c.amount,
        ]));
        const categoryBreakdown = this.groupByCategory(expenseRows).map((c) => {
            const previousAmount = previousByCategory.get(c.category) ?? 0;
            return {
                category: c.category,
                amount: c.amount,
                count: c.count,
                previousAmount,
                changePercent: previousAmount > 0
                    ? Math.round(((c.amount - previousAmount) / previousAmount) * 100)
                    : null,
            };
        });
        const monthStart = (0, date_fns_1.format)(dateRange.start, 'yyyy-MM-dd');
        const monthEnd = (0, date_fns_1.format)(dateRange.end, 'yyyy-MM-dd');
        const budgetUse = budgets
            .filter((b) => b.categoryId &&
            String(b.startDate) <= monthEnd &&
            (!b.endDate || String(b.endDate) >= monthStart))
            .map((b) => ({
            name: b.category?.name || b.name,
            limit: Number(b.amount),
            spent: expenseRows
                .filter((t) => t.categoryId === b.categoryId)
                .reduce((sum, t) => sum + Number(t.amount), 0),
        }));
        const review = (0, monthly_review_1.reviewMonth)({
            income,
            expenses,
            previousExpenses: sumOf(previous, 'expense'),
            categories: categoryBreakdown,
            budgets: budgetUse,
        });
        return {
            summary: {
                income,
                expenses,
                netSavings: income - expenses,
                savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
                healthScore: review.score,
                transactionCount: transactions.length,
            },
            details: categoryBreakdown,
            review,
            expenses: expenseRows
                .sort((a, b) => String(b.date).localeCompare(String(a.date)))
                .map((t) => ({
                date: t.date,
                description: t.name || t.description,
                category: t.category?.name || 'Uncategorized',
                account: t.account?.name ?? '',
                amount: Number(t.amount),
            })),
            charts: [
                {
                    type: 'pie',
                    title: 'Expenses by Category',
                    data: categoryBreakdown,
                },
                {
                    type: 'bar',
                    title: 'Income vs Expenses',
                    data: [
                        { label: 'Income', value: income },
                        { label: 'Expenses', value: expenses },
                    ],
                },
            ],
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: transactions.length,
            },
        };
    }
    async generateTaxReport(userId, config, dateRange) {
        const transactions = await this.getTransactions(userId, config, dateRange);
        const income = transactions.filter((t) => t.type === 'income');
        const taxPaid = transactions.filter((t) => t.type === 'expense' && t.category?.name?.toLowerCase().includes('tax'));
        const incomeByCategory = this.groupByCategory(income);
        const totalIncome = income.reduce((sum, t) => sum + Number(t.amount), 0);
        const totalTax = taxPaid.reduce((sum, t) => sum + Number(t.amount), 0);
        return {
            summary: {
                totalIncome,
                taxPaid: totalTax,
                incomeAfterTax: totalIncome - totalTax,
                effectiveTaxRate: totalIncome > 0 ? (totalTax / totalIncome) * 100 : 0,
            },
            details: {
                income: incomeByCategory,
                taxPaid: this.groupByCategory(taxPaid),
            },
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: transactions.length,
            },
        };
    }
    async generateYearOverYearReport(userId, config, dateRange) {
        const currentYearData = await this.getTransactions(userId, config, dateRange);
        const previousYearStart = (0, date_fns_1.subYears)(dateRange.start, 1);
        const previousYearEnd = (0, date_fns_1.subYears)(dateRange.end, 1);
        const previousYearData = await this.getTransactions(userId, config, {
            start: previousYearStart,
            end: previousYearEnd,
        });
        const currentIncome = currentYearData
            .filter((t) => t.type === 'income')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const previousIncome = previousYearData
            .filter((t) => t.type === 'income')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const currentExpenses = currentYearData
            .filter((t) => t.type === 'expense')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const previousExpenses = previousYearData
            .filter((t) => t.type === 'expense')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        return {
            summary: {
                thisYearIncome: currentIncome,
                thisYearExpenses: currentExpenses,
                thisYearSavings: currentIncome - currentExpenses,
                incomeChange: changePercent(currentIncome, previousIncome),
                expensesChange: changePercent(currentExpenses, previousExpenses),
            },
            details: [
                ['Income', currentIncome, previousIncome],
                ['Expenses', currentExpenses, previousExpenses],
                ['Savings', currentIncome - currentExpenses, previousIncome - previousExpenses],
            ].map(([item, thisYear, lastYear]) => ({
                item,
                thisYear,
                lastYear,
                changePercent: changePercent(thisYear, lastYear),
            })),
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: currentYearData.length + previousYearData.length,
            },
        };
    }
    async generateMonthOverMonthReport(userId, config, dateRange) {
        const periods = config.comparison?.periods || 6;
        const monthlyData = await Promise.all(Array.from({ length: periods }, async (_, i) => {
            const monthStart = (0, date_fns_1.startOfMonth)((0, date_fns_1.subMonths)(dateRange.end, i));
            const monthEnd = (0, date_fns_1.endOfMonth)(monthStart);
            const transactions = await this.getTransactions(userId, config, {
                start: monthStart,
                end: monthEnd,
            });
            const income = transactions
                .filter((t) => t.type === 'income')
                .reduce((sum, t) => sum + Number(t.amount), 0);
            const expenses = transactions
                .filter((t) => t.type === 'expense')
                .reduce((sum, t) => sum + Number(t.amount), 0);
            return {
                month: (0, date_fns_1.format)(monthStart, 'yyyy-MM'),
                income,
                expenses,
                netSavings: income - expenses,
            };
        }));
        return {
            summary: {
                averageIncome: monthlyData.reduce((sum, m) => sum + m.income, 0) / periods,
                averageExpenses: monthlyData.reduce((sum, m) => sum + m.expenses, 0) / periods,
            },
            details: monthlyData.reverse(),
            charts: [
                {
                    type: 'line',
                    title: 'Income vs Expenses Trend',
                    data: monthlyData,
                },
            ],
            metadata: {
                generatedAt: new Date(),
                dataRange: {
                    start: (0, date_fns_1.startOfMonth)((0, date_fns_1.subMonths)(dateRange.end, periods - 1)),
                    end: dateRange.end,
                },
                recordCount: monthlyData.length,
            },
        };
    }
    async generateQuarterOverQuarterReport(userId, config, dateRange) {
        const periods = config.comparison?.periods || 4;
        const quarterlyData = await Promise.all(Array.from({ length: periods }, async (_, i) => {
            const quarterStart = (0, date_fns_1.startOfQuarter)((0, date_fns_1.subQuarters)(dateRange.end, i));
            const quarterEnd = (0, date_fns_1.endOfQuarter)(quarterStart);
            const transactions = await this.getTransactions(userId, config, {
                start: quarterStart,
                end: quarterEnd,
            });
            const income = transactions
                .filter((t) => t.type === 'income')
                .reduce((sum, t) => sum + Number(t.amount), 0);
            const expenses = transactions
                .filter((t) => t.type === 'expense')
                .reduce((sum, t) => sum + Number(t.amount), 0);
            return {
                quarter: `Q${Math.floor(quarterStart.getMonth() / 3 + 1)} ${quarterStart.getFullYear()}`,
                income,
                expenses,
                netSavings: income - expenses,
            };
        }));
        return {
            summary: {
                averageIncome: quarterlyData.reduce((sum, q) => sum + q.income, 0) / periods,
                averageExpenses: quarterlyData.reduce((sum, q) => sum + q.expenses, 0) / periods,
            },
            details: quarterlyData.reverse(),
            metadata: {
                generatedAt: new Date(),
                dataRange: {
                    start: (0, date_fns_1.startOfQuarter)((0, date_fns_1.subQuarters)(dateRange.end, periods - 1)),
                    end: (0, date_fns_1.endOfQuarter)(dateRange.end),
                },
                recordCount: quarterlyData.length,
            },
        };
    }
    async generateBudgetVsActualReport(userId, config, dateRange) {
        const budgets = await this.budgetRepository.find({
            where: { userId, isActive: true },
            relations: ['category'],
        });
        const transactions = await this.getTransactions(userId, config, dateRange);
        const periodStart = (0, date_fns_1.format)(dateRange.start, 'yyyy-MM-dd');
        const periodEnd = (0, date_fns_1.format)(dateRange.end, 'yyyy-MM-dd');
        const budgetComparison = budgets
            .filter((b) => String(b.startDate) <= periodEnd && (!b.endDate || String(b.endDate) >= periodStart))
            .map((budget) => {
            const actual = transactions
                .filter((t) => t.type === 'expense' && (!budget.categoryId || t.categoryId === budget.categoryId))
                .reduce((sum, t) => sum + Number(t.amount), 0);
            const budgetAmount = Number(budget.amount);
            const variance = budgetAmount - actual;
            return {
                budget: budget.name || budget.category?.name || 'All spending',
                category: budget.category?.name || 'All',
                limit: budgetAmount,
                spent: actual,
                left: variance,
                usedPercent: budgetAmount > 0 ? (actual / budgetAmount) * 100 : 0,
                status: variance >= 0 ? 'On track' : 'Over budget',
            };
        });
        return {
            summary: {
                totalBudget: budgetComparison.reduce((sum, b) => sum + b.limit, 0),
                totalSpent: budgetComparison.reduce((sum, b) => sum + b.spent, 0),
                totalLeft: budgetComparison.reduce((sum, b) => sum + b.left, 0),
                budgetsOver: budgetComparison.filter((b) => b.left < 0).length,
            },
            details: budgetComparison,
            charts: [
                {
                    type: 'bar',
                    title: 'Budget vs Actual',
                    data: budgetComparison,
                },
            ],
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: budgetComparison.length,
            },
        };
    }
    async generateCategorySpendingReport(userId, config, dateRange) {
        const transactions = await this.getTransactions(userId, config, dateRange);
        const expenses = transactions.filter((t) => t.type === 'expense');
        const categoryBreakdown = this.groupByCategory(expenses);
        const total = categoryBreakdown.reduce((sum, c) => sum + c.amount, 0);
        const enrichedData = categoryBreakdown.map((cat) => ({
            ...cat,
            percentage: total > 0 ? (cat.amount / total) * 100 : 0,
        }));
        return {
            summary: {
                totalSpending: total,
                categoryCount: categoryBreakdown.length,
                topCategory: enrichedData[0]?.category || 'N/A',
            },
            details: enrichedData,
            charts: [
                {
                    type: 'pie',
                    title: 'Category Distribution',
                    data: enrichedData,
                },
            ],
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: expenses.length,
            },
        };
    }
    async generateInvestmentPerformanceReport(userId, config, dateRange) {
        const [investments, investmentAccounts] = await Promise.all([
            this.investmentRepository.find({ where: { userId } }),
            this.accountRepository.find({ where: { userId, type: entities_1.AccountType.INVESTMENT } }),
        ]);
        const lotRows = investments.map((inv) => {
            const currentValue = Number(inv.currentValue);
            const investedAmount = Number(inv.investedAmount);
            const gain = currentValue - investedAmount;
            const gainPercent = investedAmount > 0 ? (gain / investedAmount) * 100 : 0;
            return {
                name: inv.name,
                instrument: inv.instrument,
                investedAmount,
                currentValue,
                gain,
                gainPercent,
            };
        });
        const withLots = new Set(investments.map((i) => i.accountId));
        const accountRows = investmentAccounts
            .filter((a) => !withLots.has(a.id))
            .map((a) => ({
            name: a.name,
            instrument: 'Account',
            investedAmount: Number(a.balance),
            currentValue: Number(a.balance),
            gain: 0,
            gainPercent: 0,
        }));
        const performanceData = [...lotRows, ...accountRows];
        const totalInvested = performanceData.reduce((sum, i) => sum + i.investedAmount, 0);
        const totalCurrent = performanceData.reduce((sum, i) => sum + i.currentValue, 0);
        const totalGain = totalCurrent - totalInvested;
        return {
            summary: {
                totalInvested,
                totalCurrentValue: totalCurrent,
                totalGain,
                totalGainPercent: totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0,
                holdings: performanceData.length,
            },
            details: performanceData,
            charts: [
                {
                    type: 'bar',
                    title: 'Investment Performance',
                    data: performanceData,
                },
            ],
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: performanceData.length,
            },
        };
    }
    async generateGroupExpenseSettlementReport(userId, config, dateRange) {
        const entries = await this.groupTransactionRepository.find({
            where: { createdByUserId: userId, date: (0, typeorm_2.Between)(dateRange.start, dateRange.end) },
            relations: ['group', 'paidByMember'],
            order: { date: 'DESC' },
        });
        const settlementData = entries.map((e) => ({
            date: e.date,
            group: e.group?.name || 'Unknown',
            description: e.description,
            paidBy: e.paidByMember?.displayName || '',
            amount: Number(e.amount),
        }));
        return {
            summary: {
                entries: entries.length,
                totalShared: settlementData.reduce((sum, s) => sum + s.amount, 0),
                groups: new Set(settlementData.map((s) => s.group)).size,
            },
            details: settlementData,
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: entries.length,
            },
        };
    }
    async generateCashFlowReport(userId, config, dateRange) {
        const transactions = await this.getTransactions(userId, config, dateRange);
        const income = transactions
            .filter((t) => t.type === 'income')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const expenses = transactions
            .filter((t) => t.type === 'expense')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const operatingCashFlow = income - expenses;
        return {
            summary: {
                cashInflow: income,
                cashOutflow: expenses,
                netCashFlow: operatingCashFlow,
            },
            details: transactions.map((t) => ({
                date: t.date,
                description: t.name || t.description,
                type: t.type,
                category: t.category?.name || 'Uncategorized',
                amount: Number(t.amount),
            })),
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: transactions.length,
            },
        };
    }
    async generateNetWorthReport(userId, config, dateRange) {
        const accounts = await this.accountRepository.find({
            where: { userId },
        });
        const investments = await this.investmentRepository.find({
            where: { userId },
        });
        const valuedByLots = new Set(investments.map((i) => i.accountId));
        const totalAssets = accounts
            .filter((a) => Number(a.balance) > 0 && !valuedByLots.has(a.id))
            .reduce((sum, a) => sum + Number(a.balance), 0);
        const investmentValue = investments.reduce((sum, i) => sum + Number(i.currentValue), 0);
        const totalLiabilities = accounts
            .filter((a) => Number(a.balance) < 0)
            .reduce((sum, a) => sum + Math.abs(Number(a.balance)), 0);
        const netWorth = totalAssets + investmentValue - totalLiabilities;
        return {
            summary: {
                totalAssets: totalAssets + investmentValue,
                totalLiabilities,
                netWorth,
            },
            details: {
                accounts: accounts.map((a) => ({
                    name: a.name,
                    type: a.type,
                    balance: Number(a.balance),
                })),
                investments: investments.map((i) => ({
                    name: i.name,
                    instrument: i.instrument,
                    value: Number(i.currentValue),
                })),
            },
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: accounts.length + investments.length,
            },
        };
    }
    async generateProfitLossReport(userId, config, dateRange) {
        const transactions = await this.getTransactions(userId, config, dateRange);
        const income = transactions.filter((t) => t.type === 'income');
        const expenses = transactions.filter((t) => t.type === 'expense');
        const incomeByCategory = this.groupByCategory(income);
        const expensesByCategory = this.groupByCategory(expenses);
        const totalIncome = incomeByCategory.reduce((sum, c) => sum + c.amount, 0);
        const totalExpenses = expensesByCategory.reduce((sum, c) => sum + c.amount, 0);
        const netProfit = totalIncome - totalExpenses;
        return {
            summary: {
                revenue: totalIncome,
                expenses: totalExpenses,
                netProfit,
                profitMargin: totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0,
            },
            details: {
                income: incomeByCategory,
                expenses: expensesByCategory,
            },
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: transactions.length,
            },
        };
    }
    async generateCustomReport(userId, config, dateRange) {
        const transactions = await this.getTransactions(userId, config, dateRange);
        const data = this.applyMetrics(transactions, config.metrics);
        const groupedData = config.groupBy
            ? this.applyGrouping(transactions, config.groupBy)
            : transactions;
        return {
            summary: data,
            details: groupedData,
            metadata: {
                generatedAt: new Date(),
                dataRange: dateRange,
                recordCount: transactions.length,
            },
        };
    }
    async getTransactions(userId, config, dateRange) {
        const queryBuilder = this.transactionRepository
            .createQueryBuilder('transaction')
            .leftJoinAndSelect('transaction.category', 'category')
            .leftJoinAndSelect('transaction.account', 'account')
            .where('transaction.userId = :userId', { userId })
            .andWhere('transaction.date BETWEEN :start AND :end', {
            start: dateRange.start,
            end: dateRange.end,
        });
        if (config.filters?.categories?.length) {
            queryBuilder.andWhere('transaction.categoryId IN (:...categories)', {
                categories: config.filters.categories,
            });
        }
        if (config.filters?.accounts?.length) {
            queryBuilder.andWhere('transaction.accountId IN (:...accounts)', {
                accounts: config.filters.accounts,
            });
        }
        if (config.filters?.transactionTypes?.length) {
            queryBuilder.andWhere('transaction.type IN (:...types)', {
                types: config.filters.transactionTypes,
            });
        }
        if (config.filters?.amountRange) {
            queryBuilder.andWhere('transaction.amount BETWEEN :min AND :max', {
                min: config.filters.amountRange.min,
                max: config.filters.amountRange.max,
            });
        }
        if (config.sortBy) {
            const sortOrder = config.sortOrder?.toUpperCase() || 'DESC';
            queryBuilder.orderBy(`transaction.${config.sortBy}`, sortOrder);
        }
        else {
            queryBuilder.orderBy('transaction.date', 'DESC');
        }
        if (config.limit) {
            queryBuilder.take(config.limit);
        }
        return queryBuilder.getMany();
    }
    groupByCategory(transactions) {
        const grouped = transactions.reduce((acc, t) => {
            const categoryName = t.category?.name || 'Uncategorized';
            if (!acc[categoryName]) {
                acc[categoryName] = {
                    category: categoryName,
                    amount: 0,
                    count: 0,
                };
            }
            acc[categoryName].amount += Number(t.amount);
            acc[categoryName].count += 1;
            return acc;
        }, {});
        return Object.values(grouped).sort((a, b) => b.amount - a.amount);
    }
    applyMetrics(transactions, metrics) {
        const result = {};
        if (metrics.includes('sum')) {
            result.sum = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
        }
        if (metrics.includes('average')) {
            result.average =
                transactions.length > 0
                    ? transactions.reduce((sum, t) => sum + Number(t.amount), 0) / transactions.length
                    : 0;
        }
        if (metrics.includes('count')) {
            result.count = transactions.length;
        }
        if (metrics.includes('min')) {
            result.min =
                transactions.length > 0 ? Math.min(...transactions.map((t) => Number(t.amount))) : 0;
        }
        if (metrics.includes('max')) {
            result.max =
                transactions.length > 0 ? Math.max(...transactions.map((t) => Number(t.amount))) : 0;
        }
        return result;
    }
    applyGrouping(transactions, groupBy) {
        return transactions.map((t) => ({
            id: t.id,
            description: t.description,
            amount: Number(t.amount),
            date: t.date,
            category: t.category?.name || 'Uncategorized',
            account: t.account?.name || 'Unknown',
            type: t.type,
        }));
    }
};
exports.ReportGeneratorService = ReportGeneratorService;
exports.ReportGeneratorService = ReportGeneratorService = ReportGeneratorService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.InvestmentLot)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ReportGeneratorService);
