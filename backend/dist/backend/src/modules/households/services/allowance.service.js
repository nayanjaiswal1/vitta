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
var AllowanceService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AllowanceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const schedule_1 = require("@nestjs/schedule");
const event_emitter_1 = require("@nestjs/event-emitter");
const allowance_entity_1 = require("../entities/allowance.entity");
const household_membership_entity_1 = require("../entities/household-membership.entity");
const transactions_service_1 = require("../../transactions/transactions.service");
const audit_service_1 = require("../../audit/services/audit.service");
const notification_service_1 = require("../../notifications/services/notification.service");
const entities_1 = require("../../../database/entities");
const entities_2 = require("../../../database/entities");
const date_fns_1 = require("date-fns");
let AllowanceService = AllowanceService_1 = class AllowanceService {
    constructor(allowanceRepo, membershipRepo, dataSource, eventEmitter, transactionService, auditService, notificationService) {
        this.allowanceRepo = allowanceRepo;
        this.membershipRepo = membershipRepo;
        this.dataSource = dataSource;
        this.eventEmitter = eventEmitter;
        this.transactionService = transactionService;
        this.auditService = auditService;
        this.notificationService = notificationService;
        this.logger = new common_1.Logger(AllowanceService_1.name);
    }
    async create(dto, userId, householdId) {
        return await this.dataSource.transaction(async (manager) => {
            const membership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
            });
            if (!membership || ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role)) {
                throw new common_1.ForbiddenException('Only admins can create allowances');
            }
            const recipientMembership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                where: {
                    householdId,
                    userId: dto.memberId,
                    status: household_membership_entity_1.MembershipStatus.ACTIVE,
                },
            });
            if (!recipientMembership) {
                throw new common_1.BadRequestException('Recipient must be a household member');
            }
            const nextPaymentDate = dto.nextPaymentDate || this.calculateNextPaymentDate(new Date(), dto.frequency);
            const allowance = manager.create(allowance_entity_1.Allowance, {
                ...dto,
                householdId,
                createdBy: userId,
                nextPaymentDate,
                startDate: dto.startDate || new Date(),
            });
            await manager.save(allowance);
            this.eventEmitter.emit('household.allowance_created', {
                householdId,
                allowanceId: allowance.id,
                memberId: dto.memberId,
            });
            await this.notificationService.send({
                userId: dto.memberId,
                type: entities_1.NotificationKind.ALLOWANCE_CREATED,
                title: 'New allowance set up',
                message: `You'll receive $${dto.amount} ${dto.frequency.toLowerCase()}`,
            });
            await this.auditService.log({
                householdId,
                userId,
                action: entities_2.AuditAction.CREATE,
                entityType: 'allowance',
                entityId: allowance.id,
            });
            return allowance;
        });
    }
    async update(allowanceId, dto, userId, householdId) {
        return await this.dataSource.transaction(async (manager) => {
            const membership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
            });
            if (!membership || ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role)) {
                throw new common_1.ForbiddenException('Only admins can update allowances');
            }
            const allowance = await manager.findOne(allowance_entity_1.Allowance, {
                where: { id: allowanceId, householdId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!allowance) {
                throw new common_1.NotFoundException('Allowance not found');
            }
            Object.assign(allowance, dto);
            if (dto.frequency && dto.frequency !== allowance.frequency) {
                allowance.nextPaymentDate = this.calculateNextPaymentDate(new Date(), dto.frequency);
            }
            await manager.save(allowance);
            this.eventEmitter.emit('household.allowance_updated', {
                householdId,
                allowanceId,
                changes: dto,
            });
            await this.notificationService.send({
                userId: allowance.memberId,
                type: entities_1.NotificationKind.ALLOWANCE_UPDATED,
                title: 'Allowance updated',
                message: `Your allowance has been updated to $${allowance.amount} ${allowance.frequency.toLowerCase()}`,
            });
            await this.auditService.log({
                householdId,
                userId,
                action: entities_2.AuditAction.UPDATE,
                entityType: 'allowance',
                entityId: allowanceId,
            });
            return allowance;
        });
    }
    async delete(allowanceId, userId, householdId) {
        await this.dataSource.transaction(async (manager) => {
            const membership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
            });
            if (!membership || ![household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role)) {
                throw new common_1.ForbiddenException('Only admins can delete allowances');
            }
            const allowance = await manager.findOne(allowance_entity_1.Allowance, {
                where: { id: allowanceId, householdId },
            });
            if (!allowance) {
                throw new common_1.NotFoundException('Allowance not found');
            }
            await manager.remove(allowance);
            await this.notificationService.send({
                userId: allowance.memberId,
                type: entities_1.NotificationKind.ALLOWANCE_UPDATED,
                title: 'Allowance removed',
                message: 'Your allowance has been removed',
            });
            await this.auditService.log({
                householdId,
                userId,
                action: entities_2.AuditAction.DELETE,
                entityType: 'allowance',
                entityId: allowanceId,
            });
        });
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
        return this.allowanceRepo.find({
            where,
            relations: ['member', 'payoutAccount'],
            order: { nextPaymentDate: 'ASC' },
        });
    }
    async getPaymentHistory(allowanceId, userId, householdId) {
        const membership = await this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        if (!membership) {
            throw new common_1.ForbiddenException('Not a member of this household');
        }
        const allowance = await this.allowanceRepo.findOne({
            where: { id: allowanceId, householdId },
        });
        if (!allowance) {
            throw new common_1.NotFoundException('Allowance not found');
        }
        const isAdmin = [household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role);
        if (!isAdmin && allowance.memberId !== userId) {
            throw new common_1.ForbiddenException('Can only view your own allowance');
        }
        return [];
    }
    async processDueAllowances() {
        const dueAllowances = await this.allowanceRepo.find({
            where: {
                nextPaymentDate: (0, typeorm_2.LessThanOrEqual)(new Date()),
            },
            relations: ['member', 'household', 'payoutAccount'],
        });
        this.logger.log(`Processing ${dueAllowances.length} due allowances`);
        for (const allowance of dueAllowances) {
            await this.processAllowance(allowance);
        }
    }
    async processAllowance(allowance) {
        try {
            await this.dataSource.transaction(async (manager) => {
                if (allowance.autoCreate && allowance.payoutAccountId) {
                    await this.transactionService.create(allowance.memberId, {
                        accountId: allowance.payoutAccountId,
                        amount: allowance.amount,
                        type: 'income',
                        description: allowance.description || 'Allowance payment',
                        date: new Date(),
                    });
                }
                const nextDate = this.calculateNextPaymentDate(allowance.nextPaymentDate, allowance.frequency);
                await manager.update(allowance_entity_1.Allowance, allowance.id, {
                    lastPaymentDate: new Date(),
                    nextPaymentDate: nextDate,
                });
                this.eventEmitter.emit('household.allowance_paid', {
                    householdId: allowance.householdId,
                    allowanceId: allowance.id,
                    memberId: allowance.memberId,
                    amount: allowance.amount,
                });
                await this.notificationService.send({
                    userId: allowance.memberId,
                    type: entities_1.NotificationKind.ALLOWANCE_PAID,
                    title: 'Allowance received',
                    message: `Your ${allowance.frequency.toLowerCase()} allowance of $${allowance.amount} has been credited`,
                });
                await this.auditService.log({
                    householdId: allowance.householdId,
                    userId: 'SYSTEM',
                    action: entities_2.AuditAction.UPDATE,
                    entityType: 'allowance',
                    entityId: allowance.id,
                });
            });
            this.logger.log(`Successfully processed allowance ${allowance.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to process allowance ${allowance.id}:`, error);
            const admins = await this.membershipRepo.find({
                where: {
                    householdId: allowance.householdId,
                    role: (0, typeorm_2.In)([household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN]),
                    status: household_membership_entity_1.MembershipStatus.ACTIVE,
                },
            });
            for (const admin of admins) {
                await this.notificationService.send({
                    userId: admin.userId,
                    type: entities_1.NotificationKind.ALLOWANCE_PAYMENT_FAILED,
                    title: 'Allowance payment failed',
                    message: `Failed to process allowance payment for ${allowance.member?.email || 'member'}`,
                });
            }
        }
    }
    calculateNextPaymentDate(current, frequency) {
        switch (frequency) {
            case allowance_entity_1.AllowanceFrequency.DAILY:
                return (0, date_fns_1.addDays)(current, 1);
            case allowance_entity_1.AllowanceFrequency.WEEKLY:
                return (0, date_fns_1.addWeeks)(current, 1);
            case allowance_entity_1.AllowanceFrequency.BIWEEKLY:
                return (0, date_fns_1.addWeeks)(current, 2);
            case allowance_entity_1.AllowanceFrequency.MONTHLY:
                return (0, date_fns_1.addMonths)(current, 1);
        }
    }
};
exports.AllowanceService = AllowanceService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_MIDNIGHT),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AllowanceService.prototype, "processDueAllowances", null);
exports.AllowanceService = AllowanceService = AllowanceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(allowance_entity_1.Allowance)),
    __param(1, (0, typeorm_1.InjectRepository)(household_membership_entity_1.HouseholdMembership)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        event_emitter_1.EventEmitter2,
        transactions_service_1.TransactionsService,
        audit_service_1.AuditService,
        notification_service_1.NotificationService])
], AllowanceService);
//# sourceMappingURL=allowance.service.js.map