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
exports.SharedExpensesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const DebtDirection = { LEND: 'lend', BORROW: 'borrow' };
const SharedExpenseSplitType = { FULL: 'full', EQUAL: 'equal', EXACT: 'exact' };
const transaction_collaboration_service_1 = require("../transactions/transaction-collaboration.service");
const assert_group_not_splitwise_synced_util_1 = require("../../common/utils/assert-group-not-splitwise-synced.util");
let SharedExpensesService = class SharedExpensesService {
    constructor(groupRepository, participantRepository, transactionRepository, dataSource, transactionCollaborationService) {
        this.groupRepository = groupRepository;
        this.participantRepository = participantRepository;
        this.transactionRepository = transactionRepository;
        this.dataSource = dataSource;
        this.transactionCollaborationService = transactionCollaborationService;
    }
    async findExistingOneToOne(userId, _otherPersonIdentifier) {
        return this.groupRepository.findOne({
            where: [{ ownerUserId: userId }],
        });
    }
    async createPersonalDebt(userId, dto) {
        const identifier = dto.otherPersonEmail || dto.otherPersonPhone || dto.otherPersonName;
        const existing = await this.findExistingOneToOne(userId, identifier);
        if (existing) {
            await this.addTransaction(existing.id, userId, {
                description: dto.description,
                amount: dto.amount,
                date: dto.date,
                paidBy: dto.debtDirection === DebtDirection.LEND ? userId : 'other',
                splitType: SharedExpenseSplitType.FULL,
                categoryId: dto.categoryId,
                notes: dto.notes,
            });
            return this.findOne(existing.id, userId);
        }
        return this.dataSource.transaction(async (manager) => {
            const group = manager.create(entities_1.LedgerGroup, {
                name: `${dto.debtDirection === DebtDirection.LEND ? 'Loan to' : 'Borrowed from'} ${dto.otherPersonName}`,
                ownerUserId: userId,
                currency: dto.currency || 'USD',
            });
            const savedGroup = await manager.save(group);
            const userMember = manager.create(entities_1.LedgerGroupMember, {
                groupId: savedGroup.id,
                userId,
                role: entities_1.LedgerMemberRole.ADMIN,
                displayName: null,
            });
            const otherMember = manager.create(entities_1.LedgerGroupMember, {
                groupId: savedGroup.id,
                userId: null,
                role: entities_1.LedgerMemberRole.MEMBER,
                displayName: dto.otherPersonName,
                externalEmail: dto.otherPersonEmail,
                externalPhone: dto.otherPersonPhone,
            });
            await manager.save([userMember, otherMember]);
            const entry = manager.create(entities_1.LedgerEntry, {
                groupId: savedGroup.id,
                description: dto.description,
                amount: dto.amount,
                date: dto.date,
                currency: dto.currency || 'USD',
                paidByMemberId: userMember.id,
                createdByUserId: userId,
                categoryId: dto.categoryId,
                notes: dto.notes,
            });
            await manager.save(entry);
            await this.recalculateBalances(savedGroup.id, manager);
            return savedGroup;
        });
    }
    async createGroupExpense(userId, dto) {
        return this.dataSource.transaction(async (manager) => {
            const group = manager.create(entities_1.LedgerGroup, {
                name: dto.name,
                description: dto.description,
                ownerUserId: userId,
                currency: dto.currency || 'USD',
            });
            const savedGroup = await manager.save(group);
            const owner = manager.create(entities_1.LedgerGroupMember, {
                groupId: savedGroup.id,
                userId,
                role: entities_1.LedgerMemberRole.ADMIN,
            });
            await manager.save(owner);
            if (dto.participantUserIds?.length) {
                const members = dto.participantUserIds.map((uid) => manager.create(entities_1.LedgerGroupMember, {
                    groupId: savedGroup.id,
                    userId: uid,
                    role: entities_1.LedgerMemberRole.MEMBER,
                }));
                await manager.save(members);
            }
            if (dto.participantEmails?.length) {
                const members = dto.participantEmails.map((email) => manager.create(entities_1.LedgerGroupMember, {
                    groupId: savedGroup.id,
                    userId: null,
                    externalEmail: email,
                    role: entities_1.LedgerMemberRole.MEMBER,
                }));
                await manager.save(members);
            }
            return savedGroup;
        });
    }
    async findAll(userId, _filters) {
        const query = this.groupRepository
            .createQueryBuilder('group')
            .leftJoin('group.members', 'member')
            .where('member.userId = :userId', { userId });
        return query.getMany();
    }
    async findOne(groupId, userId) {
        const member = await this.participantRepository.findOne({
            where: { groupId, userId },
        });
        if (!member) {
            throw new common_1.NotFoundException('LedgerGroup not found or you are not a participant');
        }
        const group = await this.groupRepository.findOne({
            where: { id: groupId },
            relations: ['members', 'entries'],
        });
        if (!group) {
            throw new common_1.NotFoundException('LedgerGroup not found');
        }
        return group;
    }
    async addTransaction(groupId, userId, dto) {
        const group = await this.findOne(groupId, userId);
        (0, assert_group_not_splitwise_synced_util_1.assertGroupNotSplitwiseSynced)(group);
        return this.dataSource.transaction(async (manager) => {
            const entry = manager.create(entities_1.LedgerEntry, {
                groupId,
                description: dto.description,
                amount: dto.amount,
                date: dto.date,
                createdByUserId: userId,
                categoryId: dto.categoryId,
                notes: dto.notes,
                paidByMemberId: dto.paidBy,
            });
            const savedEntry = await manager.save(entry);
            await this.recalculateBalances(groupId, manager);
            return savedEntry;
        });
    }
    async recalculateBalances(groupId, manager) {
        const transactions = await manager.find(entities_1.LedgerEntry, {
            where: { groupId },
            order: { date: 'ASC', createdAt: 'ASC' },
        });
        const participants = await manager.find(entities_1.LedgerGroupMember, {
            where: { groupId },
        });
        const aggregate = this.transactionCollaborationService.summarizeLedger({
            participants: participants.map((participant) => ({
                id: participant.id,
                kind: participant.userId ? 'user' : 'contact',
                userId: participant.userId || null,
                displayName: participant.displayName ||
                    participant.externalEmail ||
                    participant.userId ||
                    participant.id,
                isOwner: participant.role === entities_1.LedgerMemberRole.ADMIN,
            })),
            entries: transactions
                .filter((tx) => !tx.settlementForEntryId)
                .map((tx) => ({
                payerParticipantId: this.resolveSharedExpenseParticipantId(tx.paidByMemberId, participants),
                amount: Number(tx.amount),
                owedAmounts: this.normalizeSharedExpenseSplits(tx.splits || {}, participants),
            })),
            settlementRecords: transactions
                .filter((tx) => !!tx.settlementForEntryId)
                .flatMap((tx) => this.mapSharedExpenseSettlementRecords(tx, participants)),
            currency: transactions[0]?.currency || null,
        });
        const nextParticipants = participants.map((participant) => ({
            ...participant,
            balance: aggregate.balanceSummary.participants.find((summary) => summary.participantId === participant.id)?.outstandingBalance || 0,
        }));
        for (const participant of nextParticipants) {
            await manager.save(participant);
        }
    }
    async update(groupId, userId, dto) {
        const group = await this.findOne(groupId, userId);
        (0, assert_group_not_splitwise_synced_util_1.assertGroupNotSplitwiseSynced)(group);
        const member = await this.participantRepository.findOne({
            where: { groupId, userId },
        });
        if (member?.role !== entities_1.LedgerMemberRole.ADMIN) {
            throw new common_1.ForbiddenException('Only owners/admins can update the group');
        }
        Object.assign(group, dto);
        return this.groupRepository.save(group);
    }
    async remove(groupId, userId) {
        const group = await this.findOne(groupId, userId);
        const member = await this.participantRepository.findOne({
            where: { groupId, userId },
        });
        if (member?.role !== entities_1.LedgerMemberRole.ADMIN) {
            throw new common_1.ForbiddenException('Only the owner can delete the group');
        }
        await this.groupRepository.softDelete(group.id);
    }
    async getConsolidatedDebts(userId) {
        const memberships = await this.participantRepository.find({
            where: { userId },
            select: ['groupId'],
        });
        if (memberships.length === 0)
            return [];
        const groups = await this.groupRepository.find({
            where: { id: (0, typeorm_2.In)(memberships.map((m) => m.groupId)) },
            relations: ['members'],
        });
        const consolidated = new Map();
        for (const group of groups) {
            const g = group;
            const key = g.otherPersonEmail || g.otherPersonPhone || g.otherPersonName || group.id;
            if (!consolidated.has(key)) {
                consolidated.set(key, {
                    personName: g.otherPersonName,
                    personEmail: g.otherPersonEmail,
                    personPhone: g.otherPersonPhone,
                    totalBalance: 0,
                    debts: [],
                });
            }
            const entry = consolidated.get(key);
            const members = group.members || [];
            const userMember = members.find((m) => m.userId === userId);
            entry.totalBalance += userMember?.balance || 0;
            entry.debts.push(group);
        }
        return Array.from(consolidated.values());
    }
    normalizeSharedExpenseSplits(splits, participants) {
        return Object.entries(splits).reduce((accumulator, [participantRef, amount]) => {
            const participantId = this.resolveSharedExpenseParticipantId(participantRef, participants);
            accumulator[participantId] = Number(amount);
            return accumulator;
        }, {});
    }
    mapSharedExpenseSettlementRecords(transaction, participants) {
        const toParticipantId = this.resolveSharedExpenseParticipantId(transaction.paidByMemberId, participants);
        return Object.entries(transaction.splits || {}).map(([fromParticipantRef, amount], index) => ({
            id: `${transaction.id}-settlement-${index + 1}`,
            fromParticipantId: this.resolveSharedExpenseParticipantId(fromParticipantRef, participants),
            toParticipantId,
            amount: Number(amount),
            currency: transaction.currency || null,
            note: transaction.notes || null,
            recordedByUserId: transaction.createdByUserId || null,
            recordedAt: transaction.date?.toISOString?.() || transaction.createdAt?.toISOString?.(),
        }));
    }
    resolveSharedExpenseParticipantId(participantRef, participants) {
        const participant = participants.find((entry) => entry.id === participantRef ||
            (!!entry.userId && entry.userId === participantRef));
        if (!participant) {
            throw new common_1.BadRequestException(`Shared expense participant ${participantRef} not found`);
        }
        return participant.id;
    }
};
exports.SharedExpensesService = SharedExpensesService;
exports.SharedExpensesService = SharedExpensesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroup)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroupMember)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        transaction_collaboration_service_1.TransactionCollaborationService])
], SharedExpensesService);
