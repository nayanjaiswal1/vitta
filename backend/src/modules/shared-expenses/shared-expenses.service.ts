import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, DataSource } from 'typeorm';
import { LedgerGroup, LedgerGroupMember, LedgerEntry, LedgerMemberRole } from '@database/entities';
// TODO: SharedExpenseParticipant/SharedExpenseTransaction/SharedExpenseType/DebtDirection/ParticipantRole/SharedExpenseSplitType removed
// Using LedgerGroupMember/LedgerEntry with any casts
type SharedExpenseParticipant = LedgerGroupMember;
type SharedExpenseType = string;
type DebtDirection = string;
const DebtDirection = { LEND: 'lend', BORROW: 'borrow' } as const;
type SharedExpenseSplitType = string;
const SharedExpenseSplitType = { FULL: 'full', EQUAL: 'equal', EXACT: 'exact' } as const;

import {
  CreatePersonalDebtDto,
  CreateGroupExpenseDto,
  AddTransactionDto,
  UpdateSharedExpenseGroupDto,
} from './dto/shared-expense.dto';
import { TransactionCollaborationService } from '../transactions/transaction-collaboration.service';
import { assertGroupNotSplitwiseSynced } from '@common/utils/assert-group-not-splitwise-synced.util';

@Injectable()
export class SharedExpensesService {
  constructor(
    @InjectRepository(LedgerGroup)
    private groupRepository: Repository<LedgerGroup>,
    @InjectRepository(LedgerGroupMember)
    private participantRepository: Repository<LedgerGroupMember>,
    @InjectRepository(LedgerEntry)
    private transactionRepository: Repository<LedgerEntry>,
    private dataSource: DataSource,
    private readonly transactionCollaborationService: TransactionCollaborationService,
  ) {}

  // Check for existing 1-to-1 relationship (duplicate prevention)
  async findExistingOneToOne(
    userId: string,
    _otherPersonIdentifier: string,
  ): Promise<LedgerGroup | null> {
    // TODO: LedgerGroup doesn't have isOneToOne/otherPersonEmail/otherPersonPhone/otherPersonName/createdBy
    return this.groupRepository.findOne({
      where: [{ ownerUserId: userId } as any],
    });
  }

  // Create personal debt (1-to-1)
  async createPersonalDebt(userId: string, dto: CreatePersonalDebtDto): Promise<LedgerGroup> {
    // Check for duplicate
    const identifier = dto.otherPersonEmail || dto.otherPersonPhone || dto.otherPersonName;
    const existing = await this.findExistingOneToOne(userId, identifier);

    if (existing) {
      // Add to existing debt record
      await this.addTransaction(existing.id, userId, {
        description: dto.description,
        amount: dto.amount,
        date: dto.date,
        paidBy: (dto as any).debtDirection === DebtDirection.LEND ? userId : 'other',
        splitType: SharedExpenseSplitType.FULL,
        categoryId: dto.categoryId,
        notes: dto.notes,
      } as any);

      return this.findOne(existing.id, userId);
    }

    // Create new 1-to-1 group using transaction
    return this.dataSource.transaction(async (manager) => {
      // 1. Create group
      // TODO: LedgerGroup uses ownerUserId; old fields (isOneToOne/otherPerson*) cast as any
      const group = manager.create(LedgerGroup, {
        name: `${(dto as any).debtDirection === DebtDirection.LEND ? 'Loan to' : 'Borrowed from'} ${dto.otherPersonName}`,
        ownerUserId: userId,
        currency: dto.currency || 'USD',
      } as any);
      const savedGroup = await manager.save(group);

      // 2. Create participants using LedgerGroupMember
      const userMember = manager.create(LedgerGroupMember, {
        groupId: savedGroup.id,
        userId,
        role: LedgerMemberRole.ADMIN,
        displayName: null,
      } as any);

      const otherMember = manager.create(LedgerGroupMember, {
        groupId: savedGroup.id,
        userId: null,
        role: LedgerMemberRole.MEMBER,
        displayName: dto.otherPersonName,
        externalEmail: dto.otherPersonEmail,
        externalPhone: dto.otherPersonPhone,
      } as any);

      await manager.save([userMember, otherMember]);

      // 3. Create initial transaction as LedgerEntry
      // TODO: LedgerEntry fields differ; cast to any
      const entry = manager.create(LedgerEntry, {
        groupId: savedGroup.id,
        description: dto.description,
        amount: dto.amount,
        date: dto.date,
        currency: dto.currency || 'USD',
        paidByMemberId: userMember.id,
        createdByUserId: userId,
        categoryId: dto.categoryId,
        notes: dto.notes,
      } as any);
      await manager.save(entry);

      await this.recalculateBalances(savedGroup.id, manager);

      return savedGroup;
    });
  }

  // Create group expense (N participants)
  async createGroupExpense(userId: string, dto: CreateGroupExpenseDto): Promise<LedgerGroup> {
    return this.dataSource.transaction(async (manager) => {
      // 1. Create group
      const group = manager.create(LedgerGroup, {
        name: dto.name,
        description: dto.description,
        ownerUserId: userId,
        currency: dto.currency || 'USD',
      } as any);
      const savedGroup = await manager.save(group);

      // 2. Add creator as admin member
      const owner = manager.create(LedgerGroupMember, {
        groupId: savedGroup.id,
        userId,
        role: LedgerMemberRole.ADMIN,
      } as any);
      await manager.save(owner);

      // 3. Add other participants
      if (dto.participantUserIds?.length) {
        const members = dto.participantUserIds.map((uid) =>
          manager.create(LedgerGroupMember, {
            groupId: savedGroup.id,
            userId: uid,
            role: LedgerMemberRole.MEMBER,
          } as any),
        );
        await manager.save(members);
      }

      if (dto.participantEmails?.length) {
        const members = dto.participantEmails.map((email) =>
          manager.create(LedgerGroupMember, {
            groupId: savedGroup.id,
            userId: null,
            externalEmail: email,
            role: LedgerMemberRole.MEMBER,
          } as any),
        );
        await manager.save(members);
      }

      return savedGroup;
    });
  }

  // Find all groups for user
  async findAll(
    userId: string,
    _filters?: { isOneToOne?: boolean; type?: SharedExpenseType },
  ): Promise<LedgerGroup[]> {
    const query = this.groupRepository
      .createQueryBuilder('group')
      .leftJoin('group.members', 'member')
      .where('member.userId = :userId', { userId });

    return query.getMany();
  }

  // Find one group
  async findOne(groupId: string, userId: string): Promise<LedgerGroup> {
    const member = await this.participantRepository.findOne({
      where: { groupId, userId } as any,
    });

    if (!member) {
      throw new NotFoundException('LedgerGroup not found or you are not a participant');
    }

    const group = await this.groupRepository.findOne({
      where: { id: groupId },
      relations: { members: true, entries: true },
    });

    if (!group) {
      throw new NotFoundException('LedgerGroup not found');
    }

    return group;
  }

  // Add transaction to existing group
  async addTransaction(
    groupId: string,
    userId: string,
    dto: AddTransactionDto,
  ): Promise<LedgerEntry> {
    const group = await this.findOne(groupId, userId); // Check access
    assertGroupNotSplitwiseSynced(group);

    return this.dataSource.transaction(async (manager) => {
      // 1. Create entry as LedgerEntry
      // TODO: LedgerEntry fields differ from SharedExpenseTransaction; cast to any
      const entry = manager.create(LedgerEntry, {
        groupId,
        description: dto.description,
        amount: dto.amount,
        date: dto.date,
        createdByUserId: userId,
        categoryId: (dto as any).categoryId,
        notes: (dto as any).notes,
        paidByMemberId: (dto as any).paidBy,
      } as any);
      const savedEntry = await manager.save(entry);

      // 2. Recalculate balances
      await this.recalculateBalances(groupId, manager);

      return savedEntry;
    });
  }

  // Recalculate participant balances
  private async recalculateBalances(groupId: string, manager: any): Promise<void> {
    const transactions = await manager.find(LedgerEntry, {
      where: { groupId },
      order: { date: 'ASC', createdAt: 'ASC' },
    });

    const participants = await manager.find(LedgerGroupMember, {
      where: { groupId },
    });

    const aggregate = this.transactionCollaborationService.summarizeLedger({
      participants: participants.map((participant: any) => ({
        id: participant.id,
        kind: participant.userId ? ('user' as const) : ('contact' as const),
        userId: participant.userId || null,
        displayName:
          participant.displayName ||
          participant.externalEmail ||
          participant.userId ||
          participant.id,
        isOwner: participant.role === LedgerMemberRole.ADMIN,
      })),
      entries: transactions
        .filter((tx: any) => !tx.settlementForEntryId)
        .map((tx: any) => ({
          payerParticipantId: this.resolveSharedExpenseParticipantId(
            tx.paidByMemberId,
            participants,
          ),
          amount: Number(tx.amount),
          owedAmounts: this.normalizeSharedExpenseSplits(tx.splits || {}, participants),
        })),
      settlementRecords: transactions
        .filter((tx: any) => !!tx.settlementForEntryId)
        .flatMap((tx: any) => this.mapSharedExpenseSettlementRecords(tx, participants)),
      currency: transactions[0]?.currency || null,
    });

    const nextParticipants = participants.map((participant: any) => ({
      ...participant,
      balance:
        aggregate.balanceSummary.participants.find(
          (summary: any) => summary.participantId === participant.id,
        )?.outstandingBalance || 0,
    }));

    for (const participant of nextParticipants) {
      await manager.save(participant);
    }
  }

  // Update group
  async update(
    groupId: string,
    userId: string,
    dto: UpdateSharedExpenseGroupDto,
  ): Promise<LedgerGroup> {
    const group = await this.findOne(groupId, userId);
    assertGroupNotSplitwiseSynced(group);

    // Check if user is owner/admin
    const member = await this.participantRepository.findOne({
      where: { groupId, userId } as any,
    });

    if (member?.role !== LedgerMemberRole.ADMIN) {
      throw new ForbiddenException('Only owners/admins can update the group');
    }

    Object.assign(group, dto);
    return this.groupRepository.save(group);
  }

  // Delete/archive group
  async remove(groupId: string, userId: string): Promise<void> {
    const group = await this.findOne(groupId, userId);

    const member = await this.participantRepository.findOne({
      where: { groupId, userId } as any,
    });

    if (member?.role !== LedgerMemberRole.ADMIN) {
      throw new ForbiddenException('Only the owner can delete the group');
    }

    // TODO: LedgerGroup uses soft delete; isActive not a field
    await this.groupRepository.softDelete(group.id);
  }

  // Get consolidated debts (for 1-to-1)
  async getConsolidatedDebts(userId: string): Promise<any[]> {
    const memberships = await this.participantRepository.find({
      where: { userId } as any,
      select: { groupId: true },
    });
    if (memberships.length === 0) return [];

    const groups = await this.groupRepository.find({
      where: { id: In(memberships.map((m: any) => m.groupId)) },
      relations: { members: true },
    });

    const consolidated = new Map<string, any>();

    for (const group of groups) {
      const g = group as any;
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
      const members: any[] = (group as any).members || [];
      const userMember = members.find((m: any) => m.userId === userId);
      entry.totalBalance += userMember?.balance || 0;
      entry.debts.push(group);
    }

    return Array.from(consolidated.values());
  }

  private normalizeSharedExpenseSplits(
    splits: Record<string, number>,
    participants: SharedExpenseParticipant[],
  ) {
    return Object.entries(splits).reduce<Record<string, number>>(
      (accumulator, [participantRef, amount]) => {
        const participantId = this.resolveSharedExpenseParticipantId(participantRef, participants);
        accumulator[participantId] = Number(amount);
        return accumulator;
      },
      {},
    );
  }

  private mapSharedExpenseSettlementRecords(
    transaction: any,
    participants: SharedExpenseParticipant[],
  ) {
    const toParticipantId = this.resolveSharedExpenseParticipantId(
      transaction.paidByMemberId,
      participants,
    );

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

  private resolveSharedExpenseParticipantId(
    participantRef: string,
    participants: SharedExpenseParticipant[],
  ) {
    const participant = participants.find(
      (entry) =>
        entry.id === participantRef ||
        (!!(entry as any).userId && (entry as any).userId === participantRef),
    );
    if (!participant) {
      throw new BadRequestException(`Shared expense participant ${participantRef} not found`);
    }

    return participant.id;
  }
}
