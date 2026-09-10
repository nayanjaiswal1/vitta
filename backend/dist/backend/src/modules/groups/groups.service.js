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
let GroupsService = class GroupsService {
    constructor(groupRepository, memberRepository, transactionRepository, notificationsGateway, transactionCollaborationService) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.transactionRepository = transactionRepository;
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
        const DEFAULT_LIMIT = 50;
        const MAX_LIMIT = 1000;
        queryBuilder
            .take(Math.min(filters?.limit || DEFAULT_LIMIT, MAX_LIMIT))
            .skip(filters?.offset || 0);
        const memberships = await queryBuilder.getMany();
        return memberships.map((m) => m.group);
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
            relations: ['user'],
        });
    }
    async addTransaction(groupId, userId, createDto) {
        await this.checkMemberAccess(groupId, userId);
        const splitTotal = Object.values(createDto.splits).reduce((sum, amount) => sum + amount, 0);
        if (Math.abs(splitTotal - createDto.amount) > 0.01) {
            throw new common_1.BadRequestException('Split amounts must equal transaction amount');
        }
        const transaction = this.transactionRepository.create({
            groupId,
            description: createDto.description,
            amount: createDto.amount,
            date: createDto.date || new Date(),
            paidByMemberId: createDto.paidBy || userId,
            kind: createDto.kind || entities_1.LedgerEntryKind.EXPENSE,
            splitType: createDto.splitType || entities_1.LedgerSplitType.EQUAL,
            currency: createDto.currency || 'USD',
            createdByUserId: userId,
        });
        const saved = await this.transactionRepository.save(transaction);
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
        const transaction = await this.transactionRepository.findOne({
            where: { id: transactionId, groupId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        Object.assign(transaction, { ...updateDto, updatedByUserId: userId });
        const updated = await this.transactionRepository.save(transaction);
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
        const settlement = this.transactionRepository.create({
            groupId,
            description: `Settlement: ${settleDto.fromUserId} → ${settleDto.toUserId}`,
            amount: settleDto.amount,
            date: settleDto.date || new Date(),
            paidByMemberId: toMember.id,
            splitType: entities_1.LedgerSplitType.EXACT,
            kind: entities_1.LedgerEntryKind.SETTLEMENT,
            currency: 'USD',
            notes: settleDto.notes || 'Settlement payment',
            settlementForEntryId: null,
            createdByUserId: userId,
        });
        const saved = await this.transactionRepository.save(settlement);
        await this.recalculateMemberBalances(groupId);
        await this.broadcastGroupEvent(groupId, 'settlement:recorded', {
            settlement: saved,
            recordedBy: userId,
            timestamp: new Date().toISOString(),
        });
        return saved;
    }
    async getBalances(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        const members = await this.memberRepository.find({
            relations: ['user'],
        });
        const aggregate = await this.buildGroupLedger(groupId, members);
        return members.map((member) => ({
            userId: member.userId,
            memberId: member.id,
            name: this.getGroupMemberDisplayName(member),
            balance: this.getOutstandingBalance(aggregate, member.id),
            owes: this.getOutstandingBalance(aggregate, member.id) < 0
                ? Math.abs(this.getOutstandingBalance(aggregate, member.id))
                : 0,
            isOwed: this.getOutstandingBalance(aggregate, member.id) > 0
                ? this.getOutstandingBalance(aggregate, member.id)
                : 0,
        }));
    }
    async getSettlementSuggestions(groupId, userId) {
        await this.checkMemberAccess(groupId, userId);
        const members = await this.memberRepository.find({
            relations: ['user'],
        });
        const aggregate = await this.buildGroupLedger(groupId, members);
        return aggregate.settlementSuggestions.map((suggestion) => {
            const fromMember = members.find((member) => member.id === suggestion.fromParticipantId);
            const toMember = members.find((member) => member.id === suggestion.toParticipantId);
            return {
                from: fromMember?.userId || fromMember?.id || suggestion.fromParticipantId,
                fromId: fromMember?.id || suggestion.fromParticipantId,
                fromName: fromMember
                    ? this.getGroupMemberDisplayName(fromMember)
                    : suggestion.fromParticipantId,
                to: toMember?.userId || toMember?.id || suggestion.toParticipantId,
                toId: toMember?.id || suggestion.toParticipantId,
                toName: toMember ? this.getGroupMemberDisplayName(toMember) : suggestion.toParticipantId,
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
            const transaction = this.transactionRepository.create({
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
            await this.transactionRepository.save(transaction);
            await this.recalculateMemberBalances(savedGroup.id);
        }
        return this.findOne(savedGroup.id, userId);
    }
    async getUnifiedBalances(userId) {
        const memberships = await this.memberRepository.find({
            relations: ['group', 'group.members'],
        });
        const groupBalances = await Promise.all(memberships.map(async (membership) => {
            const balances = await this.getBalances(membership.groupId, userId);
            const userBalance = balances.find((b) => b.userId === userId);
            return {
                groupId: membership.group.id,
                groupName: membership.group.name,
                balance: userBalance?.balance || 0,
                owes: userBalance?.owes || 0,
                isOwed: userBalance?.isOwed || 0,
                memberCount: membership.group.members.filter((m) => m.isActive).length,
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
            order: { date: 'ASC', createdAt: 'ASC' },
        });
        const memberById = new Map(members.map((member) => [member.id, member]));
        const memberByUserId = new Map(members.filter((member) => member.userId).map((member) => [member.userId, member]));
        const ledgerParticipants = members.map((member) => ({
            id: member.id,
            kind: member.userId ? 'user' : 'contact',
            userId: member.userId || null,
            displayName: this.getGroupMemberDisplayName(member),
            isOwner: member.role === entities_1.LedgerMemberRole.ADMIN,
        }));
        const entries = transactions
            .filter((transaction) => transaction.settlementForEntryId === null)
            .map((transaction) => ({
            payerParticipantId: transaction.paidByMemberId,
            amount: Number(transaction.amount),
            owedAmounts: this.normalizeGroupSplits({}, memberById, memberByUserId),
        }));
        const settlementRecords = transactions
            .filter((transaction) => transaction.settlementForEntryId !== null)
            .flatMap((transaction) => this.mapGroupSettlementRecords(transaction, memberById, memberByUserId));
        return this.transactionCollaborationService.summarizeLedger({
            participants: ledgerParticipants,
            entries,
            settlementRecords,
            currency: transactions[0]?.currency || null,
        });
    }
    mapGroupSettlementRecords(transaction, _memberById, _memberByUserId) {
        return [
            {
                id: `${transaction.id}-settlement-1`,
                fromParticipantId: transaction.paidByMemberId,
                toParticipantId: transaction.settlementForEntryId || transaction.paidByMemberId,
                amount: Number(transaction.amount),
                currency: transaction.currency || null,
                note: transaction.notes || null,
                recordedByUserId: transaction.createdByUserId || null,
                recordedAt: transaction.date?.toISOString?.() || transaction.createdAt?.toISOString?.(),
            },
        ];
    }
    normalizeGroupSplits(splits, memberById, memberByUserId) {
        return Object.entries(splits).reduce((accumulator, [memberRef, amount]) => {
            const participantId = this.resolveGroupParticipantId(memberRef, memberById, memberByUserId);
            accumulator[participantId] = Number(amount);
            return accumulator;
        }, {});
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
    getGroupMemberDisplayName(member) {
        if (member.displayName) {
            return member.displayName;
        }
        if (member.user) {
            return `${member.user.firstName} ${member.user.lastName}`.trim();
        }
        return member.externalEmail || member.externalPhone || member.userId || member.id;
    }
};
exports.GroupsService = GroupsService;
exports.GroupsService = GroupsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroup)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroupMember)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __param(3, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        notifications_gateway_1.NotificationsGateway,
        transaction_collaboration_service_1.TransactionCollaborationService])
], GroupsService);
//# sourceMappingURL=groups.service.js.map