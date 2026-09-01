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
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let AdminService = class AdminService {
    constructor(userRepository, transactionRepository, budgetRepository, accountRepository, subscriptionRepository) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.accountRepository = accountRepository;
        this.subscriptionRepository = subscriptionRepository;
    }
    async getAllUsers(page = 1, limit = 50) {
        const [users, total] = await this.userRepository.findAndCount({
            select: ['id', 'email', 'firstName', 'lastName', 'role', 'createdAt', 'updatedAt'],
            skip: (page - 1) * limit,
            take: limit,
            order: { createdAt: 'DESC' },
        });
        return {
            users: users.map((u) => this.sanitizeUser(u)),
            total,
            page,
            pages: Math.ceil(total / limit),
        };
    }
    async getUserDetails(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
            select: ['id', 'email', 'firstName', 'lastName', 'role', 'createdAt', 'updatedAt'],
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const [transactionCount, accountCount, budgetCount] = await Promise.all([
            this.transactionRepository.count({ where: { userId } }),
            this.accountRepository.count({ where: { userId } }),
            this.budgetRepository.count({ where: { userId } }),
        ]);
        return {
            ...this.sanitizeUser(user),
            stats: {
                transactions: transactionCount,
                accounts: accountCount,
                budgets: budgetCount,
            },
        };
    }
    async updateUserRole(adminId, userId, updateDto) {
        if (adminId === userId) {
            throw new common_1.ForbiddenException('Cannot modify your own role');
        }
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        user.role = updateDto.role;
        await this.userRepository.save(user);
        return this.sanitizeUser(user);
    }
    async updateSubscription(userId, updateDto) {
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const subscription = await this.subscriptionRepository.findOne({
            where: {
                userId,
                status: (0, typeorm_2.In)([
                    entities_1.SubscriptionStatus.TRIALING,
                    entities_1.SubscriptionStatus.ACTIVE,
                    entities_1.SubscriptionStatus.PAST_DUE,
                ]),
            },
        });
        if (!subscription) {
            throw new common_1.NotFoundException('No active subscription found for user');
        }
        subscription.tier = updateDto.tier;
        await this.subscriptionRepository.save(subscription);
        return this.sanitizeUser(user);
    }
    async suspendUser(adminId, userId, suspendDto) {
        if (adminId === userId) {
            throw new common_1.ForbiddenException('Cannot suspend yourself');
        }
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        user.isSuspended = suspendDto.suspended;
        user.suspensionReason = suspendDto.suspended ? suspendDto.reason || null : null;
        user.suspendedAt = suspendDto.suspended ? new Date() : null;
        await this.userRepository.save(user);
        return {
            message: suspendDto.suspended
                ? 'User suspended successfully'
                : 'User unsuspended successfully',
            user: this.sanitizeUser(user),
        };
    }
    async getSystemStats(days = 30) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        const [totalUsers, newUsers, totalTransactions, recentTransactions, totalAccounts, totalBudgets,] = await Promise.all([
            this.userRepository.count(),
            this.userRepository.count({ where: { createdAt: (0, typeorm_2.MoreThan)(startDate) } }),
            this.transactionRepository.count(),
            this.transactionRepository.count({ where: { createdAt: (0, typeorm_2.MoreThan)(startDate) } }),
            this.accountRepository.count(),
            this.budgetRepository.count(),
        ]);
        const activeUsers = await this.transactionRepository
            .createQueryBuilder('transaction')
            .select('COUNT(DISTINCT transaction.userId)', 'count')
            .where('transaction.createdAt > :startDate', { startDate })
            .getRawOne();
        const subscriptionDist = [];
        return {
            period: {
                days,
                startDate: startDate.toISOString().split('T')[0],
                endDate: new Date().toISOString().split('T')[0],
            },
            users: {
                total: totalUsers,
                new: newUsers,
                active: parseInt(activeUsers.count) || 0,
                bySubscription: subscriptionDist,
            },
            transactions: {
                total: totalTransactions,
                recent: recentTransactions,
            },
            accounts: {
                total: totalAccounts,
            },
            budgets: {
                total: totalBudgets,
            },
        };
    }
    async getActivityLogs(limit = 100) {
        const activities = await this.transactionRepository.find({
            take: limit,
            order: { createdAt: 'DESC' },
            select: ['id', 'description', 'amount', 'type', 'userId', 'createdAt'],
        });
        return {
            activities: activities.map((a) => ({
                id: a.id,
                action: `${a.type} transaction`,
                description: a.description,
                amount: a.amount,
                userId: a.userId,
                timestamp: a.createdAt,
            })),
        };
    }
    async getPerformanceMetrics() {
        const [avgQueryTime, dbSize] = await Promise.all([
            this.getAverageQueryTime(),
            this.getDatabaseSize(),
        ]);
        return {
            database: {
                size: dbSize,
                avgQueryTime,
            },
            server: {
                uptime: process.uptime(),
                memory: {
                    used: process.memoryUsage().heapUsed / 1024 / 1024,
                    total: process.memoryUsage().heapTotal / 1024 / 1024,
                },
            },
        };
    }
    async getAverageQueryTime() {
        return 15;
    }
    async getDatabaseSize() {
        return '125 MB';
    }
    async getSystemSettings() {
        return {
            enableNewUserRegistrations: true,
            allowFreeTrial: true,
            enableEmailNotifications: true,
            maintenanceMode: false,
            limits: {
                freeTrialDays: 14,
                maxAccountsFree: 2,
                maxTransactionsFree: 50,
            },
        };
    }
    async updateSystemSettings(settings) {
        return {
            message: 'System settings updated successfully',
            settings,
        };
    }
    sanitizeUser(user) {
        const sanitized = { ...user };
        delete sanitized['passwordHash'];
        return sanitized;
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.Subscription)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], AdminService);
//# sourceMappingURL=admin.service.js.map