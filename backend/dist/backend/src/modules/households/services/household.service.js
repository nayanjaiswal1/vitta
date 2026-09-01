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
exports.HouseholdService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const cache_manager_1 = require("@nestjs/cache-manager");
const event_emitter_1 = require("@nestjs/event-emitter");
const household_entity_1 = require("../entities/household.entity");
const household_account_entity_1 = require("../entities/household-account.entity");
const household_membership_entity_1 = require("../entities/household-membership.entity");
const transaction_entity_1 = require("../../../database/entities/transaction.entity");
const redis_lock_service_1 = require("../../../common/services/redis-lock.service");
const audit_service_1 = require("../../audit/services/audit.service");
const entities_1 = require("../../../database/entities");
let HouseholdService = class HouseholdService {
    constructor(householdRepo, membershipRepo, transactionRepository, dataSource, cacheManager, eventEmitter, redisLockService, auditService) {
        this.householdRepo = householdRepo;
        this.membershipRepo = membershipRepo;
        this.transactionRepository = transactionRepository;
        this.dataSource = dataSource;
        this.cacheManager = cacheManager;
        this.eventEmitter = eventEmitter;
        this.redisLockService = redisLockService;
        this.auditService = auditService;
    }
    async create(dto, userId) {
        const lockKey = `household:create:${userId}`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            return await this.dataSource.transaction(async (manager) => {
                const household = manager.create(household_entity_1.Household, {
                    ...dto,
                    createdBy: userId,
                });
                await manager.save(household);
                const membership = manager.create(household_membership_entity_1.HouseholdMembership, {
                    householdId: household.id,
                    userId,
                    role: household_membership_entity_1.HouseholdRole.OWNER,
                    status: household_membership_entity_1.MembershipStatus.ACTIVE,
                    displayName: null,
                });
                await manager.save(membership);
                this.eventEmitter.emit('household.created', {
                    householdId: household.id,
                    userId,
                });
                await this.auditService.log({
                    householdId: household.id,
                    userId,
                    action: entities_1.AuditAction.CREATE,
                    entityType: 'household',
                    entityId: household.id,
                });
                return household;
            });
        }
        finally {
            await lock.release();
        }
    }
    async findOne(householdId, userId) {
        const cacheKey = `household:${householdId}:${userId}`;
        const cached = await this.cacheManager.get(cacheKey);
        if (cached)
            return cached;
        const membership = await this.getMembership(householdId, userId);
        if (!membership) {
            throw new common_1.NotFoundException('Household not found');
        }
        const household = await this.householdRepo.findOne({
            where: { id: householdId, deletedAt: (0, typeorm_2.IsNull)() },
            relations: ['owner'],
        });
        if (!household) {
            throw new common_1.NotFoundException('Household not found');
        }
        await this.cacheManager.set(cacheKey, household, 300000);
        return household;
    }
    async findAll(userId) {
        const cacheKey = `user:${userId}:households`;
        const cached = await this.cacheManager.get(cacheKey);
        if (cached)
            return cached;
        const memberships = await this.membershipRepo.find({
            where: { userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
            relations: ['household', 'household.owner'],
        });
        const households = memberships.map((m) => m.household).filter((h) => !h.deletedAt);
        await this.cacheManager.set(cacheKey, households, 600000);
        return households;
    }
    async update(householdId, userId, dto) {
        const membership = await this.getMembership(householdId, userId);
        if (!membership || !['OWNER', 'CO_ADMIN'].includes(membership.role)) {
            throw new common_1.ForbiddenException('Only admins can update household');
        }
        const lockKey = `household:update:${householdId}`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            return await this.dataSource.transaction(async (manager) => {
                const household = await manager.findOne(household_entity_1.Household, {
                    where: { id: householdId },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!household) {
                    throw new common_1.NotFoundException('Household not found');
                }
                if (dto.version && household.version !== dto.version) {
                    throw new common_1.BadRequestException('Household has been modified by another user');
                }
                Object.assign(household, dto);
                household.version += 1;
                await manager.save(household);
                await this.invalidateHouseholdCache(householdId);
                this.eventEmitter.emit('household.updated', {
                    householdId,
                    userId,
                    changes: dto,
                });
                await this.auditService.log({
                    householdId,
                    userId,
                    action: entities_1.AuditAction.UPDATE,
                    entityType: 'household',
                    entityId: householdId,
                });
                return household;
            });
        }
        finally {
            await lock.release();
        }
    }
    async delete(householdId, userId) {
        const membership = await this.getMembership(householdId, userId);
        if (!membership || membership.role !== household_membership_entity_1.HouseholdRole.OWNER) {
            throw new common_1.ForbiddenException('Only owner can delete household');
        }
        const lockKey = `household:delete:${householdId}`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            await this.dataSource.transaction(async (manager) => {
                await manager.softDelete(household_entity_1.Household, { id: householdId });
                await manager.update(household_membership_entity_1.HouseholdMembership, { householdId, status: household_membership_entity_1.MembershipStatus.ACTIVE }, { status: household_membership_entity_1.MembershipStatus.LEFT, leftAt: new Date() });
                await this.invalidateHouseholdCache(householdId);
                this.eventEmitter.emit('household.deleted', {
                    householdId,
                    userId,
                });
                await this.auditService.log({
                    householdId,
                    userId,
                    action: entities_1.AuditAction.DELETE,
                    entityType: 'household',
                    entityId: householdId,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async transferOwnership(householdId, currentOwnerId, newOwnerId) {
        const lockKey = `household:transfer:${householdId}`;
        const lock = await this.redisLockService.acquire(lockKey, 10000);
        try {
            await this.dataSource.transaction('SERIALIZABLE', async (manager) => {
                const currentOwner = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: {
                        householdId,
                        userId: currentOwnerId,
                        role: household_membership_entity_1.HouseholdRole.OWNER,
                        status: household_membership_entity_1.MembershipStatus.ACTIVE,
                    },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!currentOwner) {
                    throw new common_1.ForbiddenException('Only owner can transfer ownership');
                }
                const newOwner = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: {
                        householdId,
                        userId: newOwnerId,
                        status: household_membership_entity_1.MembershipStatus.ACTIVE,
                    },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!newOwner) {
                    throw new common_1.BadRequestException('New owner must be an active member');
                }
                currentOwner.role = household_membership_entity_1.HouseholdRole.CO_ADMIN;
                currentOwner.version += 1;
                await manager.save(currentOwner);
                newOwner.role = household_membership_entity_1.HouseholdRole.OWNER;
                newOwner.version += 1;
                await manager.save(newOwner);
                await manager.update(household_entity_1.Household, { id: householdId }, {
                    createdBy: newOwnerId,
                });
                await this.invalidateHouseholdCache(householdId);
                this.eventEmitter.emit('household.ownership_transferred', {
                    householdId,
                    oldOwnerId: currentOwnerId,
                    newOwnerId,
                });
                await this.auditService.log({
                    householdId,
                    userId: currentOwnerId,
                    action: entities_1.AuditAction.OWNERSHIP_TRANSFERRED,
                    entityType: 'household',
                    entityId: householdId,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async getMembership(householdId, userId) {
        const cacheKey = `membership:${householdId}:${userId}`;
        const cached = await this.cacheManager.get(cacheKey);
        if (cached)
            return cached;
        const membership = await this.membershipRepo.findOne({
            where: {
                householdId,
                userId,
                status: household_membership_entity_1.MembershipStatus.ACTIVE,
            },
            relations: ['user'],
        });
        if (membership) {
            await this.cacheManager.set(cacheKey, membership, 300000);
        }
        return membership;
    }
    async invalidateHouseholdCache(householdId) {
        const memberships = await this.membershipRepo.find({
            where: { householdId },
            select: ['userId'],
        });
        const keys = [
            `household:${householdId}`,
            ...memberships.flatMap((m) => [
                `household:${householdId}:${m.userId}`,
                `membership:${householdId}:${m.userId}`,
                `user:${m.userId}:households`,
            ]),
        ];
        await Promise.all(keys.map((key) => this.cacheManager.del(key)));
    }
    async isAdmin(householdId, userId) {
        const membership = await this.getMembership(householdId, userId);
        return membership && [household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role);
    }
    async getHouseholdSummary(householdId, userId) {
        const membership = await this.getMembership(householdId, userId);
        if (!membership) {
            throw new common_1.NotFoundException('Household not found');
        }
        const household = await this.householdRepo.findOne({
            where: { id: householdId, deletedAt: (0, typeorm_2.IsNull)() },
        });
        if (!household) {
            throw new common_1.NotFoundException('Household not found');
        }
        const memberCount = await this.membershipRepo.count({
            where: { householdId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        const accountCount = await this.householdRepo.manager.count(household_account_entity_1.HouseholdAccount, {
            where: { householdId, removedAt: (0, typeorm_2.IsNull)() },
        });
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const householdAccountIds = await this.householdRepo.manager.find(household_account_entity_1.HouseholdAccount, {
            where: { householdId, removedAt: (0, typeorm_2.IsNull)(), includeInHouseholdTotals: true },
            select: ['accountId'],
        });
        const accountIds = householdAccountIds.map((ha) => ha.accountId);
        if (accountIds.length === 0) {
            return {
                household,
                memberCount,
                accountCount: 0,
                totalBalance: 0,
                totalIncome: 0,
                totalExpenses: 0,
                monthlyIncome: 0,
                monthlyExpenses: 0,
                recentTransactions: [],
            };
        }
        const [totals, monthlyTotals, recentTransactions] = await Promise.all([
            this.transactionRepository
                .createQueryBuilder('t')
                .select("SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END)", 'totalIncome')
                .addSelect("SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount ELSE 0 END)", 'totalExpenses')
                .addSelect('SUM(t.amount)', 'totalBalance')
                .where('t.accountId IN (:...accountIds)', { accountIds })
                .andWhere('t.status = :status', { status: 'COMPLETED' })
                .getRawOne(),
            this.transactionRepository
                .createQueryBuilder('t')
                .select("SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END)", 'monthlyIncome')
                .addSelect("SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount ELSE 0 END)", 'monthlyExpenses')
                .where('t.accountId IN (:...accountIds)', { accountIds })
                .andWhere('t.status = :status', { status: 'COMPLETED' })
                .andWhere('t.date >= :startOfMonth', { startOfMonth })
                .getRawOne(),
            this.transactionRepository.find({
                where: { accountId: (0, typeorm_2.In)(accountIds) },
                relations: ['category', 'account'],
                order: { date: 'DESC', createdAt: 'DESC' },
                take: 10,
            }),
        ]);
        return {
            household,
            memberCount,
            accountCount,
            totalBalance: totals?.totalBalance ? parseFloat(totals.totalBalance) : 0,
            totalIncome: totals?.totalIncome ? parseFloat(totals.totalIncome) : 0,
            totalExpenses: totals?.totalExpenses ? parseFloat(totals.totalExpenses) : 0,
            monthlyIncome: monthlyTotals?.monthlyIncome ? parseFloat(monthlyTotals.monthlyIncome) : 0,
            monthlyExpenses: monthlyTotals?.monthlyExpenses
                ? parseFloat(monthlyTotals.monthlyExpenses)
                : 0,
            recentTransactions,
        };
    }
};
exports.HouseholdService = HouseholdService;
exports.HouseholdService = HouseholdService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(household_entity_1.Household)),
    __param(1, (0, typeorm_1.InjectRepository)(household_membership_entity_1.HouseholdMembership)),
    __param(2, (0, typeorm_1.InjectRepository)(transaction_entity_1.Transaction)),
    __param(4, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource, Object, event_emitter_1.EventEmitter2,
        redis_lock_service_1.RedisLockService,
        audit_service_1.AuditService])
], HouseholdService);
//# sourceMappingURL=household.service.js.map