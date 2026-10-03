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
exports.AuditService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let AuditService = class AuditService {
    constructor(auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }
    async getAuditLogs(userId, filters) {
        const { page = 1, limit = 50, startDate, endDate, action, entityType, entityId, search, } = filters;
        const where = {
            userId,
        };
        if (startDate && endDate) {
            where.createdAt = (0, typeorm_2.Between)(new Date(startDate), new Date(endDate));
        }
        if (action) {
            where.action = action;
        }
        if (entityType) {
            where.entityKind = entityType;
        }
        if (entityId) {
            where.entityId = entityId;
        }
        const skip = (page - 1) * limit;
        let queryBuilder = this.auditLogRepository.createQueryBuilder('audit').where(where);
        if (search) {
            queryBuilder = queryBuilder.andWhere('(audit.description ILIKE :search OR audit.entityId = :searchExact)', { search: `%${search}%`, searchExact: search });
        }
        const [logs, total] = await queryBuilder
            .orderBy('audit.createdAt', 'DESC')
            .skip(skip)
            .take(limit)
            .getManyAndCount();
        const data = logs.map((log) => this.mapToDto(log));
        const totalPages = Math.ceil(total / limit);
        return {
            logs: data,
            total,
            page,
            limit,
            totalPages,
            hasMore: page < totalPages,
            filters: {
                action,
                entityType,
                startDate,
                endDate,
                search,
            },
        };
    }
    async getEntityAuditLogs(userId, entityType, entityId) {
        const logs = await this.auditLogRepository.find({
            where: {
                userId,
                entityKind: entityType,
                entityId,
            },
            order: {
                createdAt: 'DESC',
            },
        });
        return logs.map((log) => this.mapToDto(log));
    }
    async getTransactionHistory(userId, transactionId) {
        return this.getEntityAuditLogs(userId, 'Transaction', transactionId);
    }
    async createAuditLog(data) {
        const auditLog = this.auditLogRepository.create({
            userId: data.userId,
            action: data.action,
            entityKind: data.entityType?.toLowerCase(),
            entityId: data.entityId ?? '',
            oldValue: data.oldValues ?? null,
            newValue: data.newValues ?? null,
            ipAddress: data.ipAddress ?? null,
            userAgent: data.userAgent ?? null,
            metadata: data.description ? { description: data.description } : null,
        });
        return this.auditLogRepository.save(auditLog);
    }
    async log(data) {
        return this.createAuditLog(data);
    }
    async getUserActivity(userId, startDate, endDate) {
        const logs = await this.auditLogRepository.find({
            where: {
                userId,
                createdAt: (0, typeorm_2.Between)(startDate, endDate),
            },
            order: {
                createdAt: 'DESC',
            },
        });
        const activitiesByDate = new Map();
        logs.forEach((log) => {
            const dateKey = log.createdAt.toISOString().split('T')[0];
            if (!activitiesByDate.has(dateKey)) {
                activitiesByDate.set(dateKey, new Map());
            }
            const dateActions = activitiesByDate.get(dateKey);
            const currentCount = dateActions.get(log.action) || 0;
            dateActions.set(log.action, currentCount + 1);
        });
        const activities = Array.from(activitiesByDate.entries())
            .map(([date, actionsMap]) => {
            const actions = Array.from(actionsMap.entries()).map(([action, count]) => ({
                action,
                count,
            }));
            const totalActions = actions.reduce((sum, a) => sum + a.count, 0);
            return {
                date,
                actions,
                totalActions,
            };
        })
            .sort((a, b) => b.date.localeCompare(a.date));
        return {
            activities,
            totalActions: logs.length,
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
        };
    }
    mapToDto(log) {
        const changes = this.computeChanges(log.oldValue, log.newValue);
        return {
            id: log.id,
            userId: log.userId,
            action: log.action,
            entityType: log.entityKind,
            entityId: log.entityId,
            oldValues: log.oldValue,
            newValues: log.newValue,
            changes,
            ipAddress: log.ipAddress,
            userAgent: log.userAgent,
            description: log.metadata?.description ?? null,
            createdAt: log.createdAt,
        };
    }
    computeChanges(oldValues, newValues) {
        const changes = {};
        if (!oldValues || !newValues) {
            return changes;
        }
        const allKeys = new Set([...Object.keys(oldValues), ...Object.keys(newValues)]);
        allKeys.forEach((key) => {
            const oldValue = oldValues[key];
            const newValue = newValues[key];
            if (JSON.stringify(oldValue) === JSON.stringify(newValue)) {
                return;
            }
            changes[key] = {
                before: oldValue,
                after: newValue,
            };
        });
        return changes;
    }
    async logTransactionChange(userId, action, transactionId, oldValues, newValues, description) {
        await this.createAuditLog({
            userId,
            action,
            entityType: entities_1.AuditEntityKind.TRANSACTION,
            entityId: transactionId,
            oldValues,
            newValues,
            description,
        });
    }
    async getStatistics(userId) {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const counts = await this.auditLogRepository
            .createQueryBuilder('audit')
            .select('COUNT(*)', 'total')
            .addSelect('COUNT(*) FILTER (WHERE audit.createdAt BETWEEN :startOfToday AND :now)', 'today')
            .addSelect('COUNT(*) FILTER (WHERE audit.createdAt BETWEEN :startOfWeek AND :now)', 'week')
            .addSelect('COUNT(*) FILTER (WHERE audit.createdAt BETWEEN :startOfMonth AND :now)', 'month')
            .where('audit.userId = :userId', { userId })
            .setParameters({ startOfToday, startOfWeek, startOfMonth, now })
            .getRawOne();
        const total = parseInt(counts.total, 10);
        const today = parseInt(counts.today, 10);
        const thisWeek = parseInt(counts.week, 10);
        const thisMonth = parseInt(counts.month, 10);
        const byActionQuery = await this.auditLogRepository
            .createQueryBuilder('audit')
            .select('audit.action', 'action')
            .addSelect('COUNT(*)', 'count')
            .where('audit.userId = :userId', { userId })
            .groupBy('audit.action')
            .getRawMany();
        const byAction = byActionQuery.map((row) => ({
            action: row.action,
            count: parseInt(row.count, 10),
        }));
        const byEntityQuery = await this.auditLogRepository
            .createQueryBuilder('audit')
            .select('audit.entityKind', 'entityType')
            .addSelect('COUNT(*)', 'count')
            .where('audit.userId = :userId', { userId })
            .groupBy('audit.entityKind')
            .orderBy('count', 'DESC')
            .getRawMany();
        const byEntity = byEntityQuery.map((row) => ({
            entityType: row.entityType,
            count: parseInt(row.count, 10),
        }));
        const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const recentLogs = await this.auditLogRepository.find({
            where: {
                userId,
                createdAt: (0, typeorm_2.Between)(last24Hours, now),
            },
            order: {
                createdAt: 'ASC',
            },
        });
        const hourCounts = new Map();
        recentLogs.forEach((log) => {
            const hour = log.createdAt.getHours();
            hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
        });
        const recentActivity = Array.from(hourCounts.entries())
            .map(([hour, count]) => ({ hour, count }))
            .sort((a, b) => a.hour - b.hour);
        return {
            total,
            today,
            thisWeek,
            thisMonth,
            byAction,
            byEntity,
            recentActivity,
        };
    }
};
exports.AuditService = AuditService;
exports.AuditService = AuditService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.AuditLog)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], AuditService);
