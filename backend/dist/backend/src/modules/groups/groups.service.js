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
exports.GroupsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const notifications_gateway_1 = require("../notifications/notifications.gateway");
const transaction_collaboration_service_1 = require("../transactions/transaction-collaboration.service");
const assert_group_not_splitwise_synced_util_1 = require("../../common/utils/assert-group-not-splitwise-synced.util");
const pagination_1 = require("../../common/utils/pagination");
let GroupsService = class GroupsService {
    constructor(groupRepository, memberRepository, transactionRepository, sourceTransactionRepository, dataSource, notificationsGateway, transactionCollaborationService) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.transactionRepository = transactionRepository;
        this.sourceTransactionRepository = sourceTransactionRepository;
        this.dataSource = dataSource;
        this.notificationsGateway = notificationsGateway;
        this.transactionCollaborationService = transactionCollaborationService;
    }
    async broadcastGroupEvent(groupId, event, data) {
        if (this.notificationsGateway) {
            await this.notificationsGateway.broadcastGroupEvent(groupId, event, data);
        }
    }
    async create(userId, createDto) {
        const group = this.groupRepository.create({
            ...createDto,
            type: entities_1.LedgerGroupType.GROUP,
            ownerUserId: userId,
        });
        const savedGroup = await this.groupRepository.save(group);
        await this.addMember(savedGroup.id, userId, {
            userId,
            role: 'admin',
        });
        return this.findOne(savedGroup.id, userId);
    }
    async findAll(userId, filters) {
        const queryBuilder = this.memberRepository
            .createQueryBuilder('member')
            .leftJoinAndSelect('member.group', 'group')
            .where('member.userId = :userId', { userId })
            .andWhere('group.isActive = :groupIsActive', { groupIsActive: true });
        if (filters?.search) {
            queryBuilder.andWhere('(group.name ILIKE :search OR group.description ILIKE :search)', {
                search: `%${filters.search}%`,
            });
        }
        (0, pagination_1.applyOffsetPagination)(queryBuilder, { limit: filters?.limit, offset: filters?.offset });
        const memberships = await queryBuilder.getMany();
        const groups = memberships.map((m) => m.group);
        if (filters?.sortByRecent && groups.length > 0) {
            await this.sortGroupsByRecentUse(groups);
        }
        return groups;
    }
    async sortGroupsByRecentUse(groups) {
        const lastUsedRows = await this.transactionRepository
            .createQueryBuilder('entry')
            .select('entry.groupId', 'groupId')
            .addSelect('MAX(entry.date)', 'lastUsed')
            .where('entry.groupId IN (:...ids)', { ids: groups.map((g) => g.id) })
            .groupBy('entry.groupId')
            .getRawMany();
        const lastUsedByGroup = new Map(lastUsedRows.map((r) => [r.groupId, r.lastUsed]));
        groups.sort((a, b) => {
            const aDate = lastUsedByGroup.get(a.id);
            const bDate = lastUsedByGroup.get(b.id);
            if (!aDate && !bDate)
                return 0;
            if (!aDate)
                return 1;
            if (!bDate)
                return -1;
            return new Date(bDate).getTime() - new Date(aDate).getTime();
        });
    }
    async findAllWithMembers(userId, filters) {
        const groups = await this.findAll(userId, filters);
        if (groups.length === 0)
            return [];
        const loaded = await this.groupRepository.find({
            where: { id: (0, typeorm_2.In)(groups.map((g) => g.id)) },
            relations: ['members', 'members.user'],
        });
        const byId = new Map(loaded.map((g) => [g.id, g]));
        return groups.map((g) => byId.get(g.id)).filter((g) => !!g);
    }
    async findOne(id, userId) {
        const member = await this.memberRepository.findOne({
            where: { groupId: id, userId },
            relations: ['group'],
        });
        if (!member) {
            throw new common_1.NotFoundException('LedgerGroup not found or you are not a member');
        }
        const group = await this.groupRepository.findOne({
            where: { id },
            relations: ['members', 'members.user'],
        });
        return group;
    }
    async update(id, userId, updateDto) {
        await this.checkAdminAccess(id, userId);
        const group = await this.groupRepository.findOne({ where: { id } });
        if (!group) {
            throw new common_1.NotFoundException('LedgerGroup not found');
        }
        (0, assert_group_not_splitwise_synced_util_1.assertGroupNotSplitwiseSynced)(group);
        Object.assign(group, updateDto);
        return this.groupRepository.save(group);
    }
    async remove(id, userId) {
        await this.checkAdminAccess(id, userId);
        const group = await this.groupRepository.findOne({ where: { id } });
        if (!group) {
            throw new common_1.NotFoundException('LedgerGroup not found');
        }
        group.isActive = false;
        return this.groupRepository.save(group);
    }
    async addMember(groupId, requestUserId, addMemberDto) {
        if (requestUserId !== addMemberDto.userId) {
            await this.checkAdminAccess(groupId, requestUserId);
        }
        const existing = await this.memberRepository.findOne({
            where: { groupId, userId: addMemberDto.userId },
        });
        if (existing) {
            if (existing.isActive) {
                throw new common_1.BadRequestException('User is already a member');
            }
            existing.isActive = true;
            existing.role = addMemberDto.role || entities_1.LedgerMemberRole.MEMBER;
            return this.memberRepository.save(existing);
        }
        const member = this.memberRepository.create({
            groupId,
            userId: addMemberDto.userId,
            role: addMemberDto.role || entities_1.LedgerMemberRole.MEMBER,
        });
        const saved = await this.memberRepository.save(member);
        await this.broadcastGroupEvent(groupId, 'member:joined', {
            member: saved,
            addedBy: requestUserId,
            timestamp: new Date().toISOString(),
        });
        return saved;
    }
    async removeMember(groupId, requestUserId, memberUserId) {
        await this.checkAdminAccess(groupId, requestUserId);
        const member = await this.memberRepository.findOne({
            where: { groupId, userId: memberUserId },
        });
        if (!member) {
            throw new common_1.NotFoundException('Member not found');
        }
        member.isActive = false;
        const saved = await this.memberRepository.save(member);
        await this.broadcastGroupEvent(groupId, 'member:left', {
            userId: memberUserId,
            removedBy: requestUserId,
            timestamp: new Date().toISOString(),
        });
        return saved;
    }
    async updateMemberRole(groupId, requestUserId, memberUserId, role) {
        await this.checkAdminAccess(groupId, requestUserId);
        const member = await this.memberRepository.findOne({
            where: { groupId, userId: memberUserId },
        });
        if (!member) {
            throw new common_1.NotFoundException('Member not found');
        }
        member.role = role;
        return this.memberRepository.save(member);
    }
    async getMembers(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        return this.memberRepository.find({
            where: { groupId },
            relations: ['user'],
        });
    }
    async addTransaction(groupId, userId, createDto) {
        await this.checkMemberAccess(groupId, userId);
        await this.assertGroupEditable(groupId);
        this.assertSplitsSumToAmount(createDto.splits, createDto.amount);
        const { memberById, memberByUserId } = await this.loadGroupMembers(groupId);
        const paidByMemberId = this.resolveGroupParticipantId(createDto.paidBy || userId, memberById, memberByUserId);
        const saved = await this.dataSource.transaction(async (manager) => {
            const transaction = manager.create(entities_1.LedgerEntry, {
                groupId,
                description: createDto.description,
                amount: createDto.amount,
                date: createDto.date || new Date(),
                paidByMemberId,
                kind: entities_1.LedgerEntryKind.EXPENSE,
                splitType: createDto.splitType || entities_1.LedgerSplitType.EQUAL,
                currency: createDto.currency || 'USD',
                categoryId: createDto.categoryId || null,
                notes: createDto.notes || null,
                createdByUserId: userId,
            });
            const savedEntry = await manager.save(entities_1.LedgerEntry, transaction);
            await this.persistSplits(manager, savedEntry.id, createDto.splits, memberById, memberByUserId);
            return savedEntry;
        });
        await this.recalculateMemberBalances(groupId);
        await this.broadcastGroupEvent(groupId, 'transaction:created', {
            transaction: saved,
            createdBy: userId,
            timestamp: new Date().toISOString(),
        });
        return saved;
    }
    async getTransactions(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        return this.transactionRepository.find({
            where: { groupId },
            order: { date: 'DESC', createdAt: 'DESC' },
        });
    }
    async updateTransaction(groupId, transactionId, userId, updateDto) {
        await this.checkMemberAccess(groupId, userId);
        await this.assertGroupEditable(groupId);
        const transaction = await this.transactionRepository.findOne({
            where: { id: transactionId, groupId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        const nextAmount = updateDto.amount ?? Number(transaction.amount);
        if (updateDto.splits) {
            this.assertSplitsSumToAmount(updateDto.splits, nextAmount);
        }
        const { memberById, memberByUserId } = await this.loadGroupMembers(groupId);
        const updated = await this.dataSource.transaction(async (manager) => {
            Object.assign(transaction, {
                description: updateDto.description ?? transaction.description,
                amount: nextAmount,
                date: updateDto.date ?? transaction.date,
                notes: updateDto.notes ?? transaction.notes,
                updatedByUserId: userId,
            });
            const savedEntry = await manager.save(entities_1.LedgerEntry, transaction);
            if (updateDto.splits) {
                await manager.delete(entities_1.LedgerEntrySplit, { entryId: savedEntry.id });
                await this.persistSplits(manager, savedEntry.id, updateDto.splits, memberById, memberByUserId);
            }
            return savedEntry;
        });
        await this.recalculateMemberBalances(groupId);
        await this.broadcastGroupEvent(groupId, 'transaction:updated', {
            transaction: updated,
            updatedBy: userId,
            timestamp: new Date().toISOString(),
        });
        return updated;
    }
    async deleteTransaction(groupId, transactionId, userId) {
        await this.checkMemberAccess(groupId, userId);
        await this.assertGroupEditable(groupId);
        const transaction = await this.transactionRepository.findOne({
            where: { id: transactionId, groupId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        await this.transactionRepository.softDelete(transaction.id);
        const result = transaction;
        await this.recalculateMemberBalances(groupId);
        await this.broadcastGroupEvent(groupId, 'transaction:deleted', {
            transactionId: transaction.id,
            deletedBy: userId,
            timestamp: new Date().toISOString(),
        });
        return result;
    }
    async settleUp(groupId, userId, settleDto) {
        await this.checkMemberAccess(groupId, userId);
        await this.assertGroupEditable(groupId);
        const [fromMember, toMember] = await Promise.all([
            this.memberRepository.findOne({ where: { groupId, userId: settleDto.fromUserId } }),
            this.memberRepository.findOne({ where: { groupId, userId: settleDto.toUserId } }),
        ]);
        if (!fromMember || !toMember) {
            throw new common_1.BadRequestException(`Both parties must be members of this group (${!fromMember ? 'payer' : 'payee'} is not)`);
        }
        if (settleDto.fromUserId === settleDto.toUserId) {
            throw new common_1.BadRequestException('Cannot settle up with yourself');
        }
        const group = await this.groupRepository.findOneOrFail({ where: { id: groupId } });
        const saved = await this.dataSource.transaction((manager) => this.saveSettlement(manager, {
            groupId,
            description: `Settlement: ${fromMember.displayLabel} → ${toMember.displayLabel}`,
            amount: settleDto.amount,
            date: settleDto.date ? new Date(settleDto.date) : new Date(),
            currency: group.currency,
            fromMemberId: fromMember.id,
            toMemberId: toMember.id,
            notes: settleDto.notes || 'Settlement payment',
            userId,
        }));
        await this.recalculateMemberBalances(groupId);
        await this.broadcastGroupEvent(groupId, 'settlement:recorded', {
            settlement: saved,
            recordedBy: userId,
            timestamp: new Date().toISOString(),
        });
        return saved;
    }
    async saveSettlement(manager, s) {
        const savedEntry = await manager.save(entities_1.LedgerEntry, manager.create(entities_1.LedgerEntry, {
            groupId: s.groupId,
            description: s.description,
            amount: s.amount,
            date: s.date,
            paidByMemberId: s.toMemberId,
            splitType: entities_1.LedgerSplitType.EXACT,
            kind: entities_1.LedgerEntryKind.SETTLEMENT,
            currency: s.currency,
            notes: s.notes ?? null,
            transactionId: s.transactionId ?? null,
            createdByUserId: s.userId,
        }));
        await manager.save(entities_1.LedgerEntrySplit, {
            entryId: savedEntry.id,
            memberId: s.fromMemberId,
            shareAmount: s.amount,
        });
        return savedEntry;
    }
    async getBalances(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        const members = await this.memberRepository.find({
            where: { groupId },
            relations: ['user'],
        });
        const aggregate = await this.buildGroupLedger(groupId, members);
        return members.map((member) => {
            const balance = this.getOutstandingBalance(aggregate, member.id);
            return {
                userId: member.userId,
                memberId: member.id,
                name: member.displayLabel,
                balance,
                owes: balance < 0 ? Math.abs(balance) : 0,
                isOwed: balance > 0 ? balance : 0,
            };
        });
    }
    async getSettlementSuggestions(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        const members = await this.memberRepository.find({
            where: { groupId },
            relations: ['user'],
        });
        const aggregate = await this.buildGroupLedger(groupId, members);
        return aggregate.settlementSuggestions.map((suggestion) => {
            const fromMember = members.find((member) => member.id === suggestion.fromParticipantId);
            const toMember = members.find((member) => member.id === suggestion.toParticipantId);
            return {
                from: fromMember?.userId || fromMember?.id || suggestion.fromParticipantId,
                fromId: fromMember?.id || suggestion.fromParticipantId,
                fromName: fromMember ? fromMember.displayLabel : suggestion.fromParticipantId,
                to: toMember?.userId || toMember?.id || suggestion.toParticipantId,
                toId: toMember?.id || suggestion.toParticipantId,
                toName: toMember ? toMember.displayLabel : suggestion.toParticipantId,
                amount: suggestion.amount,
            };
        });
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
    async assertGroupEditable(groupId) {
        const group = await this.groupRepository.findOne({
            where: { id: groupId },
            select: ['id', 'splitwiseId'],
        });
        if (!group) {
            throw new common_1.NotFoundException('LedgerGroup not found');
        }
        (0, assert_group_not_splitwise_synced_util_1.assertGroupNotSplitwiseSynced)(group);
    }
    async checkAdminAccess(groupId, userId) {
        const member = await this.checkMemberAccess(groupId, userId);
        if (member.role !== entities_1.LedgerMemberRole.ADMIN) {
            throw new common_1.ForbiddenException('Only group admins can perform this action');
        }
        return member;
    }
    async createWithExternalContact(userId, data) {
        const group = this.groupRepository.create({
            name: data.name,
            description: data.description,
            currency: data.currency || 'USD',
            ownerUserId: userId,
            type: 'one_to_one',
        });
        const savedGroup = await this.groupRepository.save(group);
        await this.memberRepository.save({
            groupId: savedGroup.id,
            userId,
            role: entities_1.LedgerMemberRole.ADMIN,
        });
        const externalMember = await this.memberRepository.save({
            groupId: savedGroup.id,
            userId: null,
            displayName: data.externalContact.name,
            externalEmail: data.externalContact.email,
            externalPhone: data.externalContact.phone,
            role: entities_1.LedgerMemberRole.MEMBER,
        });
        if (data.initialTransaction) {
            const paidByMemberId = data.initialTransaction.paidBy === 'external'
                ? externalMember.id
                : data.initialTransaction.paidBy;
            const selfMember = await this.memberRepository.findOneOrFail({
                where: { groupId: savedGroup.id, userId },
            });
            const memberById = new Map([
                [selfMember.id, selfMember],
                [externalMember.id, externalMember],
            ]);
            const memberByUserId = new Map([[userId, selfMember]]);
            const half = Math.round((data.initialTransaction.amount / 2) * 100) / 100;
            const equalSplits = {
                [selfMember.id]: half,
                [externalMember.id]: Number((data.initialTransaction.amount - half).toFixed(2)),
            };
            await this.dataSource.transaction(async (manager) => {
                const transaction = manager.create(entities_1.LedgerEntry, {
                    groupId: savedGroup.id,
                    description: data.initialTransaction.description,
                    amount: data.initialTransaction.amount,
                    date: data.initialTransaction.date,
                    currency: data.currency || 'USD',
                    paidByMemberId,
                    splitType: entities_1.LedgerSplitType.EQUAL,
                    kind: entities_1.LedgerEntryKind.EXPENSE,
                    notes: data.initialTransaction.notes,
                    createdByUserId: userId,
                });
                const savedEntry = await manager.save(entities_1.LedgerEntry, transaction);
                await this.persistSplits(manager, savedEntry.id, equalSplits, memberById, memberByUserId);
            });
            await this.recalculateMemberBalances(savedGroup.id);
        }
        return this.findOne(savedGroup.id, userId);
    }
    async splitTransaction(userId, transactionId, dto) {
        const transaction = await this.sourceTransactionRepository.findOne({
            where: { id: transactionId, userId },
            relations: ['lineItems'],
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        if (transaction.ledgerEntryId) {
            throw new common_1.BadRequestException('Transaction is already split');
        }
        return this.recordEntry(userId, dto, {
            description: transaction.description,
            amount: Number(transaction.amount),
            currency: transaction.currency,
            date: transaction.date,
            categoryId: transaction.categoryId,
            lineItems: transaction.lineItems,
            transactionId: transaction.id,
            settlement: transaction.type === entities_1.TransactionType.SETTLEMENT,
        });
    }
    addEntry(userId, dto, source) {
        return this.recordEntry(userId, dto, { ...source, categoryId: null, lineItems: [] });
    }
    async recordEntry(userId, dto, source) {
        if (!dto.groupId === !dto.newGroup) {
            throw new common_1.BadRequestException('Provide exactly one of groupId or newGroup');
        }
        const saved = await this.dataSource.transaction(async (manager) => {
            const { group, memberById, memberByUserId } = dto.groupId
                ? await this.loadExistingGroupForSplit(dto.groupId, userId)
                : await this.createGroupForSplit(manager, userId, dto.newGroup);
            (0, assert_group_not_splitwise_synced_util_1.assertGroupNotSplitwiseSynced)(group);
            const resolve = (ref) => this.resolveGroupParticipantId(ref, memberById, memberByUserId);
            if (source.settlement) {
                if (!dto.withMemberId) {
                    throw new common_1.BadRequestException('A settlement needs the person it was paid to or from');
                }
                const [me, other] = [resolve(userId), resolve(dto.withMemberId)];
                const paidOut = source.amount > 0;
                const savedEntry = await this.saveSettlement(manager, {
                    groupId: group.id,
                    description: source.description,
                    amount: Math.abs(source.amount),
                    date: source.date,
                    currency: source.currency,
                    fromMemberId: paidOut ? me : other,
                    toMemberId: paidOut ? other : me,
                    userId,
                    transactionId: source.transactionId,
                });
                await manager.update(entities_1.Transaction, { id: source.transactionId }, { ledgerEntryId: savedEntry.id });
                return savedEntry;
            }
            const paidByMemberId = resolve(dto.paidByMemberId || userId);
            const amount = source.amount;
            let splits;
            let allocationRows = [];
            if (dto.splitType === entities_1.LedgerSplitType.ITEMIZED) {
                const result = this.computeItemizedSplit(source.lineItems, dto.allocations, memberById, memberByUserId);
                splits = result.splits;
                allocationRows = result.allocationRows;
            }
            else {
                if (!dto.splits) {
                    throw new common_1.BadRequestException('splits is required for non-itemized split types');
                }
                splits = dto.splits;
            }
            this.assertSplitsSumToAmount(splits, amount);
            const savedEntry = await manager.save(entities_1.LedgerEntry, manager.create(entities_1.LedgerEntry, {
                groupId: group.id,
                description: source.description,
                amount,
                currency: source.currency,
                date: source.date,
                paidByMemberId,
                kind: entities_1.LedgerEntryKind.EXPENSE,
                splitType: dto.splitType,
                categoryId: dto.categoryId || source.categoryId || null,
                transactionId: source.transactionId ?? null,
                createdByUserId: userId,
            }));
            const savedSplits = await this.persistSplits(manager, savedEntry.id, splits, memberById, memberByUserId);
            if (allocationRows.length > 0) {
                const splitIdByMember = new Map(savedSplits.map((s) => [s.memberId, s.id]));
                const lineItemRows = allocationRows.map((row) => ({
                    splitId: splitIdByMember.get(row.memberId),
                    lineItemId: row.lineItemId,
                    shareAmount: row.shareAmount,
                }));
                await manager.save(entities_1.LedgerSplitLineItem, lineItemRows);
            }
            if (source.transactionId) {
                await manager.update(entities_1.Transaction, { id: source.transactionId }, { ledgerEntryId: savedEntry.id });
            }
            return savedEntry;
        });
        await this.recalculateMemberBalances(saved.groupId);
        return saved;
    }
    async deleteSplit(userId, transactionId) {
        const transaction = await this.sourceTransactionRepository.findOne({
            where: { id: transactionId, userId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        if (!transaction.ledgerEntryId) {
            throw new common_1.BadRequestException('Transaction is not split');
        }
        const entry = await this.transactionRepository.findOne({
            where: { id: transaction.ledgerEntryId },
        });
        if (!entry) {
            throw new common_1.NotFoundException('Split record not found');
        }
        await this.assertGroupEditable(entry.groupId);
        await this.dataSource.transaction(async (manager) => {
            const existingSplits = await manager.find(entities_1.LedgerEntrySplit, { where: { entryId: entry.id } });
            if (existingSplits.length > 0) {
                await manager.delete(entities_1.LedgerSplitLineItem, {
                    splitId: (0, typeorm_2.In)(existingSplits.map((s) => s.id)),
                });
            }
            await manager.delete(entities_1.LedgerEntrySplit, { entryId: entry.id });
            await manager.softDelete(entities_1.LedgerEntry, entry.id);
            await manager.update(entities_1.Transaction, { id: transaction.id }, { ledgerEntryId: null });
        });
        await this.recalculateMemberBalances(entry.groupId);
        return { success: true };
    }
    async loadExistingGroupForSplit(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        const group = await this.groupRepository.findOne({ where: { id: groupId } });
        if (!group) {
            throw new common_1.NotFoundException('LedgerGroup not found');
        }
        const { memberById, memberByUserId } = await this.loadGroupMembers(groupId);
        return { group, memberById, memberByUserId };
    }
    async createGroupForSplit(manager, userId, newGroup) {
        const otherParticipants = newGroup.participants.filter((p) => p.userId !== userId);
        const type = newGroup.type ||
            (otherParticipants.length === 1 ? entities_1.LedgerGroupType.ONE_TO_ONE : entities_1.LedgerGroupType.GROUP);
        const group = manager.create(entities_1.LedgerGroup, {
            name: newGroup.name,
            type,
            ownerUserId: userId,
            participantCount: otherParticipants.length + 1,
        });
        const savedGroup = await manager.save(group);
        const savedSelf = await manager.save(manager.create(entities_1.LedgerGroupMember, {
            groupId: savedGroup.id,
            userId,
            role: entities_1.LedgerMemberRole.ADMIN,
        }));
        const savedOthers = await manager.save(manager.create(entities_1.LedgerGroupMember, otherParticipants.map((participant) => ({
            groupId: savedGroup.id,
            userId: participant.userId || null,
            displayName: participant.displayName || null,
            externalEmail: participant.email || null,
            externalPhone: participant.phone || null,
            role: entities_1.LedgerMemberRole.MEMBER,
        }))));
        const members = [savedSelf, ...savedOthers];
        const memberById = new Map(members.map((member) => [member.id, member]));
        const memberByUserId = new Map(members.filter((member) => member.userId).map((member) => [member.userId, member]));
        otherParticipants.forEach((_, index) => memberById.set(`new:${index}`, savedOthers[index]));
        return { group: savedGroup, memberById, memberByUserId };
    }
    computeItemizedSplit(lineItems, allocations, memberById, memberByUserId) {
        if (!allocations?.length) {
            throw new common_1.BadRequestException('Itemized split requires allocations');
        }
        const lineItemById = new Map(lineItems.map((item) => [item.id, item]));
        const totalsByMember = new Map();
        const allocationRows = [];
        for (const allocation of allocations) {
            const lineItem = lineItemById.get(allocation.lineItemId);
            if (!lineItem) {
                throw new common_1.BadRequestException(`Line item ${allocation.lineItemId} does not belong to this transaction`);
            }
            const memberIds = allocation.memberIds.map((ref) => this.resolveGroupParticipantId(ref, memberById, memberByUserId));
            const perMember = allocation.amounts
                ? this.resolveAmountOverrides(allocation.amounts, memberById, memberByUserId, Number(lineItem.amount))
                : this.splitEqually(Number(lineItem.amount), memberIds);
            for (const [memberId, shareAmount] of Object.entries(perMember)) {
                allocationRows.push({ memberId, lineItemId: lineItem.id, shareAmount });
                totalsByMember.set(memberId, (totalsByMember.get(memberId) || 0) + shareAmount);
            }
        }
        const allocatedIds = new Set(allocations.map((a) => a.lineItemId));
        const unallocated = lineItems.filter((item) => !allocatedIds.has(item.id));
        if (unallocated.length > 0) {
            throw new common_1.BadRequestException(`Every line item must be allocated before splitting. Missing: ${unallocated.map((i) => i.description).join(', ')}`);
        }
        const splits = Object.fromEntries(Array.from(totalsByMember.entries()).map(([memberId, total]) => [
            memberId,
            Math.round(total * 100) / 100,
        ]));
        return { splits, allocationRows };
    }
    resolveAmountOverrides(amounts, memberById, memberByUserId, expectedTotal) {
        const resolved = Object.fromEntries(Object.entries(amounts).map(([memberRef, shareAmount]) => [
            this.resolveGroupParticipantId(memberRef, memberById, memberByUserId),
            Number(shareAmount),
        ]));
        this.assertSplitsSumToAmount(resolved, expectedTotal);
        return resolved;
    }
    splitEqually(amount, memberIds) {
        const base = Math.floor((amount / memberIds.length) * 100) / 100;
        const remainder = Math.round((amount - base * memberIds.length) * 100) / 100;
        return Object.fromEntries(memberIds.map((memberId, index) => [memberId, index === 0 ? base + remainder : base]));
    }
    async getUnifiedBalances(userId) {
        const memberships = await this.memberRepository.find({
            where: { userId, isActive: true },
            relations: ['group', 'group.members'],
        });
        const groupBalances = await Promise.all(memberships.map(async (membership) => {
            const members = membership.group.members;
            const aggregate = await this.buildGroupLedger(membership.groupId, members);
            const balance = this.getOutstandingBalance(aggregate, membership.id);
            return {
                groupId: membership.group.id,
                groupName: membership.group.name,
                balance,
                owes: balance < 0 ? Math.abs(balance) : 0,
                isOwed: balance > 0 ? balance : 0,
                memberCount: members.filter((m) => m.isActive).length,
            };
        }));
        const totalOwed = groupBalances.reduce((sum, g) => sum + g.isOwed, 0);
        const totalOwing = groupBalances.reduce((sum, g) => sum + g.owes, 0);
        return {
            groups: groupBalances,
            summary: {
                totalOwed: Number(totalOwed.toFixed(2)),
                totalOwing: Number(totalOwing.toFixed(2)),
                netPosition: Number((totalOwed - totalOwing).toFixed(2)),
            },
        };
    }
    async recalculateMemberBalances(groupId) {
        const members = await this.memberRepository.find({
            where: { groupId },
            relations: ['user'],
        });
        const aggregate = await this.buildGroupLedger(groupId, members);
        const nextMembers = members.map((member) => ({
            ...member,
            balance: this.getOutstandingBalance(aggregate, member.id),
        }));
        if (nextMembers.length > 0) {
            await this.memberRepository.save(nextMembers);
        }
        return aggregate;
    }
    async buildGroupLedger(groupId, members) {
        const transactions = await this.transactionRepository.find({
            where: { groupId },
            relations: ['splits'],
            order: { date: 'ASC', createdAt: 'ASC' },
        });
        const ledgerParticipants = members.map((member) => ({
            id: member.id,
            kind: member.userId ? 'user' : 'contact',
            userId: member.userId || null,
            displayName: member.displayLabel,
            isOwner: member.role === entities_1.LedgerMemberRole.ADMIN,
        }));
        const entries = transactions
            .filter((transaction) => transaction.kind !== entities_1.LedgerEntryKind.SETTLEMENT)
            .map((transaction) => ({
            payerParticipantId: transaction.paidByMemberId,
            amount: Number(transaction.amount),
            owedAmounts: Object.fromEntries((transaction.splits || []).map((split) => [split.memberId, Number(split.shareAmount)])),
        }));
        const settlementRecords = transactions
            .filter((transaction) => transaction.kind === entities_1.LedgerEntryKind.SETTLEMENT)
            .flatMap((transaction) => this.mapGroupSettlementRecords(transaction));
        return this.transactionCollaborationService.summarizeLedger({
            participants: ledgerParticipants,
            entries,
            settlementRecords,
            currency: transactions[0]?.currency || null,
        });
    }
    mapGroupSettlementRecords(transaction) {
        const fromParticipantId = transaction.splits?.[0]?.memberId || transaction.paidByMemberId;
        return [
            {
                id: `${transaction.id}-settlement-1`,
                fromParticipantId,
                toParticipantId: transaction.paidByMemberId,
                amount: Number(transaction.amount),
                currency: transaction.currency || null,
                note: transaction.notes || null,
                recordedByUserId: transaction.createdByUserId || null,
                recordedAt: transaction.date?.toISOString?.() || transaction.createdAt?.toISOString?.(),
            },
        ];
    }
    async loadGroupMembers(groupId) {
        const members = await this.memberRepository.find({ where: { groupId } });
        const memberById = new Map(members.map((member) => [member.id, member]));
        const memberByUserId = new Map(members.filter((member) => member.userId).map((member) => [member.userId, member]));
        return { members, memberById, memberByUserId };
    }
    assertSplitsSumToAmount(splits, amount) {
        const splitTotal = Object.values(splits).reduce((sum, share) => sum + share, 0);
        if (Math.abs(splitTotal - amount) > 0.01) {
            throw new common_1.BadRequestException('Split amounts must equal transaction amount');
        }
    }
    async persistSplits(manager, entryId, splits, memberById, memberByUserId) {
        const rows = Object.entries(splits).map(([memberRef, shareAmount]) => ({
            entryId,
            memberId: this.resolveGroupParticipantId(memberRef, memberById, memberByUserId),
            shareAmount: Number(shareAmount),
        }));
        return manager.save(entities_1.LedgerEntrySplit, rows);
    }
    resolveGroupParticipantId(memberRef, memberById, memberByUserId) {
        const member = memberById.get(memberRef) || memberByUserId.get(memberRef);
        if (!member) {
            throw new common_1.BadRequestException(`LedgerGroup participant ${memberRef} not found`);
        }
        return member.id;
    }
    getOutstandingBalance(aggregate, memberId) {
        return (aggregate.balanceSummary.participants.find((participant) => participant.participantId === memberId)?.outstandingBalance || 0);
    }
};
exports.GroupsService = GroupsService;
exports.GroupsService = GroupsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroup)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroupMember)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(4, (0, typeorm_1.InjectDataSource)()),
    __param(5, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        notifications_gateway_1.NotificationsGateway,
        transaction_collaboration_service_1.TransactionCollaborationService])
], GroupsService);
