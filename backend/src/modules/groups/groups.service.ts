import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Group,
  GroupMember,
  GroupMemberRole,
  GroupTransaction,
  SplitType,
} from '@database/entities';
import { CreateGroupDto, UpdateGroupDto, AddMemberDto } from './dto/group.dto';
import {
  CreateGroupTransactionDto,
  UpdateGroupTransactionDto,
  SettleUpDto,
} from './dto/group-transaction.dto';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { TransactionCollaborationService } from '../transactions/transaction-collaboration.service';

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group)
    private groupRepository: Repository<Group>,
    @InjectRepository(GroupMember)
    private memberRepository: Repository<GroupMember>,
    @InjectRepository(GroupTransaction)
    private transactionRepository: Repository<GroupTransaction>,
    @Optional() private notificationsGateway: NotificationsGateway,
    private readonly transactionCollaborationService: TransactionCollaborationService,
  ) {}

  // Helper method to safely broadcast events when WebSocket is enabled
  private async broadcastGroupEvent(groupId: string, event: string, data: any) {
    if (this.notificationsGateway) {
      await this.notificationsGateway.broadcastGroupEvent(groupId, event, data);
    }
  }

  async create(userId: string, createDto: CreateGroupDto) {
    const group = this.groupRepository.create({
      ...createDto,
      createdBy: userId,
    });

    const savedGroup = await this.groupRepository.save(group);

    // Add creator as admin
    await this.addMember(savedGroup.id, userId, {
      userId,
      role: 'admin',
    });

    return this.findOne(savedGroup.id, userId);
  }

  async findAll(userId: string, filters?: { search?: string; limit?: number; offset?: number }) {
    const queryBuilder = this.memberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.group', 'group')
      .where('member.userId = :userId', { userId })
      .andWhere('member.isActive = :isActive', { isActive: true })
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

  async findOne(id: string, userId: string) {
    const member = await this.memberRepository.findOne({
      where: { groupId: id, userId },
      relations: ['group'],
    });

    if (!member) {
      throw new NotFoundException('Group not found or you are not a member');
    }

    const group = await this.groupRepository.findOne({
      where: { id },
      relations: ['members', 'members.user'],
    });

    return group;
  }

  async update(id: string, userId: string, updateDto: UpdateGroupDto) {
    await this.checkAdminAccess(id, userId);

    const group = await this.groupRepository.findOne({ where: { id } });
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    Object.assign(group, updateDto);
    return this.groupRepository.save(group);
  }

  async remove(id: string, userId: string) {
    await this.checkAdminAccess(id, userId);

    const group = await this.groupRepository.findOne({ where: { id } });
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    group.isActive = false;
    return this.groupRepository.save(group);
  }

  async addMember(groupId: string, requestUserId: string, addMemberDto: AddMemberDto) {
    // Check if requester is admin (except when creating group)
    if (requestUserId !== addMemberDto.userId) {
      await this.checkAdminAccess(groupId, requestUserId);
    }

    // Check if user is already a member
    const existing = await this.memberRepository.findOne({
      where: { groupId, userId: addMemberDto.userId },
    });

    if (existing) {
      if (existing.isActive) {
        throw new BadRequestException('User is already a member');
      }
      // Reactivate if was previously removed
      existing.isActive = true;
      existing.role = (addMemberDto.role as GroupMemberRole) || GroupMemberRole.MEMBER;
      return this.memberRepository.save(existing);
    }

    const member = this.memberRepository.create({
      groupId,
      userId: addMemberDto.userId,
      role: (addMemberDto.role as GroupMemberRole) || GroupMemberRole.MEMBER,
    });

    const saved = await this.memberRepository.save(member);

    // Broadcast event to all group members
    await this.broadcastGroupEvent(groupId, 'member:joined', {
      member: saved,
      addedBy: requestUserId,
      timestamp: new Date().toISOString(),
    });

    return saved;
  }

  async removeMember(groupId: string, requestUserId: string, memberUserId: string) {
    await this.checkAdminAccess(groupId, requestUserId);

    const member = await this.memberRepository.findOne({
      where: { groupId, userId: memberUserId },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    member.isActive = false;
    const saved = await this.memberRepository.save(member);

    // Broadcast event to all group members
    await this.broadcastGroupEvent(groupId, 'member:left', {
      userId: memberUserId,
      removedBy: requestUserId,
      timestamp: new Date().toISOString(),
    });

    return saved;
  }

  async updateMemberRole(
    groupId: string,
    requestUserId: string,
    memberUserId: string,
    role: GroupMemberRole,
  ) {
    await this.checkAdminAccess(groupId, requestUserId);

    const member = await this.memberRepository.findOne({
      where: { groupId, userId: memberUserId },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    member.role = role;
    return this.memberRepository.save(member);
  }

  async getMembers(groupId: string, userId: string) {
    await this.checkMemberAccess(groupId, userId);

    return this.memberRepository.find({
      where: { groupId, isActive: true },
      relations: ['user'],
    });
  }

  async addTransaction(groupId: string, userId: string, createDto: CreateGroupTransactionDto) {
    await this.checkMemberAccess(groupId, userId);

    // Validate splits
    const splitTotal = Object.values(createDto.splits).reduce((sum, amount) => sum + amount, 0);
    if (Math.abs(splitTotal - createDto.amount) > 0.01) {
      throw new BadRequestException('Split amounts must equal transaction amount');
    }

    const transaction = this.transactionRepository.create({
      ...createDto,
      groupId,
      createdBy: userId,
    });

    const saved = await this.transactionRepository.save(transaction);

    await this.recalculateMemberBalances(groupId);

    // Broadcast event to all group members
    await this.broadcastGroupEvent(groupId, 'transaction:created', {
      transaction: saved,
      createdBy: userId,
      timestamp: new Date().toISOString(),
    });

    return saved;
  }

  async getTransactions(groupId: string, userId: string) {
    await this.checkMemberAccess(groupId, userId);

    return this.transactionRepository.find({
      where: { groupId, isDeleted: false },
      order: { date: 'DESC', createdAt: 'DESC' },
    });
  }

  async updateTransaction(
    groupId: string,
    transactionId: string,
    userId: string,
    updateDto: UpdateGroupTransactionDto,
  ) {
    await this.checkMemberAccess(groupId, userId);

    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, groupId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    Object.assign(transaction, { ...updateDto, updatedBy: userId });
    const updated = await this.transactionRepository.save(transaction);

    await this.recalculateMemberBalances(groupId);

    // Broadcast event to all group members
    await this.broadcastGroupEvent(groupId, 'transaction:updated', {
      transaction: updated,
      updatedBy: userId,
      timestamp: new Date().toISOString(),
    });

    return updated;
  }

  async deleteTransaction(groupId: string, transactionId: string, userId: string) {
    await this.checkMemberAccess(groupId, userId);

    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, groupId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    transaction.isDeleted = true;
    const result = await this.transactionRepository.save(transaction);

    await this.recalculateMemberBalances(groupId);

    // Broadcast event to all group members
    await this.broadcastGroupEvent(groupId, 'transaction:deleted', {
      transactionId: transaction.id,
      deletedBy: userId,
      timestamp: new Date().toISOString(),
    });

    return result;
  }

  async settleUp(groupId: string, userId: string, settleDto: SettleUpDto) {
    await this.checkMemberAccess(groupId, userId);

    // Create settlement transaction
    const settlement = this.transactionRepository.create({
      groupId,
      description: `Settlement: ${settleDto.fromUserId} → ${settleDto.toUserId}`,
      amount: settleDto.amount,
      date: settleDto.date || new Date(),
      paidBy: settleDto.toUserId,
      splitType: SplitType.CUSTOM,
      splits: {
        [settleDto.fromUserId]: settleDto.amount,
      },
      notes: settleDto.notes || 'Settlement payment',
      isSettlement: true,
      createdBy: userId,
    });

    const saved = await this.transactionRepository.save(settlement);
    await this.recalculateMemberBalances(groupId);

    // Broadcast event to all group members
    await this.broadcastGroupEvent(groupId, 'settlement:recorded', {
      settlement: saved,
      recordedBy: userId,
      timestamp: new Date().toISOString(),
    });

    return saved;
  }

  async getBalances(groupId: string, userId: string) {
    await this.checkMemberAccess(groupId, userId);

    const members = await this.memberRepository.find({
      where: { groupId, isActive: true },
      relations: ['user'],
    });
    const aggregate = await this.buildGroupLedger(groupId, members);

    return members.map((member) => ({
      userId: member.userId,
      memberId: member.id,
      name: this.getGroupMemberDisplayName(member),
      balance: this.getOutstandingBalance(aggregate, member.id),
      owes:
        this.getOutstandingBalance(aggregate, member.id) < 0
          ? Math.abs(this.getOutstandingBalance(aggregate, member.id))
          : 0,
      isOwed:
        this.getOutstandingBalance(aggregate, member.id) > 0
          ? this.getOutstandingBalance(aggregate, member.id)
          : 0,
    }));
  }

  async getSettlementSuggestions(groupId: string, userId: string) {
    await this.checkMemberAccess(groupId, userId);
    const members = await this.memberRepository.find({
      where: { groupId, isActive: true },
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

  private async checkMemberAccess(groupId: string, userId: string) {
    const member = await this.memberRepository.findOne({
      where: { groupId, userId, isActive: true },
    });

    if (!member) {
      throw new ForbiddenException('You are not a member of this group');
    }

    return member;
  }

  private async checkAdminAccess(groupId: string, userId: string) {
    const member = await this.checkMemberAccess(groupId, userId);

    if (member.role !== GroupMemberRole.ADMIN) {
      throw new ForbiddenException('Only group admins can perform this action');
    }

    return member;
  }

  async createWithExternalContact(
    userId: string,
    data: {
      name: string;
      description?: string;
      currency?: string;
      externalContact: {
        name: string;
        email?: string;
        phone?: string;
      };
      initialTransaction?: {
        description: string;
        amount: number;
        date: Date;
        paidBy: string;
        notes?: string;
        attachments?: string[];
      };
    },
  ) {
    // Create group
    const group = this.groupRepository.create({
      name: data.name,
      description: data.description,
      currency: data.currency || 'USD',
      createdBy: userId,
    });
    const savedGroup = await this.groupRepository.save(group);

    // Add user as admin
    await this.memberRepository.save({
      groupId: savedGroup.id,
      userId,
      role: GroupMemberRole.ADMIN,
      isActive: true,
    });

    // Add external contact as member
    const externalMember = await this.memberRepository.save({
      groupId: savedGroup.id,
      userId: null,
      isExternalContact: true,
      externalName: data.externalContact.name,
      externalEmail: data.externalContact.email,
      externalPhone: data.externalContact.phone,
      role: GroupMemberRole.MEMBER,
      isActive: true,
    });

    // Create initial transaction if provided
    if (data.initialTransaction) {
      const paidBy =
        data.initialTransaction.paidBy === 'external'
          ? externalMember.id
          : data.initialTransaction.paidBy;

      const transaction = this.transactionRepository.create({
        groupId: savedGroup.id,
        description: data.initialTransaction.description,
        amount: data.initialTransaction.amount,
        date: data.initialTransaction.date,
        currency: data.currency || 'USD',
        paidBy,
        splitType: SplitType.EQUAL,
        splits: {
          [userId]: data.initialTransaction.amount / 2,
          [externalMember.id]: data.initialTransaction.amount / 2,
        },
        notes: data.initialTransaction.notes,
        attachments: data.initialTransaction.attachments,
        createdBy: userId,
      });

      await this.transactionRepository.save(transaction);
      await this.recalculateMemberBalances(savedGroup.id);
    }

    return this.findOne(savedGroup.id, userId);
  }

  async getUnifiedBalances(userId: string) {
    // Get all groups where user is a member
    const memberships = await this.memberRepository.find({
      where: { userId, isActive: true },
      relations: ['group', 'group.members'],
    });

    const groupBalances = await Promise.all(
      memberships.map(async (membership) => {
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
      }),
    );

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

  private async recalculateMemberBalances(groupId: string) {
    const members = await this.memberRepository.find({
      where: { groupId, isActive: true },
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

  private async buildGroupLedger(groupId: string, members: GroupMember[]) {
    const transactions = await this.transactionRepository.find({
      where: { groupId, isDeleted: false },
      order: { date: 'ASC', createdAt: 'ASC' },
    });
    const memberById = new Map(members.map((member) => [member.id, member]));
    const memberByUserId = new Map(
      members.filter((member) => member.userId).map((member) => [member.userId, member]),
    );

    const ledgerParticipants = members.map((member) => ({
      id: member.id,
      kind: member.userId ? ('user' as const) : ('contact' as const),
      userId: member.userId || null,
      displayName: this.getGroupMemberDisplayName(member),
      isOwner: member.role === GroupMemberRole.ADMIN,
    }));

    const entries = transactions
      .filter((transaction) => !transaction.isSettlement)
      .map((transaction) => ({
        payerParticipantId: this.resolveGroupParticipantId(
          transaction.paidBy,
          memberById,
          memberByUserId,
        ),
        amount: Number(transaction.amount),
        owedAmounts: this.normalizeGroupSplits(
          transaction.splits || {},
          memberById,
          memberByUserId,
        ),
      }));

    const settlementRecords = transactions
      .filter((transaction) => transaction.isSettlement)
      .flatMap((transaction) =>
        this.mapGroupSettlementRecords(transaction, memberById, memberByUserId),
      );

    return this.transactionCollaborationService.summarizeLedger({
      participants: ledgerParticipants,
      entries,
      settlementRecords,
      currency: transactions[0]?.currency || null,
    });
  }

  private mapGroupSettlementRecords(
    transaction: GroupTransaction,
    memberById: Map<string, GroupMember>,
    memberByUserId: Map<string, GroupMember>,
  ) {
    const toParticipantId = this.resolveGroupParticipantId(
      transaction.paidBy,
      memberById,
      memberByUserId,
    );

    return Object.entries(transaction.splits || {}).map(([fromMemberRef, amount], index) => ({
      id: `${transaction.id}-settlement-${index + 1}`,
      fromParticipantId: this.resolveGroupParticipantId(fromMemberRef, memberById, memberByUserId),
      toParticipantId,
      amount: Number(amount),
      currency: transaction.currency || null,
      note: transaction.notes || null,
      recordedByUserId: transaction.createdBy || null,
      recordedAt: transaction.date?.toISOString?.() || transaction.createdAt?.toISOString?.(),
    }));
  }

  private normalizeGroupSplits(
    splits: Record<string, number>,
    memberById: Map<string, GroupMember>,
    memberByUserId: Map<string, GroupMember>,
  ) {
    return Object.entries(splits).reduce<Record<string, number>>(
      (accumulator, [memberRef, amount]) => {
        const participantId = this.resolveGroupParticipantId(memberRef, memberById, memberByUserId);
        accumulator[participantId] = Number(amount);
        return accumulator;
      },
      {},
    );
  }

  private resolveGroupParticipantId(
    memberRef: string,
    memberById: Map<string, GroupMember>,
    memberByUserId: Map<string, GroupMember>,
  ) {
    const member = memberById.get(memberRef) || memberByUserId.get(memberRef);
    if (!member) {
      throw new BadRequestException(`Group participant ${memberRef} not found`);
    }

    return member.id;
  }

  private getOutstandingBalance(
    aggregate: Awaited<ReturnType<GroupsService['buildGroupLedger']>>,
    memberId: string,
  ) {
    return (
      aggregate.balanceSummary.participants.find(
        (participant) => participant.participantId === memberId,
      )?.outstandingBalance || 0
    );
  }

  private getGroupMemberDisplayName(member: GroupMember) {
    if (member.isExternalContact) {
      return member.externalName || member.externalEmail || member.externalPhone || member.id;
    }

    if (member.user) {
      return `${member.user.firstName} ${member.user.lastName}`.trim();
    }

    return member.userId || member.id;
  }
}
