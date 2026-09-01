"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminDashboardService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const os = __importStar(require("os"));
let AdminDashboardService = class AdminDashboardService {
    constructor(userRepository, transactionRepository, auditLogRepository, budgetRepository) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.auditLogRepository = auditLogRepository;
        this.budgetRepository = budgetRepository;
    }
    async getSystemMetrics() {
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        const cpuUsage = os.loadavg();
        const uptime = os.uptime();
        return {
            memory: {
                total: Math.round((totalMem / 1024 / 1024 / 1024) * 100) / 100,
                used: Math.round((usedMem / 1024 / 1024 / 1024) * 100) / 100,
                free: Math.round((freeMem / 1024 / 1024 / 1024) * 100) / 100,
                usagePercentage: Math.round((usedMem / totalMem) * 100),
            },
            cpu: {
                loadAverage: cpuUsage,
                cores: os.cpus().length,
            },
            system: {
                platform: os.platform(),
                uptime: Math.round(uptime / 3600),
                hostname: os.hostname(),
            },
            timestamp: new Date(),
        };
    }
    async getUserActivityMetrics(days = 30) {
        const since = new Date();
        since.setDate(since.getDate() - days);
        const totalUsers = await this.userRepository.count();
        const activeUsers = await this.userRepository.count({
            where: { updatedAt: (0, typeorm_2.MoreThan)(since) },
        });
        const newUsers = await this.userRepository.count({
            where: { createdAt: (0, typeorm_2.MoreThan)(since) },
        });
        const tierDistribution = [];
        const dailyActiveUsers = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            const nextDate = new Date(date);
            nextDate.setDate(nextDate.getDate() + 1);
            const count = await this.userRepository.count({
                where: {
                    updatedAt: (0, typeorm_2.MoreThan)(date),
                },
            });
            dailyActiveUsers.push({
                date: date.toISOString().split('T')[0],
                count,
            });
        }
        return {
            totalUsers,
            activeUsers,
            newUsers,
            inactiveUsers: totalUsers - activeUsers,
            activePercentage: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
            tierDistribution,
            dailyActiveUsers,
        };
    }
    async getFeatureUsageAnalytics() {
        const now = new Date();
        const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const transactionStats = {
            total: await this.transactionRepository.count(),
            lastMonth: await this.transactionRepository.count({
                where: { createdAt: (0, typeorm_2.MoreThan)(lastMonth) },
            }),
            avgPerUser: 0,
        };
        const groupStats = { total: 0, active: 0, lastMonth: 0 };
        const budgetStats = {
            total: await this.budgetRepository.count(),
            lastMonth: await this.budgetRepository.count({
                where: { createdAt: (0, typeorm_2.MoreThan)(lastMonth) },
            }),
        };
        const userCount = await this.userRepository.count();
        transactionStats.avgPerUser =
            userCount > 0 ? Math.round(transactionStats.total / userCount) : 0;
        const featureUsage = await this.auditLogRepository
            .createQueryBuilder('log')
            .select('log.action', 'feature')
            .addSelect('COUNT(*)', 'count')
            .where('log.createdAt > :since', { since: lastMonth })
            .groupBy('log.action')
            .orderBy('count', 'DESC')
            .limit(10)
            .getRawMany();
        return {
            transactions: transactionStats,
            groups: groupStats,
            budgets: budgetStats,
            featureUsage,
        };
    }
    async getDatabaseMetrics() {
        const tables = [
            { name: 'users', repository: this.userRepository },
            { name: 'transactions', repository: this.transactionRepository },
            { name: 'budgets', repository: this.budgetRepository },
            { name: 'audit_logs', repository: this.auditLogRepository },
        ];
        const tableStats = await Promise.all(tables.map(async ({ name, repository }) => ({
            name,
            count: await repository.count(),
        })));
        return {
            tables: tableStats,
            totalRecords: tableStats.reduce((sum, table) => sum + table.count, 0),
        };
    }
    async getUserActivityHeatmap() {
        const last7Days = new Date();
        last7Days.setDate(last7Days.getDate() - 7);
        const activities = await this.auditLogRepository
            .createQueryBuilder('log')
            .select('DATE(log.createdAt)', 'date')
            .addSelect('EXTRACT(HOUR FROM log.createdAt)', 'hour')
            .addSelect('COUNT(*)', 'count')
            .where('log.createdAt > :since', { since: last7Days })
            .groupBy('date, hour')
            .orderBy('date', 'DESC')
            .addOrderBy('hour', 'ASC')
            .getRawMany();
        return activities.map((activity) => ({
            date: activity.date,
            hour: parseInt(activity.hour, 10),
            count: parseInt(activity.count, 10),
        }));
    }
    async getErrorRateMetrics() {
        const last24Hours = new Date();
        last24Hours.setHours(last24Hours.getHours() - 24);
        const totalLogs = await this.auditLogRepository.count({
            where: { createdAt: (0, typeorm_2.MoreThan)(last24Hours) },
        });
        const hourlyActivity = [];
        for (let i = 23; i >= 0; i--) {
            const hour = new Date();
            hour.setHours(hour.getHours() - i);
            hour.setMinutes(0, 0, 0);
            const nextHour = new Date(hour);
            nextHour.setHours(nextHour.getHours() + 1);
            const count = await this.auditLogRepository.count({
                where: {
                    createdAt: (0, typeorm_2.MoreThan)(hour),
                },
            });
            hourlyActivity.push({
                hour: hour.getHours(),
                count,
            });
        }
        return {
            last24Hours: totalLogs,
            hourlyActivity,
        };
    }
    async getDashboardData() {
        const [systemMetrics, userActivity, featureUsage, dbMetrics] = await Promise.all([
            this.getSystemMetrics(),
            this.getUserActivityMetrics(),
            this.getFeatureUsageAnalytics(),
            this.getDatabaseMetrics(),
        ]);
        return {
            system: systemMetrics,
            users: userActivity,
            features: featureUsage,
            database: dbMetrics,
            generatedAt: new Date(),
        };
    }
};
exports.AdminDashboardService = AdminDashboardService;
exports.AdminDashboardService = AdminDashboardService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.AuditLog)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], AdminDashboardService);
//# sourceMappingURL=admin-dashboard.service.js.map