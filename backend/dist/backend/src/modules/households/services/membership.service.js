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
exports.MembershipService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const cache_manager_1 = require("@nestjs/cache-manager");
const event_emitter_1 = require("@nestjs/event-emitter");
const household_membership_entity_1 = require("../entities/household-membership.entity");
const household_entity_1 = require("../entities/household.entity");
const user_entity_1 = require("../../auth/entities/user.entity");
const redis_lock_service_1 = require("../../../common/services/redis-lock.service");
const audit_service_1 = require("../../audit/services/audit.service");
const notification_service_1 = require("../../notifications/services/notification.service");
const entities_1 = require("../../../database/entities");
const entities_2 = require("../../../database/entities");
let MembershipService = class MembershipService {
    constructor(membershipRepo, householdRepo, userRepo, dataSource, cacheManager, eventEmitter, redisLockService, auditService, notificationService) {
        this.membershipRepo = membershipRepo;
        this.householdRepo = householdRepo;
        this.userRepo = userRepo;
        this.dataSource = dataSource;
        this.cacheManager = cacheManager;
        this.eventEmitter = eventEmitter;
        this.redisLockService = redisLockService;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }
    async findAll(householdId, userId) {
        const requesterMembership = await this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        if (!requesterMembership) {
            throw new common_1.ForbiddenException('Not a member of this household');
        }
        const cacheKey = `household:${householdId}:members`;
        const cached = await this.cacheManager.get(cacheKey);
        if (cached)
            return cached;
        const members = await this.membershipRepo.find({
            where: { householdId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
            relations: ['user'],
            order: { role: 'ASC', joinedAt: 'ASC' },
        });
        await this.cacheManager.set(cacheKey, members, 300000);
        return members;
    }
    async findOne(householdId, memberId, requesterId) {
        await this.verifyMembership(householdId, requesterId);
        const member = await this.membershipRepo.findOne({
            where: { householdId, userId: memberId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
            relations: ['user', 'inviter'],
        });
        if (!member) {
            throw new common_1.NotFoundException('Member not found');
        }
        return member;
    }
    async updateRole(householdId, memberId, requesterId, dto) {
        const lockKey = `household:${householdId}:member:${memberId}:update`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            return await this.dataSource.transaction(async (manager) => {
                const requesterMembership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId: requesterId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!requesterMembership ||
                    ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(requesterMembership.role)) {
                    throw new common_1.ForbiddenException('Only admins can update member roles');
                }
                const member = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId: memberId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!member) {
                    throw new common_1.NotFoundException('Member not found');
                }
                if (member.role === household_membership_entity_1.HouseholdRole.OWNER) {
                    throw new common_1.BadRequestException('Cannot change owner role. Use transfer ownership instead.');
                }
                if (dto.role === household_membership_entity_1.HouseholdRole.CO_ADMIN &&
                    requesterMembership.role !== household_membership_entity_1.HouseholdRole.OWNER) {
                    throw new common_1.ForbiddenException('Only owner can promote to co-admin');
                }
                if (dto.version && member.version !== dto.version) {
                    throw new common_1.BadRequestException('Member has been modified by another user');
                }
                member.role = dto.role;
                if (dto.customPermissions) {
                    member.customPermissions = dto.customPermissions;
                }
                member.version += 1;
                await manager.save(member);
                await this.invalidateMembershipCache(householdId, memberId);
                this.eventEmitter.emit('household.member_role_changed', {
                    householdId,
                    memberId,
                    oldRole: member.role,
                    newRole: dto.role,
                    changedBy: requesterId,
                });
                await this.notificationService.send({
                    userId: memberId,
                    type: entities_1.NotificationKind.HOUSEHOLD_ROLE_CHANGED,
                    title: 'Your role has been updated',
                    message: `Your role in the household has been changed to ${dto.role}`,
                });
                await this.auditService.log({
                    householdId,
                    userId: requesterId,
                    action: entities_2.AuditAction.ROLE_CHANGED,
                    entityType: 'member',
                    entityId: member.id,
                });
                return member;
            });
        }
        finally {
            await lock.release();
        }
    }
    async remove(householdId, memberId, requesterId) {
        const lockKey = `household:${householdId}:member:${memberId}:remove`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            await this.dataSource.transaction(async (manager) => {
                const requesterMembership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId: requesterId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!requesterMembership ||
                    ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(requesterMembership.role)) {
                    throw new common_1.ForbiddenException('Only admins can remove members');
                }
                const member = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId: memberId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!member) {
                    throw new common_1.NotFoundException('Member not found');
                }
                if (member.role === household_membership_entity_1.HouseholdRole.OWNER) {
                    throw new common_1.BadRequestException('Cannot remove owner');
                }
                if (member.role === household_membership_entity_1.HouseholdRole.CO_ADMIN &&
                    requesterMembership.role !== household_membership_entity_1.HouseholdRole.OWNER) {
                    throw new common_1.ForbiddenException('Only owner can remove co-admins');
                }
                member.status = household_membership_entity_1.MembershipStatus.LEFT;
                member.leftAt = new Date();
                await manager.save(member);
                await manager.query(`
          UPDATE household_accounts
          SET visible_to = array_remove(visible_to, $1::uuid),
              hidden_from = array_remove(hidden_from, $1::uuid)
          WHERE household_id = $2
        `, [memberId, householdId]);
                await manager.query(`
          UPDATE allowances
          SET is_active = false, end_date = NOW()
          WHERE household_id = $1 AND member_id = $2 AND is_active = true
        `, [householdId, memberId]);
                await this.invalidateMembershipCache(householdId, memberId);
                this.eventEmitter.emit('household.member_removed', {
                    householdId,
                    memberId,
                    removedBy: requesterId,
                });
                await this.notificationService.send({
                    userId: memberId,
                    type: entities_1.NotificationKind.REMOVED_FROM_HOUSEHOLD,
                    title: 'Removed from household',
                    message: 'You have been removed from the household',
                });
                await this.auditService.log({
                    householdId,
                    userId: requesterId,
                    action: entities_2.AuditAction.MEMBER_REMOVED,
                    entityType: 'member',
                    entityId: member.id,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async suspend(householdId, memberId, requesterId, reason) {
        const lockKey = `household:${householdId}:member:${memberId}:suspend`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            await this.dataSource.transaction(async (manager) => {
                await this.verifyAdmin(householdId, requesterId);
                const member = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId: memberId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!member) {
                    throw new common_1.NotFoundException('Member not found');
                }
                if ([household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(member.role)) {
                    throw new common_1.BadRequestException('Cannot suspend admins');
                }
                member.status = household_membership_entity_1.MembershipStatus.SUSPENDED;
                member.suspendedAt = new Date();
                member.suspendedBy = requesterId;
                member.suspendedReason = reason;
                await manager.save(member);
                await this.invalidateMembershipCache(householdId, memberId);
                this.eventEmitter.emit('household.member_suspended', {
                    householdId,
                    memberId,
                    suspendedBy: requesterId,
                    reason,
                });
                await this.notificationService.send({
                    userId: memberId,
                    type: entities_1.NotificationKind.ACCOUNT_SUSPENDED,
                    title: 'Account suspended',
                    message: `Your access has been suspended. Reason: ${reason}`,
                });
                await this.auditService.log({
                    householdId,
                    userId: requesterId,
                    action: entities_2.AuditAction.MEMBER_SUSPENDED,
                    entityType: 'member',
                    entityId: member.id,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async unsuspend(householdId, memberId, requesterId) {
        const lockKey = `household:${householdId}:member:${memberId}:unsuspend`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            await this.dataSource.transaction(async (manager) => {
                await this.verifyAdmin(householdId, requesterId);
                const member = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId: memberId, status: household_membership_entity_1.MembershipStatus.SUSPENDED },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!member) {
                    throw new common_1.NotFoundException('Suspended member not found');
                }
                member.status = household_membership_entity_1.MembershipStatus.ACTIVE;
                member.suspendedAt = null;
                member.suspendedBy = null;
                member.suspendedReason = null;
                await manager.save(member);
                await this.invalidateMembershipCache(householdId, memberId);
                this.eventEmitter.emit('household.member_unsuspended', {
                    householdId,
                    memberId,
                    unsuspendedBy: requesterId,
                });
                await this.notificationService.send({
                    userId: memberId,
                    type: entities_1.NotificationKind.ACCOUNT_RESTORED,
                    title: 'Access restored',
                    message: 'Your household access has been restored',
                });
                await this.auditService.log({
                    householdId,
                    userId: requesterId,
                    action: entities_2.AuditAction.MEMBER_RESTORED,
                    entityType: 'member',
                    entityId: member.id,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async leave(householdId, userId) {
        const lockKey = `household:${householdId}:member:${userId}:leave`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            await this.dataSource.transaction(async (manager) => {
                const member = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!member) {
                    throw new common_1.NotFoundException('Membership not found');
                }
                if (member.role === household_membership_entity_1.HouseholdRole.OWNER) {
                    throw new common_1.BadRequestException('Owner must transfer ownership before leaving');
                }
                member.status = household_membership_entity_1.MembershipStatus.LEFT;
                member.leftAt = new Date();
                await manager.save(member);
                await manager.query(`
          UPDATE household_accounts
          SET visible_to = array_remove(visible_to, $1::uuid),
              hidden_from = array_remove(hidden_from, $1::uuid)
          WHERE household_id = $2
        `, [userId, householdId]);
                await manager.query(`
          UPDATE allowances
          SET is_active = false, end_date = NOW()
          WHERE household_id = $1 AND member_id = $2 AND is_active = true
        `, [householdId, userId]);
                await this.invalidateMembershipCache(householdId, userId);
                this.eventEmitter.emit('household.member_left', {
                    householdId,
                    memberId: userId,
                });
                await this.auditService.log({
                    householdId,
                    userId,
                    action: entities_2.AuditAction.MEMBER_REMOVED,
                    entityType: 'member',
                    entityId: member.id,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async getMembership(householdId, userId) {
        return this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
    }
    async verifyMembership(householdId, userId) {
        const membership = await this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        if (!membership) {
            throw new common_1.ForbiddenException('Not a member of this household');
        }
        return membership;
    }
    async verifyAdmin(householdId, userId) {
        const membership = await this.verifyMembership(householdId, userId);
        if (![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role)) {
            throw new common_1.ForbiddenException('Only admins can perform this action');
        }
        return membership;
    }
    async invalidateMembershipCache(householdId, userId) {
        const keys = [
            `household:${householdId}:members`,
            `membership:${householdId}:${userId}`,
            `user:${userId}:households`,
        ];
        await Promise.all(keys.map((key) => this.cacheManager.del(key)));
    }
};
exports.MembershipService = MembershipService;
exports.MembershipService = MembershipService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(household_membership_entity_1.HouseholdMembership)),
    __param(1, (0, typeorm_1.InjectRepository)(household_entity_1.Household)),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(4, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource, Object, event_emitter_1.EventEmitter2,
        redis_lock_service_1.RedisLockService,
        audit_service_1.AuditService,
        notification_service_1.NotificationService])
], MembershipService);
//# sourceMappingURL=membership.service.js.map