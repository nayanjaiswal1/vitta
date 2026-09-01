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
exports.SpendingLimitService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const schedule_1 = require("@nestjs/schedule");
const cache_manager_1 = require("@nestjs/cache-manager");
const event_emitter_1 = require("@nestjs/event-emitter");
const spending_limit_entity_1 = require("../entities/spending-limit.entity");
const household_membership_entity_1 = require("../entities/household-membership.entity");
const redis_lock_service_1 = require("../../../common/services/redis-lock.service");
const audit_service_1 = require("../../audit/services/audit.service");
const notification_service_1 = require("../../notifications/services/notification.service");
const entities_1 = require("../../../database/entities");
const entities_2 = require("../../../database/entities");
const date_fns_1 = require("date-fns");
let SpendingLimitService = class SpendingLimitService {
    constructor(limitRepo, membershipRepo, dataSource, cacheManager, eventEmitter, redisLockService, auditService, notificationService) {
        this.limitRepo = limitRepo;
        this.membershipRepo = membershipRepo;
        this.dataSource = dataSource;
        this.cacheManager = cacheManager;
        this.eventEmitter = eventEmitter;
        this.redisLockService = redisLockService;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }
    async create(dto, userId, householdId) {
        const lockKey = `household:${householdId}:limit:create`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            return await this.dataSource.transaction(async (manager) => {
                const membership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!membership ||
                    ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role)) {
                    throw new common_1.ForbiddenException('Only admins can create spending limits');
                }
                if (dto.period === spending_limit_entity_1.LimitPeriod.CUSTOM) {
                    if (!dto.startDate || !dto.endDate) {
                        throw new common_1.BadRequestException('Custom period requires start and end dates');
                    }
                    if (dto.startDate >= dto.endDate) {
                        throw new common_1.BadRequestException('End date must be after start date');
                    }
                }
                const limit = manager.create(spending_limit_entity_1.SpendingLimit, {
                    ...dto,
                    householdId,
                    createdBy: userId,
                    startDate: dto.startDate || new Date(),
                });
                await manager.save(limit);
                if (dto.memberId) {
                    await this.calculatePeriodSpend(limit, dto.memberId);
                }
                this.eventEmitter.emit('household.spending_limit_created', {
                    householdId,
                    limitId: limit.id,
                    memberId: dto.memberId,
                });
                await this.auditService.log({
                    householdId,
                    userId,
                    action: entities_2.AuditAction.CREATE,
                    entityType: 'spending_limit',
                    entityId: limit.id,
                });
                return limit;
            });
        }
        finally {
            await lock.release();
        }
    }
    async update(limitId, dto, userId, householdId) {
        const lockKey = `household:${householdId}:limit:${limitId}`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            return await this.dataSource.transaction(async (manager) => {
                const membership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!membership ||
                    ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role)) {
                    throw new common_1.ForbiddenException('Only admins can update spending limits');
                }
                const limit = await manager.findOne(spending_limit_entity_1.SpendingLimit, {
                    where: { id: limitId, householdId },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!limit) {
                    throw new common_1.NotFoundException('Spending limit not found');
                }
                if (dto.version && limit.version !== dto.version) {
                    throw new common_1.BadRequestException('Limit has been modified by another user');
                }
                Object.assign(limit, dto);
                limit.version += 1;
                await manager.save(limit);
                await this.invalidateLimitCache(limit);
                this.eventEmitter.emit('household.spending_limit_updated', {
                    householdId,
                    limitId,
                    changes: dto,
                });
                await this.auditService.log({
                    householdId,
                    userId,
                    action: entities_2.AuditAction.UPDATE,
                    entityType: 'spending_limit',
                    entityId: limitId,
                });
                return limit;
            });
        }
        finally {
            await lock.release();
        }
    }
    async delete(limitId, userId, householdId) {
        const lockKey = `household:${householdId}:limit:${limitId}`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            await this.dataSource.transaction(async (manager) => {
                const membership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!membership ||
                    ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role)) {
                    throw new common_1.ForbiddenException('Only admins can delete spending limits');
                }
                const limit = await manager.findOne(spending_limit_entity_1.SpendingLimit, {
                    where: { id: limitId, householdId },
                });
                if (!limit) {
                    throw new common_1.NotFoundException('Spending limit not found');
                }
                await manager.remove(limit);
                await this.invalidateLimitCache(limit);
                await this.auditService.log({
                    householdId,
                    userId,
                    action: entities_2.AuditAction.DELETE,
                    entityType: 'spending_limit',
                    entityId: limitId,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async validateTransaction(amount, userId, householdId, categoryId, accountId) {
        const limits = await this.limitRepo.find({
            where: [
                {
                    householdId,
                    memberId: userId,
                    categoryId: categoryId || undefined,
                    accountId: accountId || undefined,
                },
                {
                    householdId,
                    memberId: null,
                    categoryId: categoryId || undefined,
                    accountId: accountId || undefined,
                },
            ],
        });
        if (!limits.length) {
            return { allowed: true };
        }
        for (const limit of limits) {
            const currentSpend = await this.calculatePeriodSpend(limit, limit.memberId || userId);
            const newTotal = currentSpend + amount;
            const percentageUsed = (newTotal / limit.amount) * 100;
            if (newTotal > limit.amount) {
                if (limit.type === spending_limit_entity_1.LimitType.HARD) {
                    return {
                        allowed: false,
                        reason: `Would exceed ${limit.period.toLowerCase()} limit of $${limit.amount}`,
                        limitId: limit.id,
                        currentSpend,
                        limitAmount: limit.amount,
                        percentageUsed,
                    };
                }
                else if (limit.type === spending_limit_entity_1.LimitType.SOFT) {
                    await this.notificationService.send({
                        userId: limit.memberId || userId,
                        type: entities_1.NotificationKind.SPENDING_LIMIT_EXCEEDED,
                        title: 'Spending limit exceeded',
                        message: `You've exceeded your ${limit.period.toLowerCase()} limit of $${limit.amount}`,
                    });
                    return {
                        allowed: true,
                        warning: `Exceeds ${limit.period.toLowerCase()} limit of $${limit.amount}`,
                        limitId: limit.id,
                        currentSpend: newTotal,
                        limitAmount: limit.amount,
                        percentageUsed,
                    };
                }
            }
            const previousPercentage = (currentSpend / limit.amount) * 100;
            const nextThreshold = limit.notifyAt.find((threshold) => threshold > previousPercentage && threshold <= percentageUsed);
            if (nextThreshold) {
                await this.notificationService.send({
                    userId: limit.memberId || userId,
                    type: entities_1.NotificationKind.SPENDING_LIMIT_WARNING,
                    title: `${nextThreshold}% of spending limit reached`,
                    message: `You've used $${newTotal.toFixed(2)} of your $${limit.amount} ${limit.period.toLowerCase()} limit`,
                });
            }
        }
        return { allowed: true };
    }
    async calculatePeriodSpend(limit, userId) {
        const cacheKey = `limit:${limit.id}:${this.getCurrentPeriodKey(limit)}:${userId}`;
        const cached = await this.cacheManager.get(cacheKey);
        if (cached !== undefined) {
            return parseFloat(cached);
        }
        const { startDate, endDate } = this.getPeriodDates(limit);
        const query = `
      SELECT COALESCE(SUM(t.amount), 0) as total
      FROM transactions t
      JOIN household_accounts ha ON t.account_id = ha.account_id
      WHERE ha.household_id = $1
        AND t.user_id = $2
        AND t.date >= $3
        AND t.date <= $4
        AND t.type = 'expense'
        ${limit.categoryId ? 'AND t.category_id = $5' : ''}
        ${limit.accountId ? 'AND t.account_id = $6' : ''}
    `;
        const params = [
            limit.householdId,
            userId,
            startDate,
            endDate,
            limit.categoryId,
            limit.accountId,
        ].filter((p) => p !== undefined);
        const result = await this.dataSource.query(query, params);
        const total = parseFloat(result[0]?.total || '0');
        const ttl = Math.floor((endDate.getTime() - Date.now()) / 1000);
        if (ttl > 0) {
            await this.cacheManager.set(cacheKey, total.toString(), ttl * 1000);
        }
        return total;
    }
    async getLimitStatus(limitId, userId, householdId) {
        const limit = await this.limitRepo.findOne({
            where: { id: limitId, householdId },
        });
        if (!limit) {
            throw new common_1.NotFoundException('Spending limit not found');
        }
        const currentSpend = await this.calculatePeriodSpend(limit, limit.memberId || userId);
        const remainingAmount = Math.max(0, limit.amount - currentSpend);
        const percentageUsed = (currentSpend / limit.amount) * 100;
        return {
            limit,
            currentSpend,
            remainingAmount,
            percentageUsed,
        };
    }
    async findAll(householdId, userId) {
        const membership = await this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        if (!membership) {
            throw new common_1.ForbiddenException('Not a member of this household');
        }
        const isAdmin = [household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role);
        const where = { householdId };
        if (!isAdmin) {
            where.memberId = userId;
        }
        return this.limitRepo.find({
            where,
            relations: ['member', 'category', 'account'],
            order: { createdAt: 'DESC' },
        });
    }
    async refreshLimitCaches() {
        const activeLimits = await this.limitRepo.find({});
        for (const limit of activeLimits) {
            try {
                if (limit.memberId) {
                    await this.calculatePeriodSpend(limit, limit.memberId);
                }
            }
            catch (error) {
                console.error(`Failed to refresh limit cache ${limit.id}:`, error);
            }
        }
    }
    getPeriodDates(limit) {
        const now = new Date();
        switch (limit.period) {
            case spending_limit_entity_1.LimitPeriod.DAILY:
                return {
                    startDate: (0, date_fns_1.startOfDay)(now),
                    endDate: (0, date_fns_1.endOfDay)(now),
                };
            case spending_limit_entity_1.LimitPeriod.WEEKLY:
                const weekStart = limit.resetDay
                    ? (0, date_fns_1.startOfWeek)(now, { weekStartsOn: limit.resetDay })
                    : (0, date_fns_1.startOfWeek)(now);
                return {
                    startDate: weekStart,
                    endDate: (0, date_fns_1.endOfWeek)(weekStart),
                };
            case spending_limit_entity_1.LimitPeriod.MONTHLY:
                if (limit.resetDay) {
                    const day = Math.min(limit.resetDay, 28);
                    const monthStart = new Date(now.getFullYear(), now.getMonth(), day);
                    if (monthStart > now) {
                        monthStart.setMonth(monthStart.getMonth() - 1);
                    }
                    return {
                        startDate: monthStart,
                        endDate: (0, date_fns_1.addMonths)(monthStart, 1),
                    };
                }
                else {
                    return {
                        startDate: (0, date_fns_1.startOfMonth)(now),
                        endDate: (0, date_fns_1.endOfMonth)(now),
                    };
                }
            case spending_limit_entity_1.LimitPeriod.CUSTOM:
                return {
                    startDate: limit.startDate,
                    endDate: limit.endDate || now,
                };
        }
    }
    getCurrentPeriodKey(limit) {
        const { startDate } = this.getPeriodDates(limit);
        return startDate.toISOString().split('T')[0];
    }
    async invalidateLimitCache(limit) {
        const periodKey = this.getCurrentPeriodKey(limit);
        if (limit.memberId) {
            const cacheKey = `limit:${limit.id}:${periodKey}:${limit.memberId}`;
            await this.cacheManager.del(cacheKey);
        }
        else {
            const memberships = await this.membershipRepo.find({
                where: { householdId: limit.householdId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                select: ['userId'],
            });
            await Promise.all(memberships.map((m) => this.cacheManager.del(`limit:${limit.id}:${periodKey}:${m.userId}`)));
        }
    }
};
exports.SpendingLimitService = SpendingLimitService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SpendingLimitService.prototype, "refreshLimitCaches", null);
exports.SpendingLimitService = SpendingLimitService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(spending_limit_entity_1.SpendingLimit)),
    __param(1, (0, typeorm_1.InjectRepository)(household_membership_entity_1.HouseholdMembership)),
    __param(3, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource, Object, event_emitter_1.EventEmitter2,
        redis_lock_service_1.RedisLockService,
        audit_service_1.AuditService,
        notification_service_1.NotificationService])
], SpendingLimitService);
//# sourceMappingURL=spending-limit.service.js.map