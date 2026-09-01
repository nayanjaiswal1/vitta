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
var RecurringGroupTransactionsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecurringGroupTransactionsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const schedule_1 = require("@nestjs/schedule");
let RecurringGroupTransactionsService = RecurringGroupTransactionsService_1 = class RecurringGroupTransactionsService {
    constructor(recurringRepository, transactionRepository, memberRepository) {
        this.recurringRepository = recurringRepository;
        this.transactionRepository = transactionRepository;
        this.memberRepository = memberRepository;
        this.logger = new common_1.Logger(RecurringGroupTransactionsService_1.name);
    }
    async create(groupId, userId, createDto) {
        await this.checkMemberAccess(groupId, userId);
        const splitTotal = Object.values(createDto.splits).reduce((sum, amount) => sum + amount, 0);
        if (Math.abs(splitTotal - createDto.amount) > 0.01) {
            throw new common_1.BadRequestException('Split amounts must equal transaction amount');
        }
        const recurring = this.recurringRepository.create({
            template: {
                groupId,
                createdBy: userId,
                paidBy: createDto.paidBy,
                splitType: createDto.splitType,
                splits: createDto.splits,
                amount: createDto.amount,
                description: createDto.description,
                notes: createDto.notes,
                categoryId: createDto.categoryId,
                occurrencesCreated: 0,
            },
        });
        return this.recurringRepository.save(recurring);
    }
    async findAll(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        return this.recurringRepository.find({ order: { createdAt: 'DESC' } });
    }
    async findOne(id, userId) {
        const recurring = await this.recurringRepository.findOne({ where: { id } });
        if (!recurring) {
            throw new common_1.NotFoundException('Recurring transaction not found');
        }
        const meta = recurring.template || {};
        await this.checkMemberAccess(meta.groupId, userId);
        return recurring;
    }
    async update(id, userId, updateDto) {
        const recurring = await this.findOne(id, userId);
        const meta = recurring.template || {};
        Object.assign(meta, { ...updateDto, updatedBy: userId });
        recurring.template = meta;
        return this.recurringRepository.save(recurring);
    }
    async remove(id, userId) {
        const recurring = await this.findOne(id, userId);
        await this.recurringRepository.softDelete(recurring.id);
        return { success: true, message: 'Recurring transaction deleted successfully' };
    }
    async pause(id, userId) {
        const recurring = await this.findOne(id, userId);
        recurring.status = entities_1.RecurrenceStatus.PAUSED;
        return this.recurringRepository.save(recurring);
    }
    async resume(id, userId) {
        const recurring = await this.findOne(id, userId);
        recurring.status = entities_1.RecurrenceStatus.ACTIVE;
        return this.recurringRepository.save(recurring);
    }
    async processRecurringTransactions() {
        const now = new Date();
        const dueRecurrings = await this.recurringRepository.find({
            where: { status: entities_1.RecurrenceStatus.ACTIVE },
        });
        for (const recurring of dueRecurrings) {
            try {
                const meta = recurring.template || {};
                if (recurring.maxOccurrences &&
                    (meta.occurrencesCreated || 0) >= recurring.maxOccurrences) {
                    recurring.status = entities_1.RecurrenceStatus.COMPLETED;
                    await this.recurringRepository.save(recurring);
                    continue;
                }
                if (recurring.endDate && new Date(recurring.endDate) < now) {
                    recurring.status = entities_1.RecurrenceStatus.COMPLETED;
                    await this.recurringRepository.save(recurring);
                    continue;
                }
                this.logger.log(`Processed recurring rule ${recurring.id}`);
                meta.occurrencesCreated = (meta.occurrencesCreated || 0) + 1;
                meta.lastProcessedDate = now;
                recurring.template = meta;
                recurring.occurrencesCompleted = (recurring.occurrencesCompleted || 0) + 1;
                await this.recurringRepository.save(recurring);
            }
            catch (error) {
                this.logger.error(`Failed to process recurring rule ${recurring.id}`, error instanceof Error ? error.stack : error);
            }
        }
    }
    async checkMemberAccess(groupId, userId) {
        const member = await this.memberRepository.findOne({
            where: { groupId, userId },
        });
        if (!member) {
            throw new common_1.ForbiddenException('You are not a member of this group');
        }
        return member;
    }
};
exports.RecurringGroupTransactionsService = RecurringGroupTransactionsService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], RecurringGroupTransactionsService.prototype, "processRecurringTransactions", null);
exports.RecurringGroupTransactionsService = RecurringGroupTransactionsService = RecurringGroupTransactionsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.RecurrenceRule)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroupMember)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], RecurringGroupTransactionsService);
//# sourceMappingURL=recurring-group-transactions.service.js.map