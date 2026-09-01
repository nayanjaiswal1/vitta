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
exports.GroupBudgetsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let GroupBudgetsService = class GroupBudgetsService {
    constructor(budgetRepository, memberRepository, transactionRepository) {
        this.budgetRepository = budgetRepository;
        this.memberRepository = memberRepository;
        this.transactionRepository = transactionRepository;
    }
    async create(groupId, userId, createDto) {
        await this.checkMemberAccess(groupId, userId);
        const budget = this.budgetRepository.create({
            ...createDto,
            ledgerGroupId: groupId,
            userId,
            scope: 'group',
            period: createDto.period,
            startDate: new Date(createDto.startDate),
        });
        return this.budgetRepository.save(budget);
    }
    async findAll(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        return this.budgetRepository.find({
            where: { ledgerGroupId: groupId },
            order: { createdAt: 'DESC' },
        });
    }
    async findOne(id, userId) {
        const budget = await this.budgetRepository.findOne({ where: { id } });
        if (!budget) {
            throw new common_1.NotFoundException('Budget not found');
        }
        await this.checkMemberAccess(budget.ledgerGroupId, userId);
        return budget;
    }
    async update(id, userId, updateDto) {
        const budget = await this.findOne(id, userId);
        Object.assign(budget, updateDto);
        return this.budgetRepository.save(budget);
    }
    async remove(id, userId) {
        const budget = await this.findOne(id, userId);
        budget.isActive = false;
        await this.budgetRepository.save(budget);
        return { success: true, message: 'Budget deleted successfully' };
    }
    async getProgress(id, userId) {
        const budget = await this.findOne(id, userId);
        const spent = 0;
        const percentage = (spent / budget.amount) * 100;
        const remaining = Math.max(0, budget.amount - spent);
        const isOverBudget = spent > budget.amount;
        const warningThreshold = budget.alertThresholdPercent;
        const isNearLimit = percentage >= warningThreshold;
        return {
            budget,
            spent,
            amount: budget.amount,
            remaining,
            percentage: Math.round(percentage * 100) / 100,
            isOverBudget,
            isNearLimit,
        };
    }
    async checkMemberAccess(groupId, userId) {
        if (!groupId)
            return null;
        const member = await this.memberRepository.findOne({
            where: { groupId, userId },
        });
        if (!member) {
            throw new common_1.ForbiddenException('You are not a member of this group');
        }
        return member;
    }
};
exports.GroupBudgetsService = GroupBudgetsService;
exports.GroupBudgetsService = GroupBudgetsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroupMember)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], GroupBudgetsService);
//# sourceMappingURL=group-budgets.service.js.map