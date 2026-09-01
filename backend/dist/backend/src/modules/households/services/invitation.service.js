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
exports.InvitationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const schedule_1 = require("@nestjs/schedule");
const event_emitter_1 = require("@nestjs/event-emitter");
const household_invitation_entity_1 = require("../entities/household-invitation.entity");
const household_membership_entity_1 = require("../entities/household-membership.entity");
const household_entity_1 = require("../entities/household.entity");
const user_entity_1 = require("../../auth/entities/user.entity");
const redis_lock_service_1 = require("../../../common/services/redis-lock.service");
const audit_service_1 = require("../../audit/services/audit.service");
const email_service_1 = require("../../email/email.service");
const notification_service_1 = require("../../notifications/services/notification.service");
const crypto = __importStar(require("crypto"));
const date_fns_1 = require("date-fns");
const entities_1 = require("../../../database/entities");
const entities_2 = require("../../../database/entities");
let InvitationService = class InvitationService {
    constructor(invitationRepo, membershipRepo, householdRepo, userRepo, dataSource, eventEmitter, redisLockService, auditService, emailService, notificationService) {
        this.invitationRepo = invitationRepo;
        this.membershipRepo = membershipRepo;
        this.householdRepo = householdRepo;
        this.userRepo = userRepo;
        this.dataSource = dataSource;
        this.eventEmitter = eventEmitter;
        this.redisLockService = redisLockService;
        this.auditService = auditService;
        this.emailService = emailService;
        this.notificationService = notificationService;
    }
    async create(dto, invitedBy, householdId) {
        const lockKey = `household:${householdId}:invite:${dto.email}`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            return await this.dataSource.transaction(async (manager) => {
                const inviterMembership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId: invitedBy, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!inviterMembership ||
                    ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(inviterMembership.role)) {
                    throw new common_1.ForbiddenException('Only admins can invite members');
                }
                const household = await manager.findOne(household_entity_1.Household, {
                    where: { id: householdId },
                });
                if (!household) {
                    throw new common_1.NotFoundException('Household not found');
                }
                const currentMemberCount = await manager.count(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (currentMemberCount >= household.maxMembers) {
                    throw new common_1.BadRequestException('Household member limit reached');
                }
                const existingUser = await manager.findOne(user_entity_1.User, {
                    where: { email: dto.email },
                });
                if (existingUser) {
                    const existingMembership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                        where: {
                            householdId,
                            userId: existingUser.id,
                            status: household_membership_entity_1.MembershipStatus.ACTIVE,
                        },
                    });
                    if (existingMembership) {
                        throw new common_1.BadRequestException('User is already a member');
                    }
                }
                const existingInvitation = await manager.findOne(household_invitation_entity_1.HouseholdInvitation, {
                    where: {
                        householdId,
                        email: dto.email,
                        status: household_invitation_entity_1.InvitationStatus.PENDING,
                    },
                });
                if (existingInvitation) {
                    await this.sendInvitationEmail(existingInvitation, household, inviterMembership.user);
                    return existingInvitation;
                }
                const invitation = manager.create(household_invitation_entity_1.HouseholdInvitation, {
                    householdId,
                    invitedBy,
                    email: dto.email,
                    role: dto.role,
                    message: dto.message,
                    token: this.generateSecureToken(),
                    expiresAt: (0, date_fns_1.addDays)(new Date(), 7),
                    status: household_invitation_entity_1.InvitationStatus.PENDING,
                });
                await manager.save(invitation);
                await this.sendInvitationEmail(invitation, household, inviterMembership.user);
                this.eventEmitter.emit('household.invitation_created', {
                    householdId,
                    invitationId: invitation.id,
                    email: dto.email,
                    invitedBy,
                });
                await this.auditService.log({
                    householdId,
                    userId: invitedBy,
                    action: entities_2.AuditAction.INVITATION_SENT,
                    entityType: 'invitation',
                    entityId: invitation.id,
                });
                return invitation;
            });
        }
        finally {
            await lock.release();
        }
    }
    async accept(token, userId) {
        const lockKey = `invitation:accept:${token}`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            return await this.dataSource.transaction(async (manager) => {
                const invitation = await manager.findOne(household_invitation_entity_1.HouseholdInvitation, {
                    where: { token, status: household_invitation_entity_1.InvitationStatus.PENDING },
                    relations: ['household'],
                    lock: { mode: 'pessimistic_write' },
                });
                if (!invitation) {
                    throw new common_1.NotFoundException('Invitation not found or expired');
                }
                if (invitation.expiresAt < new Date()) {
                    invitation.status = household_invitation_entity_1.InvitationStatus.EXPIRED;
                    await manager.save(invitation);
                    throw new common_1.BadRequestException('Invitation has expired');
                }
                const user = await manager.findOne(user_entity_1.User, { where: { id: userId } });
                if (!user || user.email.toLowerCase() !== invitation.email.toLowerCase()) {
                    throw new common_1.BadRequestException('Email mismatch');
                }
                const existingMembership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId: invitation.householdId, userId },
                });
                if (existingMembership) {
                    if (existingMembership.status === household_membership_entity_1.MembershipStatus.LEFT) {
                        existingMembership.status = household_membership_entity_1.MembershipStatus.ACTIVE;
                        existingMembership.role = invitation.role;
                        existingMembership.joinedAt = new Date();
                        existingMembership.leftAt = null;
                        await manager.save(existingMembership);
                        invitation.status = household_invitation_entity_1.InvitationStatus.ACCEPTED;
                        invitation.acceptedAt = new Date();
                        invitation.recipientId = userId;
                        await manager.save(invitation);
                        return existingMembership;
                    }
                    else {
                        throw new common_1.BadRequestException('Already a member of this household');
                    }
                }
                const membership = manager.create(household_membership_entity_1.HouseholdMembership, {
                    householdId: invitation.householdId,
                    userId,
                    role: invitation.role,
                    invitedBy: invitation.invitedBy,
                    status: household_membership_entity_1.MembershipStatus.ACTIVE,
                    displayName: user.firstName
                        ? `${user.firstName} ${user.lastName || ''}`
                        : user.email.split('@')[0],
                });
                await manager.save(membership);
                invitation.status = household_invitation_entity_1.InvitationStatus.ACCEPTED;
                invitation.acceptedAt = new Date();
                invitation.recipientId = userId;
                await manager.save(invitation);
                await this.emailService.send({
                    to: user.email,
                    subject: `Welcome to ${invitation.household.name}`,
                    template: 'household-welcome',
                    context: {
                        userName: user.firstName || 'there',
                        householdName: invitation.household.name,
                        role: invitation.role,
                    },
                });
                await this.notificationService.send({
                    userId: invitation.invitedBy,
                    type: entities_1.NotificationKind.INVITATION_ACCEPTED,
                    title: 'Invitation accepted',
                    message: `${membership.displayName} has joined the household`,
                });
                this.eventEmitter.emit('household.invitation_accepted', {
                    householdId: invitation.householdId,
                    invitationId: invitation.id,
                    userId,
                });
                await this.auditService.log({
                    householdId: invitation.householdId,
                    userId,
                    action: entities_2.AuditAction.INVITATION_ACCEPTED,
                    entityType: 'invitation',
                    entityId: invitation.id,
                    description: `User accepted invitation to household ${invitation.household.name}`,
                });
                return membership;
            });
        }
        finally {
            await lock.release();
        }
    }
    async revoke(invitationId, revokedBy, householdId) {
        const lockKey = `invitation:revoke:${invitationId}`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            await this.dataSource.transaction(async (manager) => {
                const revokerMembership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId: revokedBy, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!revokerMembership ||
                    ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(revokerMembership.role)) {
                    throw new common_1.ForbiddenException('Only admins can revoke invitations');
                }
                const invitation = await manager.findOne(household_invitation_entity_1.HouseholdInvitation, {
                    where: {
                        id: invitationId,
                        householdId,
                        status: household_invitation_entity_1.InvitationStatus.PENDING,
                    },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!invitation) {
                    throw new common_1.NotFoundException('Pending invitation not found');
                }
                invitation.status = household_invitation_entity_1.InvitationStatus.REVOKED;
                invitation.revokedAt = new Date();
                invitation.revokedBy = revokedBy;
                await manager.save(invitation);
                this.eventEmitter.emit('household.invitation_revoked', {
                    householdId,
                    invitationId,
                    revokedBy,
                });
                await this.auditService.log({
                    householdId,
                    userId: revokedBy,
                    action: entities_2.AuditAction.INVITATION_REVOKED,
                    entityType: 'invitation',
                    entityId: invitationId,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async findAll(householdId, userId) {
        const membership = await this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        if (!membership || ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role)) {
            throw new common_1.ForbiddenException('Only admins can view invitations');
        }
        return this.invitationRepo.find({
            where: { householdId, status: household_invitation_entity_1.InvitationStatus.PENDING },
            relations: ['inviter'],
            order: { createdAt: 'DESC' },
        });
    }
    async findByToken(token) {
        const invitation = await this.invitationRepo.findOne({
            where: { token, status: household_invitation_entity_1.InvitationStatus.PENDING },
            relations: ['household', 'inviter'],
        });
        if (!invitation) {
            throw new common_1.NotFoundException('Invitation not found');
        }
        if (invitation.expiresAt < new Date()) {
            throw new common_1.BadRequestException('Invitation has expired');
        }
        return invitation;
    }
    async expireOldInvitations() {
        await this.invitationRepo.update({
            status: household_invitation_entity_1.InvitationStatus.PENDING,
            expiresAt: (0, typeorm_2.LessThan)(new Date()),
        }, {
            status: household_invitation_entity_1.InvitationStatus.EXPIRED,
        });
    }
    generateSecureToken() {
        return crypto.randomBytes(32).toString('hex');
    }
    async sendInvitationEmail(invitation, household, inviter) {
        const existingUser = await this.userRepo.findOne({
            where: { email: invitation.email },
        });
        const inviteUrl = existingUser
            ? `${process.env.FRONTEND_URL}/households/accept/${invitation.token}`
            : `${process.env.FRONTEND_URL}/signup?inviteToken=${invitation.token}`;
        await this.emailService.send({
            to: invitation.email,
            subject: `${inviter.firstName || 'Someone'} invited you to join ${household.name}`,
            template: 'household-invitation',
            context: {
                inviterName: inviter.firstName
                    ? `${inviter.firstName} ${inviter.lastName || ''}`
                    : inviter.email,
                householdName: household.name,
                role: invitation.role,
                message: invitation.message,
                inviteUrl,
                expiresAt: invitation.expiresAt,
                isNewUser: !existingUser,
            },
        });
    }
};
exports.InvitationService = InvitationService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], InvitationService.prototype, "expireOldInvitations", null);
exports.InvitationService = InvitationService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(household_invitation_entity_1.HouseholdInvitation)),
    __param(1, (0, typeorm_1.InjectRepository)(household_membership_entity_1.HouseholdMembership)),
    __param(2, (0, typeorm_1.InjectRepository)(household_entity_1.Household)),
    __param(3, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        event_emitter_1.EventEmitter2,
        redis_lock_service_1.RedisLockService,
        audit_service_1.AuditService,
        email_service_1.EmailService,
        notification_service_1.NotificationService])
], InvitationService);
//# sourceMappingURL=invitation.service.js.map