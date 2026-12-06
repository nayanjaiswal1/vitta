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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const date_window_1 = require("../transactions/date-window");
const entities_1 = require("../../database/entities");
const analytics_dto_1 = require("./dto/analytics.dto");
const balance_effects_1 = require("../transactions/balance-effects");
const category_spend_1 = require("./category-spend");
const salary_flow_1 = require("./salary-flow");
const repeat_purchases_1 = require("./repeat-purchases");
let AnalyticsService = class AnalyticsService {
    constructor(transactionRepository, budgetRepository, accountRepository, investmentRepository, lendBorrowRepository) {
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.accountRepository = accountRepository;
        this.investmentRepository = investmentRepository;
        this.lendBorrowRepository = lendBorrowRepository;
    }
    async getSalaryFlow(userId, month = (0, salary_flow_1.defaultSalaryMonth)(), accountId) {
        const [year, mon] = month.split('-').map(Number);
        const next = mon === 12 ? `${year + 1}-01` : `${year}-${String(mon + 1).padStart(2, '0')}`;
        const start = await (0, date_window_1.countedFrom)(this.transactionRepository.manager, userId, `${month}-01`);
        const [accounts, budgets, transactions] = await Promise.all([
            this.accountRepository.find({ where: { userId } }),
            this.budgetRepository.find({
                where: { userId, isActive: true, scope: entities_1.BudgetScope.CATEGORY },
                order: { createdAt: 'ASC' },
            }),
            this.transactionRepository
                .createQueryBuilder('transaction')
                .leftJoinAndSelect('transaction.category', 'category')
                .leftJoinAndSelect('transaction.lineItems', 'lineItems')
                .leftJoinAndSelect('lineItems.category', 'lineItemCategory')
                .where('transaction.userId = :userId', { userId })
                .andWhere('transaction.date >= :start AND transaction.date < :end', {
                start,
                end: `${next}-01`,
            })
                .andWhere('transaction.deletedAt IS NULL')
                .getMany(),
        ]);
        const lastDay = `${month}-31`;
        const activeBudgets = budgets.filter((b) => String(b.startDate).slice(0, 10) <= lastDay &&
            (!b.endDate || String(b.endDate).slice(0, 10) >= `${month}-01`));
        return (0, salary_flow_1.buildSalaryFlow)({ month, accounts, transactions, budgets: activeBudgets, accountId });
    }
    async getRepeatPurchases(userId) {
        const rows = await this.transactionRepository
            .createQueryBuilder('transaction')
            .innerJoinAndSelect('transaction.lineItems', 'item')
            .where('transaction.userId = :userId', { userId })
            .andWhere('transaction.type = :type', { type: entities_1.TransactionType.EXPENSE })
            .andWhere('transaction.deletedAt IS NULL')
            .getMany();
        const lines = rows.flatMap((t) => t.lineItems.map((item) => ({
            description: item.description,
            amount: Number(item.amount),
            quantity: Number(item.quantity),
            date: String(t.date instanceof Date ? t.date.toISOString() : t.date).slice(0, 10),
            merchant: t.merchantName,
        })));
        const today = new Date().toISOString().slice(0, 10);
        return {
            currency: rows[0]?.currency ?? 'INR',
            items: (0, repeat_purchases_1.buildRepeatPurchases)(lines, today),
        };
    }
    categoryAmountForTransaction(transaction, categoryId) {
        if (transaction.lineItems?.length) {
            return transaction.lineItems
                .filter((item) => item.categoryId === categoryId)
                .reduce((sum, item) => sum + Number(item.amount), 0);
        }
        return transaction.categoryId === categoryId ? Number(transaction.amount) : 0;
    }
    async getAnalyticsSummary(userId, queryDto) {
        const { startDate: currentStart, endDate: currentEnd } = this.getDateRange(queryDto);
        const durationDays = Math.ceil((currentEnd.getTime() - currentStart.getTime()) / (1000 * 60 * 60 * 24));
        const previousStart = new Date(currentStart);
        previousStart.setDate(previousStart.getDate() - durationDays);
        const previousEnd = new Date(currentStart);
        previousEnd.setDate(previousEnd.getDate() - 1);
        const [currentTransactions, previousTransactions] = await Promise.all([
            (0, date_window_1.findCounted)(this.transactionRepository, {
                where: { userId, date: (0, typeorm_2.Between)(currentStart, currentEnd) },
                relations: ['category', 'lineItems', 'lineItems.category'],
            }),
            (0, date_window_1.findCounted)(this.transactionRepository, {
                where: { userId, date: (0, typeorm_2.Between)(previousStart, previousEnd) },
            }),
        ]);
        const currentIncome = currentTransactions
            .filter((t) => t.type === entities_1.TransactionType.INCOME)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const currentExpenses = currentTransactions
            .filter((t) => t.type === entities_1.TransactionType.EXPENSE)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const currentNetSavings = currentIncome - currentExpenses;
        const currentSavingsRate = currentIncome > 0 ? (currentNetSavings / currentIncome) * 100 : 0;
        const previousIncome = previousTransactions
            .filter((t) => t.type === entities_1.TransactionType.INCOME)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const previousExpenses = previousTransactions
            .filter((t) => t.type === entities_1.TransactionType.EXPENSE)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const previousNetSavings = previousIncome - previousExpenses;
        const previousSavingsRate = previousIncome > 0 ? (previousNetSavings / previousIncome) * 100 : 0;
        const getTrend = (current, previous) => {
            if (Math.abs(current - previous) < 0.01)
                return 'FLAT';
            return current > previous ? 'UP' : 'DOWN';
        };
        const getPercentageChange = (current, previous) => {
            if (previous === 0)
                return current === 0 ? 0 : 100;
            return Number((((current - previous) / Math.abs(previous)) * 100).toFixed(2));
        };
        const kpis = {
            income: {
                current: Math.round(currentIncome * 100) / 100,
                previous: Math.round(previousIncome * 100) / 100,
                change: Math.round((currentIncome - previousIncome) * 100) / 100,
                changePercentage: getPercentageChange(currentIncome, previousIncome),
                trend: getTrend(currentIncome, previousIncome),
            },
            expenses: {
                current: Math.round(currentExpenses * 100) / 100,
                previous: Math.round(previousExpenses * 100) / 100,
                change: Math.round((currentExpenses - previousExpenses) * 100) / 100,
                changePercentage: getPercentageChange(currentExpenses, previousExpenses),
                trend: getTrend(currentExpenses, previousExpenses),
            },
            netSavings: {
                current: Math.round(currentNetSavings * 100) / 100,
                previous: Math.round(previousNetSavings * 100) / 100,
                change: Math.round((currentNetSavings - previousNetSavings) * 100) / 100,
                changePercentage: getPercentageChange(currentNetSavings, previousNetSavings),
                trend: getTrend(currentNetSavings, previousNetSavings),
            },
            savingsRate: {
                current: Math.round(currentSavingsRate * 100) / 100,
                previous: Math.round(previousSavingsRate * 100) / 100,
                change: Math.round((currentSavingsRate - previousSavingsRate) * 100) / 100,
                changePercentage: getPercentageChange(currentSavingsRate, previousSavingsRate),
                trend: getTrend(currentSavingsRate, previousSavingsRate),
            },
        };
        const categoryMap = new Map();
        for (const transaction of currentTransactions.filter((t) => t.type === entities_1.TransactionType.EXPENSE)) {
            (0, category_spend_1.addCategorySpend)(categoryMap, transaction);
        }
        const totalCategorySpent = Array.from(categoryMap.values()).reduce((sum, cat) => sum + cat.amount, 0);
        const categoryBreakdown = Array.from(categoryMap.entries())
            .map(([id, data]) => ({
            categoryId: id !== 'uncategorized' ? id : null,
            categoryName: data.name,
            amount: Math.round(data.amount * 100) / 100,
            transactionCount: data.count,
            percentage: totalCategorySpent > 0
                ? Number(((data.amount / totalCategorySpent) * 100).toFixed(1))
                : 0,
        }))
            .sort((a, b) => b.amount - a.amount);
        const monthlyTrendsData = await this.getMonthlyTrends(userId, 6);
        return {
            period: {
                current: {
                    startDate: currentStart.toISOString().split('T')[0],
                    endDate: currentEnd.toISOString().split('T')[0],
                },
                previous: {
                    startDate: previousStart.toISOString().split('T')[0],
                    endDate: previousEnd.toISOString().split('T')[0],
                },
            },
            kpis,
            categoryBreakdown: {
                totalSpent: Math.round(totalCategorySpent * 100) / 100,
                categories: categoryBreakdown,
            },
            monthlyTrends: monthlyTrendsData.trends,
            metadata: {
                hasData: currentTransactions.length > 0,
                transactionCount: currentTransactions.length,
                previousTransactionCount: previousTransactions.length,
            },
        };
    }
    async getFinancialOverview(userId, queryDto) {
        const { startDate, endDate } = this.getDateRange(queryDto);
        const [transactions, budgets, accounts, investments, lendBorrowRaw] = await Promise.all([
            (0, date_window_1.findCounted)(this.transactionRepository, {
                where: {
                    userId,
                    date: (0, typeorm_2.Between)(startDate, endDate),
                },
                relations: ['lineItems'],
            }),
            this.budgetRepository.find({ where: { userId } }),
            this.accountRepository.find({ where: { userId } }),
            this.investmentRepository.find({ where: { userId } }),
            this.lendBorrowRepository.find({ where: { createdByUserId: userId } }),
        ]);
        const lendBorrowRecords = lendBorrowRaw;
        const income = transactions
            .filter((t) => t.type === entities_1.TransactionType.INCOME)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const expenses = transactions
            .filter((t) => t.type === entities_1.TransactionType.EXPENSE)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);
        const totalBudgeted = budgets.reduce((sum, b) => sum + Number(b.amount), 0);
        const totalSpent = budgets.reduce((sum, b) => {
            const budgetTransactions = transactions.filter((t) => {
                if (t.type !== entities_1.TransactionType.EXPENSE)
                    return false;
                if (t.date < b.startDate || t.date > b.endDate)
                    return false;
                return true;
            });
            let spent = 0;
            if (b.scope === 'category' && b.categoryId) {
                spent = budgetTransactions.reduce((s, t) => s + this.categoryAmountForTransaction(t, b.categoryId), 0);
            }
            else if (b.scope === 'overall') {
                spent = budgetTransactions.reduce((s, t) => s + Number(t.amount), 0);
            }
            return sum + spent;
        }, 0);
        const totalInvested = investments.reduce((sum, i) => sum + Number(i.currentValue), 0);
        const lentAmount = lendBorrowRecords
            .filter((r) => r.type === 'lend' && r.status !== 'settled')
            .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid)), 0);
        const borrowedAmount = lendBorrowRecords
            .filter((r) => r.type === 'borrow' && r.status !== 'settled')
            .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid)), 0);
        return {
            period: {
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
            summary: {
                totalIncome: Math.round(income * 100) / 100,
                totalExpenses: Math.round(expenses * 100) / 100,
                netCashFlow: Math.round((income - expenses) * 100) / 100,
                savingsRate: income > 0 ? Math.round(((income - expenses) / income) * 10000) / 100 : 0,
            },
            accounts: {
                totalBalance: Math.round(totalBalance * 100) / 100,
                count: accounts.length,
            },
            budgets: {
                totalBudgeted: Math.round(totalBudgeted * 100) / 100,
                totalSpent: Math.round(totalSpent * 100) / 100,
                remaining: Math.round((totalBudgeted - totalSpent) * 100) / 100,
                utilizationRate: totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 10000) / 100 : 0,
            },
            investments: {
                totalValue: Math.round(totalInvested * 100) / 100,
                count: investments.length,
            },
            lendBorrow: {
                totalLent: Math.round(lentAmount * 100) / 100,
                totalBorrowed: Math.round(borrowedAmount * 100) / 100,
                netPosition: Math.round((lentAmount - borrowedAmount) * 100) / 100,
            },
        };
    }
    async categoryTotals(userId, type, startDate, endDate) {
        const transactions = await this.transactionRepository
            .createQueryBuilder('transaction')
            .select(['transaction.id', 'transaction.amount', 'transaction.categoryId'])
            .leftJoin('transaction.category', 'category')
            .addSelect(['category.id', 'category.name', 'category.icon', 'category.color'])
            .leftJoin('transaction.lineItems', 'lineItems')
            .addSelect(['lineItems.id', 'lineItems.amount', 'lineItems.categoryId'])
            .leftJoin('lineItems.category', 'lineItemCategory')
            .addSelect([
            'lineItemCategory.id',
            'lineItemCategory.name',
            'lineItemCategory.icon',
            'lineItemCategory.color',
        ])
            .where('transaction.userId = :userId', { userId })
            .andWhere('transaction.type = :type', { type })
            .andWhere('transaction.date BETWEEN :startDate AND :endDate', {
            startDate: await (0, date_window_1.countedFrom)(this.transactionRepository.manager, userId, startDate),
            endDate,
        })
            .andWhere('transaction.deletedAt IS NULL')
            .getMany();
        const categoryMap = new Map();
        for (const transaction of transactions)
            (0, category_spend_1.addCategorySpend)(categoryMap, transaction);
        return categoryMap;
    }
    async getSpendingByCategory(userId, queryDto) {
        const { startDate, endDate } = this.getDateRange(queryDto);
        const categoryMap = await this.categoryTotals(userId, 'expense', startDate, endDate);
        const totalSpent = Array.from(categoryMap.values()).reduce((sum, cat) => sum + cat.amount, 0);
        const categories = Array.from(categoryMap.entries())
            .map(([id, data]) => ({
            categoryId: id !== 'uncategorized' ? id : null,
            categoryName: data.name,
            amount: Math.round(data.amount * 100) / 100,
            transactionCount: data.count,
            percentage: totalSpent > 0 ? Number(((data.amount / totalSpent) * 100).toFixed(2)) : 0,
        }))
            .sort((a, b) => b.amount - a.amount);
        return {
            period: {
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
            totalSpent: Math.round(totalSpent * 100) / 100,
            categories,
        };
    }
    async getIncomeByCategory(userId, queryDto) {
        const { startDate, endDate } = this.getDateRange(queryDto);
        const categoryMap = await this.categoryTotals(userId, 'income', startDate, endDate);
        const totalIncome = Array.from(categoryMap.values()).reduce((sum, cat) => sum + cat.amount, 0);
        const categories = Array.from(categoryMap.entries())
            .map(([id, data]) => ({
            categoryId: id !== 'uncategorized' ? id : null,
            categoryName: data.name,
            amount: Math.round(data.amount * 100) / 100,
            transactionCount: data.count,
            percentage: totalIncome > 0 ? Number(((data.amount / totalIncome) * 100).toFixed(2)) : 0,
        }))
            .sort((a, b) => b.amount - a.amount);
        return {
            period: {
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
            totalIncome: Math.round(totalIncome * 100) / 100,
            categories,
        };
    }
    async getMonthlyTrends(userId, months = 12) {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - months);
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                date: (0, typeorm_2.Between)(startDate, endDate),
            },
            order: { date: 'ASC' },
        });
        const monthlyData = new Map();
        for (const transaction of transactions) {
            const date = new Date(transaction.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            if (!monthlyData.has(monthKey)) {
                monthlyData.set(monthKey, { income: 0, expenses: 0 });
            }
            const month = monthlyData.get(monthKey);
            if (transaction.type === entities_1.TransactionType.INCOME) {
                month.income += Number(transaction.amount);
            }
            else if (transaction.type === entities_1.TransactionType.EXPENSE) {
                month.expenses += Number(transaction.amount);
            }
        }
        const trends = Array.from(monthlyData.entries())
            .map(([month, data]) => ({
            month,
            income: Math.round(data.income * 100) / 100,
            expenses: Math.round(data.expenses * 100) / 100,
            netCashFlow: Number((data.income - data.expenses).toFixed(2)),
            savingsRate: data.income > 0
                ? Number((((data.income - data.expenses) / data.income) * 100).toFixed(2))
                : 0,
        }))
            .sort((a, b) => a.month.localeCompare(b.month));
        return {
            period: {
                months,
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
            trends,
        };
    }
    async getCategoryTrends(userId, categoryId, months = 6) {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - months);
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                date: (0, typeorm_2.Between)(startDate, endDate),
                type: entities_1.TransactionType.EXPENSE,
            },
            relations: ['lineItems'],
            order: { date: 'ASC' },
        });
        const monthlyData = new Map();
        for (const transaction of transactions) {
            const amount = this.categoryAmountForTransaction(transaction, categoryId);
            if (amount <= 0)
                continue;
            const date = new Date(transaction.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            if (!monthlyData.has(monthKey)) {
                monthlyData.set(monthKey, { amount: 0, count: 0 });
            }
            const month = monthlyData.get(monthKey);
            month.amount += amount;
            month.count += 1;
        }
        const trends = Array.from(monthlyData.entries())
            .map(([month, data]) => ({
            month,
            amount: Math.round(data.amount * 100) / 100,
            transactionCount: data.count,
            averagePerTransaction: data.count > 0 ? Number((data.amount / data.count).toFixed(2)) : 0,
        }))
            .sort((a, b) => a.month.localeCompare(b.month));
        return {
            categoryId,
            period: {
                months,
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
            trends,
        };
    }
    async getAccountTrends(userId, accountId, months = 12) {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - months);
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: [
                { userId, accountId, date: (0, typeorm_2.Between)(startDate, endDate) },
                { userId, transferToAccountId: accountId, date: (0, typeorm_2.Between)(startDate, endDate) },
            ],
            order: { date: 'ASC' },
        });
        const deltaFor = (t) => (0, balance_effects_1.balanceEffects)(t).reduce((sum, [id, delta]) => (id === accountId ? sum + delta : sum), 0);
        const account = await this.accountRepository.findOne({
            where: { id: accountId, userId },
        });
        if (!account) {
            return null;
        }
        const monthlyBalances = new Map();
        let runningBalance = Number(account.balance);
        const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        for (const transaction of sortedTransactions) {
            const date = new Date(transaction.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            runningBalance -= deltaFor(transaction);
            monthlyBalances.set(monthKey, runningBalance);
        }
        const trends = [];
        let balance = monthlyBalances.get(Array.from(monthlyBalances.keys()).sort()[0]) || 0;
        for (const [month] of Array.from(monthlyBalances.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
            const monthTransactions = transactions.filter((t) => {
                const tDate = new Date(t.date);
                const tMonth = `${tDate.getFullYear()}-${String(tDate.getMonth() + 1).padStart(2, '0')}`;
                return tMonth === month;
            });
            for (const t of monthTransactions) {
                balance += deltaFor(t);
            }
            trends.push({
                month,
                balance: Math.round(balance * 100) / 100,
            });
        }
        return {
            accountId,
            accountName: account.name,
            currentBalance: Math.round(account.balance * 100) / 100,
            period: {
                months,
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
            trends,
        };
    }
    async getComparison(userId, queryDto) {
        const { startDate: currentStart, endDate: currentEnd } = this.getDateRange(queryDto);
        const durationDays = Math.ceil((currentEnd.getTime() - currentStart.getTime()) / (1000 * 60 * 60 * 24));
        const previousStart = new Date(currentStart);
        previousStart.setDate(previousStart.getDate() - durationDays);
        const previousEnd = new Date(currentStart);
        previousEnd.setDate(previousEnd.getDate() - 1);
        const [currentTransactions, previousTransactions] = await Promise.all([
            (0, date_window_1.findCounted)(this.transactionRepository, {
                where: {
                    userId,
                    date: (0, typeorm_2.Between)(currentStart, currentEnd),
                },
            }),
            (0, date_window_1.findCounted)(this.transactionRepository, {
                where: {
                    userId,
                    date: (0, typeorm_2.Between)(previousStart, previousEnd),
                },
            }),
        ]);
        const currentIncome = currentTransactions
            .filter((t) => t.type === entities_1.TransactionType.INCOME)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const currentExpenses = currentTransactions
            .filter((t) => t.type === entities_1.TransactionType.EXPENSE)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const previousIncome = previousTransactions
            .filter((t) => t.type === entities_1.TransactionType.INCOME)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const previousExpenses = previousTransactions
            .filter((t) => t.type === entities_1.TransactionType.EXPENSE)
            .reduce((sum, t) => sum + Number(t.amount), 0);
        return {
            currentPeriod: {
                startDate: currentStart.toISOString().split('T')[0],
                endDate: currentEnd.toISOString().split('T')[0],
                income: Math.round(currentIncome * 100) / 100,
                expenses: Math.round(currentExpenses * 100) / 100,
                netCashFlow: Number((currentIncome - currentExpenses).toFixed(2)),
                transactionCount: currentTransactions.length,
            },
            previousPeriod: {
                startDate: previousStart.toISOString().split('T')[0],
                endDate: previousEnd.toISOString().split('T')[0],
                income: Math.round(previousIncome * 100) / 100,
                expenses: Math.round(previousExpenses * 100) / 100,
                netCashFlow: Number((previousIncome - previousExpenses).toFixed(2)),
                transactionCount: previousTransactions.length,
            },
            changes: {
                income: {
                    amount: Number((currentIncome - previousIncome).toFixed(2)),
                    percentage: previousIncome > 0
                        ? Number((((currentIncome - previousIncome) / previousIncome) * 100).toFixed(2))
                        : 0,
                },
                expenses: {
                    amount: Number((currentExpenses - previousExpenses).toFixed(2)),
                    percentage: previousExpenses > 0
                        ? Number((((currentExpenses - previousExpenses) / previousExpenses) * 100).toFixed(2))
                        : 0,
                },
                netCashFlow: {
                    amount: Number((currentIncome - currentExpenses - (previousIncome - previousExpenses)).toFixed(2)),
                },
                transactions: {
                    count: currentTransactions.length - previousTransactions.length,
                },
            },
        };
    }
    async getNetWorth(userId, months = 12) {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - months);
        const [accounts, lendBorrowRaw] = await Promise.all([
            this.accountRepository.find({ where: { userId, isActive: true } }),
            this.lendBorrowRepository.find({ where: { createdByUserId: userId } }),
        ]);
        const lendBorrowRecords = lendBorrowRaw.filter((r) => r.status !== 'settled');
        let currentAssets = 0;
        let currentLiabilities = 0;
        const accountBalances = new Map();
        for (const account of accounts) {
            const balance = Number(account.balance);
            accountBalances.set(account.id, balance);
            if (balance >= 0) {
                currentAssets += balance;
            }
            else {
                currentLiabilities += Math.abs(balance);
            }
        }
        const totalInvestmentValue = accounts
            .filter((a) => a.type === entities_1.AccountType.INVESTMENT)
            .reduce((sum, a) => sum + Number(a.balance), 0);
        let totalLent = 0;
        let totalBorrowed = 0;
        for (const record of lendBorrowRecords) {
            const remaining = Number(record.amount) - Number(record.amountPaid);
            if (record.type === 'lend') {
                totalLent += remaining;
            }
            else if (record.type === 'borrow') {
                totalBorrowed += remaining;
            }
        }
        currentAssets += totalLent;
        currentLiabilities += totalBorrowed;
        const currentNetWorth = currentAssets - currentLiabilities;
        const transactions = accountBalances.size
            ? await (0, date_window_1.findCounted)(this.transactionRepository, {
                where: {
                    userId,
                    date: (0, typeorm_2.Between)(startDate, endDate),
                },
                select: ['id', 'date', 'type', 'amount', 'accountId', 'transferToAccountId'],
                order: { date: 'DESC' },
            })
            : [];
        const trends = [];
        const getMonthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        let runningAssets = currentAssets;
        let runningLiabilities = currentLiabilities;
        const runningAccountBalances = new Map(accountBalances);
        const transactionsByMonth = new Map();
        for (const t of transactions) {
            const key = getMonthKey(new Date(t.date));
            if (!transactionsByMonth.has(key))
                transactionsByMonth.set(key, []);
            transactionsByMonth.get(key)?.push(t);
        }
        const monthsList = [];
        for (let i = 0; i < months; i++) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            monthsList.push(getMonthKey(d));
        }
        for (const monthKey of monthsList) {
            trends.push({
                month: monthKey,
                assets: Math.round(runningAssets * 100) / 100,
                liabilities: Math.round(runningLiabilities * 100) / 100,
                netWorth: Math.round((runningAssets - runningLiabilities) * 100) / 100,
            });
            const monthTransactions = transactionsByMonth.get(monthKey) || [];
            for (const [accId, delta] of monthTransactions.flatMap((t) => (0, balance_effects_1.balanceEffects)(t))) {
                if (!runningAccountBalances.has(accId))
                    continue;
                const oldBalance = runningAccountBalances.get(accId) || 0;
                const newBalance = oldBalance - delta;
                if (oldBalance >= 0) {
                    runningAssets -= oldBalance;
                }
                else {
                    runningLiabilities -= Math.abs(oldBalance);
                }
                if (newBalance >= 0) {
                    runningAssets += newBalance;
                }
                else {
                    runningLiabilities += Math.abs(newBalance);
                }
                runningAccountBalances.set(accId, newBalance);
            }
        }
        trends.reverse();
        const firstMonth = trends[0];
        const lastMonth = trends[trends.length - 1];
        const totalChange = (lastMonth?.netWorth || 0) - (firstMonth?.netWorth || 0);
        const percentageChange = firstMonth?.netWorth
            ? (totalChange / Math.abs(firstMonth.netWorth)) * 100
            : 0;
        return {
            current: {
                netWorth: Math.round(currentNetWorth * 100) / 100,
                assets: Math.round(currentAssets * 100) / 100,
                liabilities: Math.round(currentLiabilities * 100) / 100,
                accounts: Math.round(Array.from(accountBalances.values()).reduce((a, b) => a + b, 0) * 100) / 100,
                investments: Math.round(totalInvestmentValue * 100) / 100,
                lendBorrow: Math.round((totalLent - totalBorrowed) * 100) / 100,
                total: Math.round(currentNetWorth * 100) / 100,
            },
            change: {
                amount: Math.round(totalChange * 100) / 100,
                percentage: Math.round(percentageChange * 100) / 100,
                trend: totalChange >= 0 ? 'up' : 'down',
            },
            trends,
        };
    }
    getDateRange(queryDto) {
        const now = new Date();
        let startDate;
        let endDate;
        if (queryDto.preset && queryDto.preset !== analytics_dto_1.DateRangePreset.CUSTOM) {
            switch (queryDto.preset) {
                case analytics_dto_1.DateRangePreset.THIS_MONTH:
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                    break;
                case analytics_dto_1.DateRangePreset.LAST_MONTH:
                    startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                    endDate = new Date(now.getFullYear(), now.getMonth(), 0);
                    break;
                case analytics_dto_1.DateRangePreset.THIS_QUARTER:
                    const currentQuarter = Math.floor(now.getMonth() / 3);
                    startDate = new Date(now.getFullYear(), currentQuarter * 3, 1);
                    endDate = new Date(now.getFullYear(), (currentQuarter + 1) * 3, 0);
                    break;
                case analytics_dto_1.DateRangePreset.LAST_QUARTER:
                    const lastQuarter = Math.floor(now.getMonth() / 3) - 1;
                    startDate = new Date(now.getFullYear(), lastQuarter * 3, 1);
                    endDate = new Date(now.getFullYear(), (lastQuarter + 1) * 3, 0);
                    break;
                case analytics_dto_1.DateRangePreset.THIS_YEAR:
                    startDate = new Date(now.getFullYear(), 0, 1);
                    endDate = new Date(now.getFullYear(), 11, 31);
                    break;
                case analytics_dto_1.DateRangePreset.LAST_YEAR:
                    startDate = new Date(now.getFullYear() - 1, 0, 1);
                    endDate = new Date(now.getFullYear() - 1, 11, 31);
                    break;
                case analytics_dto_1.DateRangePreset.LAST_30_DAYS:
                    startDate = new Date(now);
                    startDate.setDate(now.getDate() - 30);
                    endDate = now;
                    break;
                case analytics_dto_1.DateRangePreset.LAST_90_DAYS:
                    startDate = new Date(now);
                    startDate.setDate(now.getDate() - 90);
                    endDate = now;
                    break;
                case analytics_dto_1.DateRangePreset.LAST_365_DAYS:
                    startDate = new Date(now);
                    startDate.setDate(now.getDate() - 365);
                    endDate = now;
                    break;
                default:
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    endDate = now;
            }
        }
        else {
            startDate = queryDto.startDate
                ? new Date(queryDto.startDate)
                : new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = queryDto.endDate ? new Date(queryDto.endDate) : now;
        }
        return { startDate, endDate };
    }
};
exports.AnalyticsService = AnalyticsService;
exports.AnalyticsService = AnalyticsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.InvestmentLot)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], AnalyticsService);
