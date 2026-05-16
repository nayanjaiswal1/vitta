import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Budget, LedgerGroupMember, LedgerEntry } from '@database/entities';
// TODO: GroupBudget entity was removed; Budget entity doesn't have groupId/spent/warningThreshold.
// Full rewrite needed when a group-specific budget entity is added.
import { CreateGroupBudgetDto, UpdateGroupBudgetDto } from './dto/group-budget.dto';

@Injectable()
export class GroupBudgetsService {
  constructor(
    @InjectRepository(Budget)
    private budgetRepository: Repository<Budget>,
    @InjectRepository(LedgerGroupMember)
    private memberRepository: Repository<LedgerGroupMember>,
    @InjectRepository(LedgerEntry)
    private transactionRepository: Repository<LedgerEntry>,
  ) {}

  async create(groupId: string, userId: string, createDto: CreateGroupBudgetDto) {
    await this.checkMemberAccess(groupId, userId);

    // TODO: Budget.ledgerGroupId stores the group link; spent/lastResetDate not on Budget
    const budget = this.budgetRepository.create({
      ...createDto,
      ledgerGroupId: groupId,
      userId, // Budget requires userId
      scope: 'group' as any,
      period: createDto.period as any,
      startDate: new Date(createDto.startDate),
    } as any);

    return this.budgetRepository.save(budget);
  }

  async findAll(groupId: string, userId: string) {
    await this.checkMemberAccess(groupId, userId);

    return this.budgetRepository.find({
      where: { ledgerGroupId: groupId } as any,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, userId: string) {
    const budget = await this.budgetRepository.findOne({ where: { id } });

    if (!budget) {
      throw new NotFoundException('Budget not found');
    }

    await this.checkMemberAccess((budget as any).ledgerGroupId, userId);

    return budget;
  }

  async update(id: string, userId: string, updateDto: UpdateGroupBudgetDto) {
    const budget = await this.findOne(id, userId);
    Object.assign(budget, updateDto);
    return this.budgetRepository.save(budget);
  }

  async remove(id: string, userId: string) {
    const budget = await this.findOne(id, userId);
    budget.isActive = false;
    await this.budgetRepository.save(budget);
    return { success: true, message: 'Budget deleted successfully' };
  }

  async getProgress(id: string, userId: string) {
    const budget = await this.findOne(id, userId);
    // TODO: calculate spent from LedgerEntry when schema supports it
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

  private async checkMemberAccess(groupId: string, userId: string) {
    if (!groupId) return null;
    const member = await this.memberRepository.findOne({
      where: { groupId, userId },
    });

    if (!member) {
      throw new ForbiddenException('You are not a member of this group');
    }

    return member;
  }
}
