import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import {
  LedgerGroup,
  LedgerGroupMember,
  LedgerEntry,
  LedgerEntrySplit,
  LedgerSplitLineItem,
  LedgerMemberRole,
  LedgerSplitType,
  LedgerEntryKind,
  LedgerGroupType,
  Transaction,
  TransactionLineItem,
  TransactionType,
} from '@database/entities';
import { CreateGroupDto, UpdateGroupDto, AddMemberDto } from './dto/group.dto';
import {
  CreateGroupTransactionDto,
  UpdateGroupTransactionDto,
  SettleUpDto,
} from './dto/group-transaction.dto';
import { SplitTransactionDto, SplitParticipantDto } from './dto/split-transaction.dto';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { TransactionCollaborationService } from '../transactions/transaction-collaboration.service';
import { assertGroupNotSplitwiseSynced } from '@common/utils/assert-group-not-splitwise-synced.util';
import { applyOffsetPagination } from '@common/utils/pagination';

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(LedgerGroup)
    private groupRepository: Repository<LedgerGroup>,
    @InjectRepository(LedgerGroupMember)
    private memberRepository: Repository<LedgerGroupMember>,
    @InjectRepository(LedgerEntry)
    private transactionRepository: Repository<LedgerEntry>,
    @InjectRepository(Transaction)
    private sourceTransactionRepository: Repository<Transaction>,
    @InjectDataSource()
    private dataSource: DataSource,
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
      type: LedgerGroupType.GROUP,
      ownerUserId: userId,
    });

    const savedGroup = await this.groupRepository.save(group);

    // Add creator as admin
    await this.addMember(savedGroup.id, userId, {
      userId,
      role: 'admin',
    });

    return this.findOne(savedGroup.id, userId);
  }

  async findAll(
    userId: string,
    filters?: { search?: string; limit?: number; offset?: number; sortByRecent?: boolean },
  ) {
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

    applyOffsetPagination(queryBuilder, { limit: filters?.limit, offset: filters?.offset });

    const memberships = await queryBuilder.getMany();
    const groups = memberships.map((m) => m.group);

    if (filters?.sortByRecent && groups.length > 0) {
      await this.sortGroupsByRecentUse(groups);
    }

    return groups;
  }

  /** Mutates `groups` in place: most-recently-used-in-an-expense first, unused groups last. */
  private async sortGroupsByRecentUse(groups: LedgerGroup[]) {
    const lastUsedRows = await this.transactionRepository
      .createQueryBuilder('entry')
      .select('entry.groupId', 'groupId')
      .addSelect('MAX(entry.date)', 'lastUsed')
      .where('entry.groupId IN (:...ids)', { ids: groups.map((g) => g.id) })
      .groupBy('entry.groupId')
      .getRawMany<{ groupId: string; lastUsed: string }>();
    const lastUsedByGroup = new Map(lastUsedRows.map((r) => [r.groupId, r.lastUsed]));

    groups.sort((a, b) => {
      const aDate = lastUsedByGroup.get(a.id);
      const bDate = lastUsedByGroup.get(b.id);
      if (!aDate && !bDate) return 0;
      if (!aDate) return 1;
      if (!bDate) return -1;
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });
  }

  /**
   * Same as findAll but with each group's members loaded — used by the MCP context_list
   * tool, which needs member ids in the same call so an agent can resolve a paidBy/split
   * target without a follow-up round trip. Not used by the plain REST listing, which stays
   * lightweight since most callers only need member details for one selected group.
   */
  async findAllWithMembers(
    userId: string,
    filters?: { search?: string; limit?: number; sortByRecent?: boolean },
  ) {
    const groups = await this.findAll(userId, filters);
    if (groups.length === 0) return [];

    const loaded = await this.groupRepository.find({
      where: { id: In(groups.map((g) => g.id)) },
      relations: ['members', 'members.user'],
    });
    // Keep findAll's order (e.g. most recently used first).
    const byId = new Map(loaded.map((g) => [g.id, g]));
    return groups.map((g) => byId.get(g.id)).filter((g): g is LedgerGroup => !!g);
  }

  async findOne(id: string, userId: string) {
    const member = await this.memberRepository.findOne({
      where: { groupId: id, userId },
      relations: ['group'],
    });

    if (!member) {
      throw new NotFoundException('LedgerGroup not found or you are not a member');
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
      throw new NotFoundException('LedgerGroup not found');
    }
    assertGroupNotSplitwiseSynced(group);

    Object.assign(group, updateDto);
    return this.groupRepository.save(group);
  }

  async remove(id: string, userId: string) {
    await this.checkAdminAccess(id, userId);

    const group = await this.groupRepository.findOne({ where: { id } });
    if (!group) {
      throw new NotFoundException('LedgerGroup not found');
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
      existing.role = (addMemberDto.role as LedgerMemberRole) || LedgerMemberRole.MEMBER;
      return this.memberRepository.save(existing);
    }

    const member = this.memberRepository.create({
      groupId,
      userId: addMemberDto.userId,
      role: (addMemberDto.role as LedgerMemberRole) || LedgerMemberRole.MEMBER,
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
    role: LedgerMemberRole,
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
      where: { groupId },
      relations: ['user'],
    });
  }

  async addTransaction(groupId: string, userId: string, createDto: CreateGroupTransactionDto) {
    await this.checkMemberAccess(groupId, userId);
    await this.assertGroupEditable(groupId);

    this.assertSplitsSumToAmount(createDto.splits, createDto.amount);

    const { memberById, memberByUserId } = await this.loadGroupMembers(groupId);
    const paidByMemberId = this.resolveGroupParticipantId(
      createDto.paidBy || userId,
      memberById,
      memberByUserId,
    );

    const saved = await this.dataSource.transaction(async (manager) => {
      const transaction = manager.create(LedgerEntry, {
        groupId,
        description: createDto.description,
        amount: createDto.amount,
        date: createDto.date || new Date(),
        paidByMemberId,
        kind: LedgerEntryKind.EXPENSE,
        splitType: createDto.splitType || LedgerSplitType.EQUAL,
        currency: (createDto as any).currency || 'USD',
        categoryId: createDto.categoryId || null,
        notes: createDto.notes || null,
        createdByUserId: userId,
      } as any);

      const savedEntry = await manager.save(LedgerEntry, transaction);
      await this.persistSplits(
        manager,
        savedEntry.id,
        createDto.splits,
        memberById,
        memberByUserId,
      );
      return savedEntry;
    });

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
      where: { groupId },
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
    await this.assertGroupEditable(groupId);

    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, groupId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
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
      const savedEntry = await manager.save(LedgerEntry, transaction);

      if (updateDto.splits) {
        await manager.delete(LedgerEntrySplit, { entryId: savedEntry.id });
        await this.persistSplits(
          manager,
          savedEntry.id,
          updateDto.splits,
          memberById,
          memberByUserId,
        );
      }

      return savedEntry;
    });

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
    await this.assertGroupEditable(groupId);

    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, groupId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    await this.transactionRepository.softDelete(transaction.id);
    const result = transaction;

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
    await this.assertGroupEditable(groupId);

    // The caller being a member says nothing about the two parties they name, so both
    // have to be checked before we write a settlement between them.
    const [fromMember, toMember] = await Promise.all([
      this.memberRepository.findOne({ where: { groupId, userId: settleDto.fromUserId } }),
      this.memberRepository.findOne({ where: { groupId, userId: settleDto.toUserId } }),
    ]);

    if (!fromMember || !toMember) {
      throw new BadRequestException(
        `Both parties must be members of this group (${!fromMember ? 'payer' : 'payee'} is not)`,
      );
    }

    if (settleDto.fromUserId === settleDto.toUserId) {
      throw new BadRequestException('Cannot settle up with yourself');
    }

    const group = await this.groupRepository.findOneOrFail({ where: { id: groupId } });
    const saved = await this.dataSource.transaction((manager) =>
      this.saveSettlement(manager, {
        groupId,
        description: `Settlement: ${fromMember.displayLabel} → ${toMember.displayLabel}`,
        amount: settleDto.amount,
        date: settleDto.date ? new Date(settleDto.date) : new Date(),
        currency: group.currency,
        fromMemberId: fromMember.id,
        toMemberId: toMember.id,
        notes: settleDto.notes || 'Settlement payment',
        userId,
      }),
    );

    await this.recalculateMemberBalances(groupId);

    // Broadcast event to all group members
    await this.broadcastGroupEvent(groupId, 'settlement:recorded', {
      settlement: saved,
      recordedBy: userId,
      timestamp: new Date().toISOString(),
    });

    return saved;
  }

  /** One settlement entry: `fromMemberId` paid `toMemberId` (optionally via a bank transaction). */
  private async saveSettlement(
    manager: EntityManager,
    s: {
      groupId: string;
      description: string;
      amount: number;
      date: Date;
      currency: string;
      fromMemberId: string;
      toMemberId: string;
      notes?: string | null;
      userId: string;
      transactionId?: string;
    },
  ) {
    const savedEntry = await manager.save(
      LedgerEntry,
      manager.create(LedgerEntry, {
        groupId: s.groupId,
        description: s.description,
        amount: s.amount,
        date: s.date,
        // The payee is recorded as payer of the settlement (they received the money).
        paidByMemberId: s.toMemberId,
        splitType: LedgerSplitType.EXACT,
        kind: LedgerEntryKind.SETTLEMENT,
        currency: s.currency,
        notes: s.notes ?? null,
        transactionId: s.transactionId ?? null,
        createdByUserId: s.userId,
      }),
    );
    // The split records the payer's debt being paid off.
    await manager.save(LedgerEntrySplit, {
      entryId: savedEntry.id,
      memberId: s.fromMemberId,
      shareAmount: s.amount,
    });
    return savedEntry;
  }

  async getBalances(groupId: string, userId: string) {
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

  async getSettlementSuggestions(groupId: string, userId: string) {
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

  private async checkMemberAccess(groupId: string, userId: string) {
    const member = await this.memberRepository.findOne({
      where: { groupId, userId },
    });

    if (!member) {
      throw new ForbiddenException('You are not a member of this group');
    }

    return member;
  }

  /** Loads just enough of the group to enforce the Splitwise-synced read-only rule before a write. */
  private async assertGroupEditable(groupId: string): Promise<void> {
    const group = await this.groupRepository.findOne({
      where: { id: groupId },
      select: ['id', 'splitwiseId'],
    });
    if (!group) {
      throw new NotFoundException('LedgerGroup not found');
    }
    assertGroupNotSplitwiseSynced(group);
  }

  private async checkAdminAccess(groupId: string, userId: string) {
    const member = await this.checkMemberAccess(groupId, userId);

    if (member.role !== LedgerMemberRole.ADMIN) {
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
      ownerUserId: userId,
      type: 'one_to_one' as any,
    });
    const savedGroup = await this.groupRepository.save(group);

    // Add user as admin
    await this.memberRepository.save({
      groupId: savedGroup.id,
      userId,
      role: LedgerMemberRole.ADMIN,
    } as any);

    // Add external contact as member (displayName covers external name)
    const externalMember = await this.memberRepository.save({
      groupId: savedGroup.id,
      userId: null,
      displayName: data.externalContact.name,
      externalEmail: data.externalContact.email,
      externalPhone: data.externalContact.phone,
      role: LedgerMemberRole.MEMBER,
    } as any);

    // Create initial transaction if provided
    if (data.initialTransaction) {
      const paidByMemberId =
        data.initialTransaction.paidBy === 'external'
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
        const transaction = manager.create(LedgerEntry, {
          groupId: savedGroup.id,
          description: data.initialTransaction!.description,
          amount: data.initialTransaction!.amount,
          date: data.initialTransaction!.date,
          currency: data.currency || 'USD',
          paidByMemberId,
          splitType: LedgerSplitType.EQUAL,
          kind: LedgerEntryKind.EXPENSE,
          notes: data.initialTransaction!.notes,
          createdByUserId: userId,
        } as any);

        const savedEntry = await manager.save(LedgerEntry, transaction);
        await this.persistSplits(manager, savedEntry.id, equalSplits, memberById, memberByUserId);
      });

      await this.recalculateMemberBalances(savedGroup.id);
    }

    return this.findOne(savedGroup.id, userId);
  }

  /**
   * Split a transaction (whole-amount or itemized) with a group or one-to-one participant,
   * creating that group on the fly if `newGroup` is given. This is what backs the inline
   * "Split" action on the transaction detail page — it replaces the old
   * convertToGroupExpense/convertToLendBorrow redirects.
   */
  async splitTransaction(userId: string, transactionId: string, dto: SplitTransactionDto) {
    const transaction = await this.sourceTransactionRepository.findOne({
      where: { id: transactionId, userId },
      relations: ['lineItems'],
    });
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }
    if (transaction.ledgerEntryId) {
      throw new BadRequestException('Transaction is already split');
    }
    return this.recordEntry(userId, dto, {
      description: transaction.description,
      amount: Number(transaction.amount),
      currency: transaction.currency,
      date: transaction.date,
      categoryId: transaction.categoryId,
      lineItems: transaction.lineItems,
      transactionId: transaction.id,
      settlement: transaction.type === TransactionType.SETTLEMENT,
    });
  }

  /**
   * An expense someone else paid, with no bank transaction of mine — e.g. a friend's card buying
   * something for me. My later payments to them settle it.
   */
  addEntry(
    userId: string,
    dto: SplitTransactionDto,
    source: { description: string; amount: number; currency: string; date: Date },
  ) {
    return this.recordEntry(userId, dto, { ...source, categoryId: null, lineItems: [] });
  }

  private async recordEntry(
    userId: string,
    dto: SplitTransactionDto,
    source: {
      description: string;
      amount: number;
      currency: string;
      date: Date;
      categoryId: string | null;
      lineItems: TransactionLineItem[];
      transactionId?: string;
      /** A settlement bank row: money paid to (positive) or received from (negative) a person. */
      settlement?: boolean;
    },
  ) {
    if (!dto.groupId === !dto.newGroup) {
      throw new BadRequestException('Provide exactly one of groupId or newGroup');
    }

    // One DB transaction, so a failure never leaves a half-created group behind.
    const saved = await this.dataSource.transaction(async (manager) => {
      const { group, memberById, memberByUserId } = dto.groupId
        ? await this.loadExistingGroupForSplit(dto.groupId, userId)
        : await this.createGroupForSplit(manager, userId, dto.newGroup!);
      assertGroupNotSplitwiseSynced(group);
      const resolve = (ref: string) =>
        this.resolveGroupParticipantId(ref, memberById, memberByUserId);

      if (source.settlement) {
        if (!dto.withMemberId) {
          throw new BadRequestException('A settlement needs the person it was paid to or from');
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
        await manager.update(
          Transaction,
          { id: source.transactionId },
          { ledgerEntryId: savedEntry.id },
        );
        return savedEntry;
      }

      const paidByMemberId = resolve(dto.paidByMemberId || userId);

      const amount = source.amount;
      let splits: Record<string, number>;
      let allocationRows: { memberId: string; lineItemId: string; shareAmount: number }[] = [];

      if (dto.splitType === LedgerSplitType.ITEMIZED) {
        const result = this.computeItemizedSplit(
          source.lineItems,
          dto.allocations,
          memberById,
          memberByUserId,
        );
        splits = result.splits;
        allocationRows = result.allocationRows;
      } else {
        if (!dto.splits) {
          throw new BadRequestException('splits is required for non-itemized split types');
        }
        splits = dto.splits;
      }
      this.assertSplitsSumToAmount(splits, amount);

      const savedEntry = await manager.save(
        LedgerEntry,
        manager.create(LedgerEntry, {
          groupId: group.id,
          description: source.description,
          amount,
          currency: source.currency,
          date: source.date,
          paidByMemberId,
          kind: LedgerEntryKind.EXPENSE,
          splitType: dto.splitType,
          categoryId: dto.categoryId || source.categoryId || null,
          transactionId: source.transactionId ?? null,
          createdByUserId: userId,
        }),
      );

      const savedSplits = await this.persistSplits(
        manager,
        savedEntry.id,
        splits,
        memberById,
        memberByUserId,
      );

      if (allocationRows.length > 0) {
        const splitIdByMember = new Map(savedSplits.map((s) => [s.memberId, s.id]));
        const lineItemRows = allocationRows.map((row) => ({
          splitId: splitIdByMember.get(row.memberId)!,
          lineItemId: row.lineItemId,
          shareAmount: row.shareAmount,
        }));
        await manager.save(LedgerSplitLineItem, lineItemRows);
      }

      if (source.transactionId) {
        await manager.update(
          Transaction,
          { id: source.transactionId },
          { ledgerEntryId: savedEntry.id },
        );
      }
      return savedEntry;
    });

    await this.recalculateMemberBalances(saved.groupId);

    return saved;
  }

  /** Undoes splitTransaction: soft-deletes the ledger entry and unlinks the transaction. */
  async deleteSplit(userId: string, transactionId: string) {
    const transaction = await this.sourceTransactionRepository.findOne({
      where: { id: transactionId, userId },
    });
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }
    if (!transaction.ledgerEntryId) {
      throw new BadRequestException('Transaction is not split');
    }

    const entry = await this.transactionRepository.findOne({
      where: { id: transaction.ledgerEntryId },
    });
    if (!entry) {
      throw new NotFoundException('Split record not found');
    }
    await this.assertGroupEditable(entry.groupId);

    await this.dataSource.transaction(async (manager) => {
      const existingSplits = await manager.find(LedgerEntrySplit, { where: { entryId: entry.id } });
      if (existingSplits.length > 0) {
        await manager.delete(LedgerSplitLineItem, {
          splitId: In(existingSplits.map((s) => s.id)),
        });
      }
      await manager.delete(LedgerEntrySplit, { entryId: entry.id });
      await manager.softDelete(LedgerEntry, entry.id);
      await manager.update(Transaction, { id: transaction.id }, { ledgerEntryId: null });
    });

    await this.recalculateMemberBalances(entry.groupId);

    return { success: true };
  }

  private async loadExistingGroupForSplit(groupId: string, userId: string) {
    await this.checkMemberAccess(groupId, userId);
    const group = await this.groupRepository.findOne({ where: { id: groupId } });
    if (!group) {
      throw new NotFoundException('LedgerGroup not found');
    }
    const { memberById, memberByUserId } = await this.loadGroupMembers(groupId);
    return { group, memberById, memberByUserId };
  }

  private async createGroupForSplit(
    manager: EntityManager,
    userId: string,
    newGroup: { name: string; type?: LedgerGroupType; participants: SplitParticipantDto[] },
  ) {
    const otherParticipants = newGroup.participants.filter((p) => p.userId !== userId);
    const type =
      newGroup.type ||
      (otherParticipants.length === 1 ? LedgerGroupType.ONE_TO_ONE : LedgerGroupType.GROUP);

    const group = manager.create(LedgerGroup, {
      name: newGroup.name,
      type,
      ownerUserId: userId,
      participantCount: otherParticipants.length + 1,
    });
    const savedGroup = await manager.save(group);

    const savedSelf = await manager.save(
      manager.create(LedgerGroupMember, {
        groupId: savedGroup.id,
        userId,
        role: LedgerMemberRole.ADMIN,
      }),
    );

    const savedOthers = await manager.save(
      manager.create(
        LedgerGroupMember,
        otherParticipants.map((participant) => ({
          groupId: savedGroup.id,
          userId: participant.userId || null,
          displayName: participant.displayName || null,
          externalEmail: participant.email || null,
          externalPhone: participant.phone || null,
          role: LedgerMemberRole.MEMBER,
        })),
      ),
    );

    const members = [savedSelf, ...savedOthers];
    const memberById = new Map(members.map((member) => [member.id, member]));
    const memberByUserId = new Map(
      members.filter((member) => member.userId).map((member) => [member.userId as string, member]),
    );

    // The caller doesn't know new members' ids yet (they're created in this same call), so also
    // alias each by its position in newGroup.participants — the frontend references them as
    // "new:<index>" in paidByMemberId/splits/allocations instead of a real id.
    otherParticipants.forEach((_, index) => memberById.set(`new:${index}`, savedOthers[index]));

    return { group: savedGroup, memberById, memberByUserId };
  }

  /** Splits each allocated line item's amount across its assigned members (even, unless `amounts` overrides). */
  private computeItemizedSplit(
    lineItems: TransactionLineItem[],
    allocations: SplitTransactionDto['allocations'],
    memberById: Map<string, LedgerGroupMember>,
    memberByUserId: Map<string, LedgerGroupMember>,
  ) {
    if (!allocations?.length) {
      throw new BadRequestException('Itemized split requires allocations');
    }

    const lineItemById = new Map(lineItems.map((item) => [item.id, item]));
    const totalsByMember = new Map<string, number>();
    const allocationRows: { memberId: string; lineItemId: string; shareAmount: number }[] = [];

    for (const allocation of allocations) {
      const lineItem = lineItemById.get(allocation.lineItemId);
      if (!lineItem) {
        throw new BadRequestException(
          `Line item ${allocation.lineItemId} does not belong to this transaction`,
        );
      }

      const memberIds = allocation.memberIds.map((ref) =>
        this.resolveGroupParticipantId(ref, memberById, memberByUserId),
      );

      const perMember = allocation.amounts
        ? this.resolveAmountOverrides(
            allocation.amounts,
            memberById,
            memberByUserId,
            Number(lineItem.amount),
          )
        : this.splitEqually(Number(lineItem.amount), memberIds);

      for (const [memberId, shareAmount] of Object.entries(perMember)) {
        allocationRows.push({ memberId, lineItemId: lineItem.id, shareAmount });
        totalsByMember.set(memberId, (totalsByMember.get(memberId) || 0) + shareAmount);
      }
    }

    const allocatedIds = new Set(allocations.map((a) => a.lineItemId));
    const unallocated = lineItems.filter((item) => !allocatedIds.has(item.id));
    if (unallocated.length > 0) {
      throw new BadRequestException(
        `Every line item must be allocated before splitting. Missing: ${unallocated.map((i) => i.description).join(', ')}`,
      );
    }

    const splits = Object.fromEntries(
      Array.from(totalsByMember.entries()).map(([memberId, total]) => [
        memberId,
        Math.round(total * 100) / 100,
      ]),
    );

    return { splits, allocationRows };
  }

  private resolveAmountOverrides(
    amounts: Record<string, number>,
    memberById: Map<string, LedgerGroupMember>,
    memberByUserId: Map<string, LedgerGroupMember>,
    expectedTotal: number,
  ) {
    const resolved = Object.fromEntries(
      Object.entries(amounts).map(([memberRef, shareAmount]) => [
        this.resolveGroupParticipantId(memberRef, memberById, memberByUserId),
        Number(shareAmount),
      ]),
    );
    this.assertSplitsSumToAmount(resolved, expectedTotal);
    return resolved;
  }

  /** Even split of `amount` across `memberIds`, with the rounding remainder on the first member. */
  private splitEqually(amount: number, memberIds: string[]): Record<string, number> {
    const base = Math.floor((amount / memberIds.length) * 100) / 100;
    const remainder = Math.round((amount - base * memberIds.length) * 100) / 100;
    return Object.fromEntries(
      memberIds.map((memberId, index) => [memberId, index === 0 ? base + remainder : base]),
    );
  }

  async getUnifiedBalances(userId: string) {
    // Get all groups where user is a member
    const memberships = await this.memberRepository.find({
      where: { userId, isActive: true },
      relations: ['group', 'group.members'],
    });

    // Membership already proves access and carries the group's members, so skip the
    // per-group access check + member refetch that getBalances() would repeat.
    const groupBalances = await Promise.all(
      memberships.map(async (membership) => {
        const members = membership.group.members as unknown as LedgerGroupMember[];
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

  /**
   * Public so external sync integrations (e.g. SplitwiseSyncService) can reuse the same
   * balance-recomputation logic after writing entries directly, instead of re-implementing
   * the debt-simplification math.
   */
  async recalculateMemberBalances(groupId: string) {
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

  private async buildGroupLedger(groupId: string, members: LedgerGroupMember[]) {
    const transactions = await this.transactionRepository.find({
      where: { groupId },
      relations: ['splits'],
      order: { date: 'ASC', createdAt: 'ASC' },
    });

    const ledgerParticipants = members.map((member) => ({
      id: member.id,
      kind: member.userId ? ('user' as const) : ('contact' as const),
      userId: member.userId || null,
      displayName: member.displayLabel,
      isOwner: member.role === LedgerMemberRole.ADMIN,
    }));

    const entries = transactions
      .filter((transaction) => transaction.kind !== LedgerEntryKind.SETTLEMENT)
      .map((transaction) => ({
        payerParticipantId: transaction.paidByMemberId,
        amount: Number(transaction.amount),
        owedAmounts: Object.fromEntries(
          (transaction.splits || []).map((split) => [split.memberId, Number(split.shareAmount)]),
        ),
      }));

    const settlementRecords = transactions
      .filter((transaction) => transaction.kind === LedgerEntryKind.SETTLEMENT)
      .flatMap((transaction) => this.mapGroupSettlementRecords(transaction));

    return this.transactionCollaborationService.summarizeLedger({
      participants: ledgerParticipants,
      entries,
      settlementRecords,
      currency: transactions[0]?.currency || null,
    });
  }

  private mapGroupSettlementRecords(transaction: LedgerEntry) {
    // The payee is recorded as paidByMemberId; the payer is whoever the split names.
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

  private async loadGroupMembers(groupId: string) {
    const members = await this.memberRepository.find({ where: { groupId } });
    const memberById = new Map(members.map((member) => [member.id, member]));
    const memberByUserId = new Map(
      members.filter((member) => member.userId).map((member) => [member.userId as string, member]),
    );
    return { members, memberById, memberByUserId };
  }

  private assertSplitsSumToAmount(splits: Record<string, number>, amount: number) {
    const splitTotal = Object.values(splits).reduce((sum, share) => sum + share, 0);
    if (Math.abs(splitTotal - amount) > 0.01) {
      throw new BadRequestException('Split amounts must equal transaction amount');
    }
  }

  /** Resolves each split key (a memberId or userId) to its member row and persists one LedgerEntrySplit per entry. */
  private async persistSplits(
    manager: EntityManager,
    entryId: string,
    splits: Record<string, number>,
    memberById: Map<string, LedgerGroupMember>,
    memberByUserId: Map<string, LedgerGroupMember>,
  ) {
    const rows = Object.entries(splits).map(([memberRef, shareAmount]) => ({
      entryId,
      memberId: this.resolveGroupParticipantId(memberRef, memberById, memberByUserId),
      shareAmount: Number(shareAmount),
    }));
    return manager.save(LedgerEntrySplit, rows);
  }

  private resolveGroupParticipantId(
    memberRef: string,
    memberById: Map<string, LedgerGroupMember>,
    memberByUserId: Map<string, LedgerGroupMember>,
  ) {
    const member = memberById.get(memberRef) || memberByUserId.get(memberRef);
    if (!member) {
      throw new BadRequestException(`LedgerGroup participant ${memberRef} not found`);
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
}
