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
exports.DashboardService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const transaction_entity_1 = require("../../database/entities/transaction.entity");
const enums_1 = require("../../database/entities/enums");
const category_entity_1 = require("../../database/entities/category.entity");
const reminder_entity_1 = require("../../database/entities/reminder.entity");
const budget_entity_1 = require("../../database/entities/budget.entity");
let DashboardService = class DashboardService {
    constructor(transactionRepository, categoryRepository, reminderRepository, budgetRepository) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.reminderRepository = reminderRepository;
        this.budgetRepository = budgetRepository;
    }
    async getCategoryStats(userId, startDate, endDate) {
        const stats = await this.transactionRepository
            .createQueryBuilder('t')
            .select('t.categoryId', 'categoryId')
            .addSelect('c.name', 'categoryName')
            .addSelect('SUM(t.amount)', 'amount')
            .addSelect('COUNT(*)', 'count')
            .leftJoin(category_entity_1.Category, 'c', 'c.id = t.categoryId')
            .where('t.userId = :userId', { userId })
            .andWhere('t.type = :type', { type: enums_1.TransactionType.EXPENSE })
            .andWhere('t.date BETWEEN :startDate AND :endDate', {
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0],
        })
            .groupBy('t.categoryId, c.name')
            .orderBy('amount', 'DESC')
            .getRawMany();
        const total = stats.reduce((sum, s) => sum + Number(s.amount), 0);
        return stats.map((s) => ({
            categoryId: s.categoryId,
            categoryName: s.categoryName || 'Uncategorized',
            amount: Number(s.amount),
            percentage: total > 0 ? (Number(s.amount) / total) * 100 : 0,
            count: Number(s.count),
        }));
    }
    async getBills(userId) {
        const now = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(now.getDate() + 30);
        const reminders = await this.reminderRepository.find({
            where: {
                userId,
                dueDate: (0, typeorm_2.Between)(now, thirtyDaysFromNow),
                status: 'active',
            },
            order: { dueDate: 'ASC' },
            take: 10,
        });
        return reminders.map((r) => ({
            id: r.id,
            name: r.title,
            amount: Number(r.amount) || 0,
            dueDate: r.dueDate.toISOString(),
            isPaid: r.status === 'completed',
            categoryId: r.categoryId,
        }));
    }
    async getGoals(userId) {
        const currentYear = new Date().getFullYear();
        const budgets = await this.budgetRepository.find({
            where: {
                userId,
            },
            take: 5,
        });
        return budgets.map((budget) => {
            const targetAmount = Number(budget.amount);
            const currentAmount = 0;
            return {
                id: budget.id,
                name: `${budget.name || 'Budget'} Goal`,
                targetAmount,
                currentAmount,
                deadline: `${currentYear}-12-31`,
                status: 'on_track',
            };
        });
    }
    async getCashFlow(userId, period = 'month') {
        const endDate = new Date();
        const startDate = new Date();
        if (period === 'week') {
            startDate.setDate(endDate.getDate() - 7);
        }
        else if (period === 'month') {
            startDate.setDate(endDate.getDate() - 30);
        }
        else {
            startDate.setDate(endDate.getDate() - 365);
        }
        const data = await this.transactionRepository
            .createQueryBuilder('t')
            .select('DATE(t.date)', 'date')
            .addSelect("SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END)", 'income')
            .addSelect("SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END)", 'expenses')
            .where('t.userId = :userId', { userId })
            .andWhere('t.date BETWEEN :startDate AND :endDate', {
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0],
        })
            .groupBy('DATE(t.date)')
            .orderBy('date', 'ASC')
            .getRawMany();
        let balance = 0;
        return data.map((d) => {
            const income = Number(d.income) || 0;
            const expenses = Number(d.expenses) || 0;
            balance += income - expenses;
            return {
                date: d.date,
                income,
                expenses,
                balance,
            };
        });
    }
    async getDashboardSummary(userId) {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        const [categoryStats, bills, goals, cashFlow] = await Promise.all([
            this.getCategoryStats(userId, startOfMonth, endOfMonth),
            this.getBills(userId),
            this.getGoals(userId),
            this.getCashFlow(userId, 'month'),
        ]);
        const totalIncome = cashFlow.reduce((sum, d) => sum + d.income, 0) || 0;
        const totalExpenses = cashFlow.reduce((sum, d) => sum + d.expenses, 0) || 0;
        const netSavings = totalIncome - totalExpenses;
        return {
            categoryStats,
            bills,
            goals,
            cashFlow,
            summary: {
                totalIncome,
                totalExpenses,
                netSavings,
                savingsRate: totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0,
            },
        };
    }
};
exports.DashboardService = DashboardService;
exports.DashboardService = DashboardService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(transaction_entity_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(category_entity_1.Category)),
    __param(2, (0, typeorm_1.InjectRepository)(reminder_entity_1.Reminder)),
    __param(3, (0, typeorm_1.InjectRepository)(budget_entity_1.Budget)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], DashboardService);
//# sourceMappingURL=dashboard.service.js.map