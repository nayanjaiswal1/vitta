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
var InsightsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsightsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const date_window_1 = require("../transactions/date-window");
const config_1 = require("@nestjs/config");
const cache_manager_1 = require("@nestjs/cache-manager");
const openai_1 = require("openai");
const entities_1 = require("../../database/entities");
const insights_options_dto_1 = require("./dto/insights-options.dto");
const insights_response_dto_1 = require("./dto/insights-response.dto");
const uuid_1 = require("uuid");
const date_fns_1 = require("date-fns");
const DEFAULT_CURRENCY = 'INR';
const CACHE_PREFIX = 'insights:v2:';
const MAX_INSIGHTS = 10;
let InsightsService = InsightsService_1 = class InsightsService {
    constructor(transactionRepository, budgetRepository, categoryRepository, userSettingsRepository, cacheManager, configService) {
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.categoryRepository = categoryRepository;
        this.userSettingsRepository = userSettingsRepository;
        this.cacheManager = cacheManager;
        this.configService = configService;
        this.logger = new common_1.Logger(InsightsService_1.name);
        const apiKey = this.configService.get('OPENAI_API_KEY');
        if (apiKey) {
            this.openai = new openai_1.OpenAI({ apiKey });
        }
    }
    async generateInsights(userId, options = {}) {
        const settings = await this.userSettingsRepository.findOne({
            where: { userId },
            select: ['currency'],
        });
        const cacheKey = `${CACHE_PREFIX}${userId}:${settings?.currency}:${JSON.stringify(options)}`;
        const cached = await this.cacheManager.get(cacheKey);
        if (cached) {
            return cached;
        }
        const endDate = options.endDate ? new Date(options.endDate) : new Date();
        const startDate = options.startDate
            ? new Date(options.startDate)
            : new Date(new Date().setMonth(endDate.getMonth() - 1));
        const insights = [];
        const types = options.types || Object.values(insights_options_dto_1.InsightType);
        if (types.includes(insights_options_dto_1.InsightType.SPENDING)) {
            const spendingInsights = await this.getSpendingInsights(userId, startDate, endDate);
            insights.push(...spendingInsights);
        }
        if (types.includes(insights_options_dto_1.InsightType.BUDGET)) {
            const budgetInsights = await this.getBudgetInsights(userId);
            insights.push(...budgetInsights);
        }
        if (types.includes(insights_options_dto_1.InsightType.SAVINGS)) {
            const savingsInsights = await this.getSavingsInsights(userId, startDate, endDate);
            insights.push(...savingsInsights);
        }
        if (types.includes(insights_options_dto_1.InsightType.ANOMALY)) {
            const anomalyInsights = await this.getAnomalyDetection(userId, startDate, endDate);
            insights.push(...anomalyInsights);
        }
        if (types.includes(insights_options_dto_1.InsightType.TREND)) {
            const covered = new Set(insights.filter((i) => i.type === 'spending').map((i) => i.category));
            const trendInsights = await this.getCategoryTrendsInsights(userId);
            insights.push(...trendInsights.filter((i) => !covered.has(i.category)));
        }
        const financialHealth = types.includes(insights_options_dto_1.InsightType.HEALTH)
            ? await this.getFinancialHealth(userId)
            : undefined;
        const savingsOpportunities = types.includes(insights_options_dto_1.InsightType.SAVINGS)
            ? await this.getSavingsOpportunities(userId, startDate, endDate)
            : undefined;
        const categoryTrends = types.includes(insights_options_dto_1.InsightType.TREND)
            ? await this.getCategoryTrends(userId)
            : undefined;
        const predictions = types.includes(insights_options_dto_1.InsightType.PREDICTION) || options.includePredictions
            ? await this.getPredictions(userId)
            : undefined;
        if (options.useAI && this.openai) {
            const aiInsights = await this.generateAIInsights(userId, startDate, endDate, insights);
            insights.push(...aiInsights);
        }
        const shown = this.curate(insights);
        const byType = {};
        const bySeverity = {};
        shown.forEach((insight) => {
            byType[insight.type] = (byType[insight.type] || 0) + 1;
            bySeverity[insight.severity] = (bySeverity[insight.severity] || 0) + 1;
        });
        const response = {
            summary: {
                totalInsights: shown.length,
                byType,
                bySeverity,
            },
            insights: shown,
            financialHealth,
            savingsOpportunities,
            categoryTrends,
            predictions,
            generatedAt: new Date(),
            period: {
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0],
            },
        };
        await this.cacheManager.set(cacheKey, response, 3600000);
        return response;
    }
    async getSpendingInsights(userId, startDate, endDate) {
        const money = await this.moneyFormatter(userId);
        const insights = [];
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.EXPENSE,
                date: (0, typeorm_2.Between)(startDate, endDate),
            },
            relations: ['category'],
        });
        if (transactions.length === 0) {
            return insights;
        }
        const periodLength = endDate.getTime() - startDate.getTime();
        const prevStartDate = new Date(startDate.getTime() - periodLength);
        const prevEndDate = startDate;
        const prevTransactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.EXPENSE,
                date: (0, typeorm_2.Between)(prevStartDate, prevEndDate),
            },
            relations: ['category'],
        });
        const currentByCategory = this.groupByCategory(transactions);
        const prevByCategory = this.groupByCategory(prevTransactions);
        const changes = Object.entries(currentByCategory)
            .filter(([category]) => (prevByCategory[category] || 0) > 0)
            .map(([category, currentAmount]) => {
            const prevAmount = prevByCategory[category];
            const change = currentAmount - prevAmount;
            return {
                category,
                currentAmount,
                prevAmount,
                change,
                changePercentage: (change / prevAmount) * 100,
            };
        })
            .filter((c) => Math.abs(c.changePercentage) > 20 && Math.abs(c.change) > 50)
            .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
        const shown = [
            ...changes.filter((c) => c.change > 0).slice(0, 3),
            ...changes.filter((c) => c.change < 0).slice(0, 2),
        ];
        for (const { category, currentAmount, prevAmount, change, changePercentage } of shown) {
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'spending',
                severity: changePercentage > 0 ? insights_response_dto_1.InsightSeverity.WARNING : insights_response_dto_1.InsightSeverity.SUCCESS,
                title: `${category} Spending ${changePercentage > 0 ? 'Increased' : 'Decreased'}`,
                description: `You spent ${changePercentage > 0 ? changePercentage.toFixed(1) + '% more' : Math.abs(changePercentage).toFixed(1) + '% less'} on ${category} this period compared to last period (${money(currentAmount)} vs ${money(prevAmount)})`,
                actionable: changePercentage > 0
                    ? `Consider reviewing your ${category} expenses to identify areas for reduction`
                    : `Great job reducing ${category} expenses! Keep up the good work`,
                impact: `${changePercentage > 0 ? 'Increased costs' : 'Savings'} of ${money(Math.abs(change))}`,
                category,
                amount: change,
                percentage: changePercentage,
                createdAt: new Date(),
            });
        }
        const newCategories = Object.entries(currentByCategory)
            .filter(([category]) => !prevByCategory[category])
            .sort((a, b) => b[1] - a[1]);
        if (newCategories.length > 0) {
            const total = newCategories.reduce((sum, [, amount]) => sum + amount, 0);
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'spending',
                severity: insights_response_dto_1.InsightSeverity.INFO,
                title: `New Spending in ${newCategories.length} ${newCategories.length === 1 ? 'Category' : 'Categories'}`,
                description: `Nothing was spent on these last period: ${newCategories
                    .slice(0, 5)
                    .map(([category, amount]) => `${category} ${money(amount)}`)
                    .join(', ')}${newCategories.length > 5 ? ` and ${newCategories.length - 5} more` : ''}`,
                actionable: 'Check these are expected, one-off costs',
                amount: total,
                createdAt: new Date(),
            });
        }
        const byDayOfWeek = this.groupByDayOfWeek(transactions);
        const maxDay = Object.entries(byDayOfWeek).reduce((a, b) => (a[1] > b[1] ? a : b));
        const avgDailySpending = transactions.reduce((sum, t) => sum + Number(t.amount), 0) / 7;
        if (Number(maxDay[1]) > avgDailySpending * 1.5) {
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'spending',
                severity: insights_response_dto_1.InsightSeverity.INFO,
                title: 'Highest Spending Day Identified',
                description: `Your highest spending day is ${maxDay[0]} with ${money(Number(maxDay[1]))} spent this period`,
                actionable: `Plan ahead for ${maxDay[0]}s to avoid impulsive purchases`,
                category: 'Pattern',
                amount: Number(maxDay[1]),
                createdAt: new Date(),
            });
        }
        const endOfMonthTransactions = transactions.filter((t) => {
            const day = new Date(t.date).getDate();
            return day >= 25;
        });
        const endOfMonthSpending = endOfMonthTransactions.reduce((sum, t) => sum + Number(t.amount), 0);
        const totalSpending = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
        if (endOfMonthSpending > totalSpending * 0.4) {
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'spending',
                severity: insights_response_dto_1.InsightSeverity.WARNING,
                title: 'End-of-Month Spending Spike',
                description: `${((endOfMonthSpending / totalSpending) * 100).toFixed(1)}% of your monthly spending occurs in the last week`,
                actionable: 'Try to distribute expenses more evenly throughout the month',
                impact: 'Better cash flow management',
                amount: endOfMonthSpending,
                percentage: (endOfMonthSpending / totalSpending) * 100,
                createdAt: new Date(),
            });
        }
        return insights;
    }
    async getBudgetInsights(userId) {
        const money = await this.moneyFormatter(userId);
        const insights = [];
        const budgets = await this.currentBudgets(userId);
        const budgetSpentMap = new Map();
        for (const budget of budgets) {
            const spent = await this.calculateBudgetSpent(budget, userId);
            budgetSpentMap.set(budget.id, spent);
        }
        const now = new Date();
        const healthy = [];
        const seen = new Set();
        for (const budget of budgets) {
            if (seen.has(budget.name))
                continue;
            seen.add(budget.name);
            const startDate = new Date(budget.startDate);
            const endDate = new Date(budget.endDate);
            const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
            const daysElapsed = Math.ceil((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
            const daysRemaining = Math.max(1, totalDays - daysElapsed);
            const spent = budgetSpentMap.get(budget.id) || 0;
            const percentageUsed = (Number(spent) / Number(budget.amount)) * 100;
            const percentageTimeElapsed = Math.min(100, Math.max(0, (daysElapsed / totalDays) * 100));
            const projectedSpending = (Number(spent) / Math.max(1, daysElapsed)) * totalDays;
            const overspend = projectedSpending - Number(budget.amount);
            if (percentageUsed > percentageTimeElapsed + 10 && overspend > 0) {
                insights.push({
                    id: (0, uuid_1.v4)(),
                    type: 'budget',
                    severity: percentageUsed > 90 ? insights_response_dto_1.InsightSeverity.ERROR : insights_response_dto_1.InsightSeverity.WARNING,
                    title: `${budget.name} Budget Will Exceed Limit`,
                    description: `At current pace, you'll spend ${money(projectedSpending)} (${money(overspend)} over budget)`,
                    actionable: `Reduce ${budget.name} spending by ${money(overspend / daysRemaining)}/day to stay on budget`,
                    impact: `Potential overspend of ${money(overspend)}`,
                    category: budget.name,
                    amount: overspend,
                    percentage: percentageUsed,
                    createdAt: new Date(),
                });
            }
            else {
                healthy.push(budget.name);
            }
        }
        if (healthy.length > 0) {
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'budget',
                severity: insights_response_dto_1.InsightSeverity.SUCCESS,
                title: `${healthy.length} ${healthy.length === 1 ? 'Budget' : 'Budgets'} On Track`,
                description: `Within pace: ${healthy.slice(0, 6).join(', ')}${healthy.length > 6 ? ` and ${healthy.length - 6} more` : ''}`,
                actionable: 'Keep your current spending pace',
                createdAt: new Date(),
            });
        }
        return insights;
    }
    async getSavingsInsights(userId, startDate, endDate) {
        const money = await this.moneyFormatter(userId);
        const insights = [];
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.EXPENSE,
                date: (0, typeorm_2.Between)(startDate, endDate),
            },
            relations: ['category'],
        });
        const income = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.INCOME,
                date: (0, typeorm_2.Between)(startDate, endDate),
            },
        });
        const totalIncome = income.reduce((sum, t) => sum + Number(t.amount), 0);
        const totalExpenses = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
        const savings = totalIncome - totalExpenses;
        const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;
        if (savingsRate < 10 && totalIncome > 0) {
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'savings',
                severity: insights_response_dto_1.InsightSeverity.WARNING,
                title: 'Low Savings Rate',
                description: `Your savings rate is ${savingsRate.toFixed(1)}%. Financial experts recommend 20% or higher`,
                actionable: 'Try to increase savings by reducing discretionary spending',
                impact: `Increasing to 20% would save an additional ${money((totalIncome * 0.2 - savings) / 30)}/day`,
                percentage: savingsRate,
                createdAt: new Date(),
            });
        }
        else if (savingsRate >= 20) {
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'savings',
                severity: insights_response_dto_1.InsightSeverity.SUCCESS,
                title: 'Excellent Savings Rate',
                description: `You're saving ${savingsRate.toFixed(1)}% of your income - above the recommended 20%!`,
                actionable: 'Consider investing excess savings for long-term growth',
                impact: `You've saved ${money(savings)} this period`,
                amount: savings,
                percentage: savingsRate,
                createdAt: new Date(),
            });
        }
        const recurringTransactions = this.findRecurringTransactions(transactions);
        const subscriptionTotal = recurringTransactions.reduce((sum, t) => sum + Number(t.amount), 0);
        if (subscriptionTotal > totalExpenses * 0.1) {
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'savings',
                severity: insights_response_dto_1.InsightSeverity.WARNING,
                title: 'High Subscription Costs',
                description: `Recurring subscriptions cost you ${money(subscriptionTotal)}/month (${((subscriptionTotal / totalExpenses) * 100).toFixed(1)}% of expenses)`,
                actionable: 'Review and cancel unused subscriptions',
                impact: `Potential savings of ${money(subscriptionTotal * 0.3)}/month by eliminating 30% of subscriptions`,
                amount: subscriptionTotal,
                createdAt: new Date(),
            });
        }
        return insights;
    }
    async getAnomalyDetection(userId, startDate, endDate) {
        const money = await this.moneyFormatter(userId);
        const insights = [];
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.EXPENSE,
                date: (0, typeorm_2.Between)(startDate, endDate),
            },
            relations: ['category'],
        });
        const historicalStartDate = new Date(startDate);
        historicalStartDate.setMonth(historicalStartDate.getMonth() - 3);
        const historicalTransactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.EXPENSE,
                date: (0, typeorm_2.Between)(historicalStartDate, startDate),
            },
            relations: ['category'],
        });
        const categoryStats = this.calculateCategoryStats(historicalTransactions);
        const unusual = [];
        for (const transaction of transactions) {
            const categoryName = transaction.category?.name || 'Uncategorized';
            const stats = categoryStats[categoryName];
            if (stats) {
                const zScore = (Number(transaction.amount) - stats.mean) / stats.stdDev;
                if (zScore > 2)
                    unusual.push({ transaction, categoryName, mean: stats.mean });
            }
        }
        if (unusual.length > 0) {
            unusual.sort((a, b) => Number(b.transaction.amount) - Number(a.transaction.amount));
            const top = unusual.slice(0, 3);
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'anomaly',
                severity: insights_response_dto_1.InsightSeverity.WARNING,
                title: unusual.length === 1
                    ? 'Unusual Transaction Detected'
                    : `${unusual.length} Unusual Transactions Detected`,
                description: top
                    .map(({ transaction, categoryName, mean }) => `${money(Number(transaction.amount))} on ${categoryName} (${transaction.description}; usual ${money(mean)})`)
                    .join('; ') +
                    (unusual.length > top.length ? ` and ${unusual.length - top.length} more` : ''),
                actionable: 'Verify these are correct and not fraudulent',
                category: top[0].categoryName,
                amount: Number(top[0].transaction.amount),
                relatedData: {
                    transactionIds: unusual.map((u) => u.transaction.id),
                },
                createdAt: new Date(),
            });
        }
        const transactionsByDate = this.groupByDate(transactions);
        const avgDailyTransactions = transactions.length /
            Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        const busiest = Object.entries(transactionsByDate)
            .filter(([, dayTransactions]) => dayTransactions.length > avgDailyTransactions * 2)
            .sort((a, b) => b[1].length - a[1].length)
            .slice(0, 1);
        for (const [date, dayTransactions] of busiest) {
            insights.push({
                id: (0, uuid_1.v4)(),
                type: 'anomaly',
                severity: insights_response_dto_1.InsightSeverity.INFO,
                title: 'High Transaction Activity',
                description: `You made ${dayTransactions.length} transactions on ${date}, which is higher than usual (avg: ${Math.round(avgDailyTransactions)})`,
                actionable: 'Review these transactions to ensure they were all necessary',
                relatedData: { date, count: dayTransactions.length },
                createdAt: new Date(),
            });
        }
        return insights;
    }
    async getCategoryTrendsInsights(userId) {
        const insights = [];
        const trends = await this.getCategoryTrends(userId);
        for (const trend of trends) {
            if (Math.abs(trend.changePercentage) > 15) {
                insights.push({
                    id: (0, uuid_1.v4)(),
                    type: 'trend',
                    severity: trend.trend === 'increasing' ? insights_response_dto_1.InsightSeverity.WARNING : insights_response_dto_1.InsightSeverity.INFO,
                    title: `${trend.category} Spending Trend`,
                    description: `${trend.category} expenses have ${trend.trend === 'increasing' ? 'increased' : 'decreased'} by ${Math.abs(trend.changePercentage).toFixed(1)}% over the past 3 months`,
                    actionable: trend.trend === 'increasing'
                        ? `Monitor and control ${trend.category} spending`
                        : `Great job managing ${trend.category} expenses`,
                    category: trend.category,
                    amount: trend.change,
                    percentage: trend.changePercentage,
                    createdAt: new Date(),
                });
            }
        }
        return insights;
    }
    async getFinancialHealth(userId) {
        const now = new Date();
        const threeMonthsAgo = new Date(now);
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const [transactions, budgets] = await Promise.all([
            (0, date_window_1.findCounted)(this.transactionRepository, {
                where: {
                    userId,
                    date: (0, typeorm_2.Between)(threeMonthsAgo, now),
                },
            }),
            this.currentBudgets(userId),
        ]);
        const income = transactions
            .filter((t) => t.type === 'income')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const expenses = transactions
            .filter((t) => t.type === 'expense')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const savings = income - expenses;
        const budgetSpentMap = new Map();
        for (const budget of budgets) {
            const spent = await this.calculateBudgetSpent(budget, userId);
            budgetSpentMap.set(budget.id, spent);
        }
        const savingsRate = income > 0 ? (savings / income) * 100 : 0;
        const savingsRateScore = Math.min(25, (savingsRate / 20) * 25);
        let budgetAdherenceScore = 0;
        if (budgets.length > 0) {
            const budgetsOnTrack = budgets.filter((b) => Number(budgetSpentMap.get(b.id) || 0) <= Number(b.amount)).length;
            budgetAdherenceScore = (budgetsOnTrack / budgets.length) * 25;
        }
        else {
            budgetAdherenceScore = 15;
        }
        const expenseRatio = income > 0 ? (expenses / income) * 100 : 100;
        const expenseRatioScore = Math.max(0, 25 - (expenseRatio / 100) * 25);
        const monthlyExpenses = this.groupByMonth(transactions.filter((t) => t.type === 'expense'));
        const expenseVariance = this.calculateVariance(Object.values(monthlyExpenses).map((txs) => txs.reduce((sum, t) => sum + Number(t.amount), 0)));
        const stabilityScore = Math.max(0, 25 - expenseVariance / 100);
        const totalScore = Math.round(savingsRateScore + budgetAdherenceScore + expenseRatioScore + stabilityScore);
        let status;
        if (totalScore >= 80)
            status = 'excellent';
        else if (totalScore >= 60)
            status = 'good';
        else if (totalScore >= 40)
            status = 'fair';
        else
            status = 'needs_improvement';
        const previousScore = await this.cacheManager.get(`health_score:${userId}:previous`);
        const currentScoreCache = await this.cacheManager.get(`health_score:${userId}:current`);
        if (currentScoreCache !== null && currentScoreCache !== undefined) {
            await this.cacheManager.set(`health_score:${userId}:previous`, currentScoreCache, 86400000);
        }
        await this.cacheManager.set(`health_score:${userId}:current`, totalScore, 86400000);
        const change = previousScore !== null && previousScore !== undefined ? totalScore - previousScore : 0;
        const recommendations = [];
        if (savingsRateScore < 15) {
            recommendations.push('Increase your savings rate by reducing discretionary spending');
        }
        if (budgetAdherenceScore < 15) {
            recommendations.push('Improve budget adherence by tracking expenses more closely');
        }
        if (expenseRatioScore < 15) {
            recommendations.push('Work on reducing your expense-to-income ratio');
        }
        if (stabilityScore < 15) {
            recommendations.push('Create more consistent spending patterns for better stability');
        }
        return {
            score: totalScore,
            status,
            breakdown: {
                savingsRate: { score: Math.round(savingsRateScore), value: savingsRate },
                budgetAdherence: {
                    score: Math.round(budgetAdherenceScore),
                    value: budgets.length > 0
                        ? (budgets.filter((b) => Number(budgetSpentMap.get(b.id) || 0) <= Number(b.amount))
                            .length /
                            budgets.length) *
                            100
                        : 0,
                },
                expenseRatio: { score: Math.round(expenseRatioScore), value: expenseRatio },
                stability: { score: Math.round(stabilityScore), value: 100 - expenseVariance },
            },
            trend: {
                change: Math.round(change),
                direction: change > 0 ? 'up' : change < 0 ? 'down' : 'stable',
            },
            recommendations,
        };
    }
    async getSavingsOpportunities(userId, startDate, endDate) {
        const money = await this.moneyFormatter(userId);
        const opportunities = [];
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.EXPENSE,
                date: (0, typeorm_2.Between)(startDate, endDate),
            },
            relations: ['category'],
        });
        const byCategory = this.groupByCategory(transactions);
        for (const [category, amount] of Object.entries(byCategory)) {
            if (category.toLowerCase().includes('dining') ||
                category.toLowerCase().includes('restaurant') ||
                category.toLowerCase().includes('food')) {
                if (amount > 200) {
                    opportunities.push({
                        id: (0, uuid_1.v4)(),
                        category,
                        description: `You spent ${money(amount)} on ${category.toLowerCase()}`,
                        potentialSavings: amount * 0.3,
                        difficulty: 'easy',
                        timeframe: 'immediate',
                        actionable: 'Cook at home 2-3 more times per week',
                    });
                }
            }
            if (category.toLowerCase().includes('entertainment') ||
                category.toLowerCase().includes('hobby')) {
                if (amount > 150) {
                    opportunities.push({
                        id: (0, uuid_1.v4)(),
                        category,
                        description: `${category} expenses are ${money(amount)}/month`,
                        potentialSavings: amount * 0.2,
                        difficulty: 'medium',
                        timeframe: 'short_term',
                        actionable: 'Look for free or low-cost entertainment alternatives',
                    });
                }
            }
            if (category.toLowerCase().includes('transport') ||
                category.toLowerCase().includes('gas') ||
                category.toLowerCase().includes('fuel')) {
                if (amount > 300) {
                    opportunities.push({
                        id: (0, uuid_1.v4)(),
                        category,
                        description: `Transportation costs are ${money(amount)}/month`,
                        potentialSavings: amount * 0.15,
                        difficulty: 'medium',
                        timeframe: 'long_term',
                        actionable: 'Consider carpooling, public transit, or remote work options',
                    });
                }
            }
        }
        const recurring = this.findRecurringTransactions(transactions);
        if (recurring.length > 3) {
            const total = recurring.reduce((sum, t) => sum + Number(t.amount), 0);
            opportunities.push({
                id: (0, uuid_1.v4)(),
                category: 'Subscriptions',
                description: `You have ${recurring.length} recurring subscriptions totaling ${money(total)}/month`,
                potentialSavings: total * 0.3,
                difficulty: 'easy',
                timeframe: 'immediate',
                actionable: 'Cancel unused subscriptions and negotiate better rates',
            });
        }
        return opportunities.sort((a, b) => b.potentialSavings - a.potentialSavings);
    }
    async getCategoryTrends(userId) {
        const now = new Date();
        const trends = [];
        const monthKey = (d) => (0, date_fns_1.format)(new Date(d), 'yyyy-MM');
        const [thisMonth, prevMonth] = [0, 1].map((offset) => monthKey((0, date_fns_1.subMonths)(now, offset)));
        const dayOfMonth = now.getDate();
        const projection = (0, date_fns_1.getDaysInMonth)(now) / dayOfMonth;
        const allTransactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.EXPENSE,
                date: (0, typeorm_2.MoreThanOrEqual)((0, date_fns_1.startOfMonth)((0, date_fns_1.subMonths)(now, 2))),
            },
            relations: ['category'],
        });
        const categories = [
            ...new Set(allTransactions.map((t) => t.category?.name || 'Uncategorized')),
        ];
        for (const category of categories) {
            const categoryTransactions = allTransactions.filter((t) => (t.category?.name || 'Uncategorized') === category);
            const currentMonth = categoryTransactions
                .filter((t) => monthKey(t.date) === thisMonth)
                .reduce((sum, t) => sum + Number(t.amount), 0);
            const lastMonth = categoryTransactions
                .filter((t) => monthKey(t.date) === prevMonth)
                .reduce((sum, t) => sum + Number(t.amount), 0);
            const threeMonthSum = categoryTransactions.reduce((sum, t) => sum + Number(t.amount), 0);
            const threeMonthAvg = threeMonthSum / 3;
            const change = currentMonth * projection - lastMonth;
            const changePercentage = lastMonth > 0 && dayOfMonth >= 7 ? Math.round((change / lastMonth) * 1000) / 10 : 0;
            let trend;
            if (changePercentage > 10)
                trend = 'increasing';
            else if (changePercentage < -10)
                trend = 'decreasing';
            else
                trend = 'stable';
            trends.push({
                category,
                currentMonth,
                lastMonth,
                threeMonthAvg,
                change,
                changePercentage,
                trend,
            });
        }
        return trends.sort((a, b) => b.currentMonth - a.currentMonth);
    }
    async getPredictions(userId) {
        const money = await this.moneyFormatter(userId);
        const now = new Date();
        const threeMonthsAgo = new Date(now);
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                date: (0, typeorm_2.Between)(threeMonthsAgo, now),
            },
            relations: ['category'],
        });
        const expenses = transactions.filter((t) => t.type === 'expense');
        const income = transactions.filter((t) => t.type === 'income');
        const monthlyIncome = income.reduce((sum, t) => sum + Number(t.amount), 0) / 3;
        const categories = [...new Set(expenses.map((t) => t.category?.name || 'Uncategorized'))];
        const byCategory = [];
        for (const category of categories) {
            const categoryExpenses = expenses.filter((t) => (t.category?.name || 'Uncategorized') === category);
            const avgAmount = categoryExpenses.reduce((sum, t) => sum + Number(t.amount), 0) / 3;
            const recent = categoryExpenses.slice(-10).reduce((sum, t) => sum + Number(t.amount), 0);
            const older = categoryExpenses.slice(0, 10).reduce((sum, t) => sum + Number(t.amount), 0);
            const trend = recent > older ? 1.1 : 0.9;
            byCategory.push({
                category,
                predictedAmount: avgAmount * trend,
                confidence: Math.min(95, categoryExpenses.length * 10),
                historicalAverage: avgAmount,
                basis: 'Based on 3-month average with trend adjustment',
            });
        }
        const predictedExpenses = byCategory.reduce((sum, p) => sum + p.predictedAmount, 0);
        const expectedSavings = monthlyIncome - predictedExpenses;
        const budgets = await this.currentBudgets(userId);
        const budgetRisks = [];
        for (const budget of budgets) {
            const categoryPrediction = byCategory.find((p) => p.category === budget.name);
            if (categoryPrediction && categoryPrediction.predictedAmount > Number(budget.amount)) {
                budgetRisks.push(`${budget.name} budget at risk (predicted: ${money(categoryPrediction.predictedAmount)}, budget: ${money(Number(budget.amount))})`);
            }
        }
        return {
            nextMonthExpenses: Math.round(predictedExpenses),
            expectedSavings: Math.round(expectedSavings),
            budgetRisks,
            confidence: 75,
            byCategory: byCategory.sort((a, b) => b.predictedAmount - a.predictedAmount),
        };
    }
    async generateAIInsights(userId, startDate, endDate, _existingInsights) {
        const money = await this.moneyFormatter(userId);
        if (!this.openai) {
            return [];
        }
        try {
            const [transactions, budgets] = await Promise.all([
                (0, date_window_1.findCounted)(this.transactionRepository, {
                    where: {
                        userId,
                        date: (0, typeorm_2.Between)(startDate, endDate),
                    },
                    relations: ['category'],
                }),
                this.currentBudgets(userId),
            ]);
            const income = transactions
                .filter((t) => t.type === 'income')
                .reduce((sum, t) => sum + Number(t.amount), 0);
            const expenses = transactions
                .filter((t) => t.type === 'expense')
                .reduce((sum, t) => sum + Number(t.amount), 0);
            const categoryBreakdown = this.groupByCategory(transactions.filter((t) => t.type === 'expense'));
            const topCategories = Object.entries(categoryBreakdown)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 5)
                .map(([name, amount]) => `${name}: ${money(amount)} (${((amount / expenses) * 100).toFixed(1)}%)`);
            const prompt = `Analyze this user's financial data and provide 3 unique, actionable insights in JSON format.

Income: ${money(income)}
Expenses: ${money(expenses)}
Net: ${money(income - expenses)}
Savings Rate: ${income > 0 ? (((income - expenses) / income) * 100).toFixed(1) : 0}%

Top Spending Categories:
${topCategories.join('\n')}

Budgets: ${budgets.length} active budgets

Provide insights as a JSON array with this structure:
[
  {
    "type": "spending|budget|savings|trend",
    "severity": "info|warning|success",
    "title": "Brief title",
    "description": "Detailed insight",
    "actionable": "Specific action to take",
    "impact": "Expected benefit"
  }
]

Focus on unique insights not covered in existing analysis. Be specific and actionable.`;
            const completion = await this.openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 800,
            });
            const responseText = completion.choices[0]?.message?.content?.trim();
            const jsonMatch = responseText.match(/\[[\s\S]*\]/);
            if (!jsonMatch) {
                return [];
            }
            const aiInsights = JSON.parse(jsonMatch[0]);
            return aiInsights.map((insight) => ({
                id: (0, uuid_1.v4)(),
                type: insight.type || 'ai',
                severity: insight.severity || insights_response_dto_1.InsightSeverity.INFO,
                title: insight.title,
                description: insight.description,
                actionable: insight.actionable,
                impact: insight.impact,
                createdAt: new Date(),
            }));
        }
        catch (error) {
            this.logger.error('Failed to generate AI insights', error instanceof Error ? error.stack : error);
            return [];
        }
    }
    async invalidateCache(userId) {
        const keys = [`${CACHE_PREFIX}${userId}:*`];
        for (const key of keys) {
            await this.cacheManager.del(key);
        }
    }
    groupByCategory(transactions) {
        return transactions.reduce((acc, t) => {
            const category = t.category?.name || 'Uncategorized';
            acc[category] = (acc[category] || 0) + Number(t.amount);
            return acc;
        }, {});
    }
    groupByDayOfWeek(transactions) {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        return transactions.reduce((acc, t) => {
            const day = days[new Date(t.date).getDay()];
            acc[day] = (acc[day] || 0) + Number(t.amount);
            return acc;
        }, {});
    }
    groupByDate(transactions) {
        return transactions.reduce((acc, t) => {
            const date = new Date(t.date).toISOString().split('T')[0];
            if (!acc[date])
                acc[date] = [];
            acc[date].push(t);
            return acc;
        }, {});
    }
    groupByMonth(transactions) {
        return transactions.reduce((acc, t) => {
            const month = new Date(t.date).toISOString().slice(0, 7);
            if (!acc[month])
                acc[month] = [];
            acc[month].push(t);
            return acc;
        }, {});
    }
    findRecurringTransactions(transactions) {
        const recurring = [];
        const seen = new Set();
        for (let i = 0; i < transactions.length; i++) {
            const t1 = transactions[i];
            const key = `${t1.description.toLowerCase()}_${Number(t1.amount).toFixed(0)}`;
            if (seen.has(key))
                continue;
            let matchCount = 1;
            for (let j = i + 1; j < transactions.length; j++) {
                const t2 = transactions[j];
                if (t1.description.toLowerCase() === t2.description.toLowerCase() &&
                    Math.abs(Number(t1.amount) - Number(t2.amount)) < 1) {
                    matchCount++;
                }
            }
            if (matchCount >= 2) {
                recurring.push(t1);
                seen.add(key);
            }
        }
        return recurring;
    }
    calculateCategoryStats(transactions) {
        const byCategory = transactions.reduce((acc, t) => {
            const category = t.category?.name || 'Uncategorized';
            if (!acc[category])
                acc[category] = [];
            acc[category].push(Number(t.amount));
            return acc;
        }, {});
        const stats = {};
        for (const [category, amounts] of Object.entries(byCategory)) {
            const mean = amounts.reduce((sum, a) => sum + a, 0) / amounts.length;
            const variance = amounts.reduce((sum, a) => sum + Math.pow(a - mean, 2), 0) / amounts.length;
            const stdDev = Math.sqrt(variance);
            stats[category] = { mean, stdDev };
        }
        return stats;
    }
    calculateVariance(values) {
        if (values.length === 0)
            return 0;
        const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
        const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
        return Math.sqrt(variance);
    }
    curate(insights) {
        const severityOrder = { error: 0, warning: 1, info: 2, success: 3 };
        const ranked = [...insights].sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity] ||
            Math.abs(Number(b.amount) || 0) - Math.abs(Number(a.amount) || 0));
        const seen = new Set();
        return ranked
            .filter((insight) => {
            if (!insight.category)
                return true;
            const key = insight.category.toLowerCase();
            if (seen.has(key))
                return false;
            seen.add(key);
            return true;
        })
            .slice(0, MAX_INSIGHTS);
    }
    currentBudgets(userId) {
        const now = new Date();
        return this.budgetRepository.find({
            where: {
                userId,
                isActive: true,
                startDate: (0, typeorm_2.LessThanOrEqual)(now),
                endDate: (0, typeorm_2.MoreThanOrEqual)(now),
            },
        });
    }
    async moneyFormatter(userId) {
        const settings = await this.userSettingsRepository.findOne({
            where: { userId },
            select: ['currency'],
        });
        const currency = settings?.currency || DEFAULT_CURRENCY;
        const format = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
            style: 'currency',
            currency,
            maximumFractionDigits: 2,
        });
        return (amount) => format.format(amount);
    }
    async calculateBudgetSpent(budget, userId) {
        const where = {
            userId,
            type: entities_1.TransactionType.EXPENSE,
            date: (0, typeorm_2.Between)(budget.startDate, budget.endDate),
        };
        if (budget.categoryId) {
            where.categoryId = budget.categoryId;
        }
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, { where });
        return transactions.reduce((sum, t) => sum + Number(t.amount), 0);
    }
};
exports.InsightsService = InsightsService;
exports.InsightsService = InsightsService = InsightsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.UserSetting)),
    __param(4, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository, Object, config_1.ConfigService])
], InsightsService);
