import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  RecurrenceRule,
  RecurrenceStatus,
  LedgerGroupMember,
  LedgerEntry,
} from '@database/entities';
// TODO: RecurringGroupTransaction was removed; RecurrenceRule is used as a proxy.
// RecurrenceRule does not have groupId, paidBy, splits, etc. Full rewrite needed.
import {
  CreateRecurringGroupTransactionDto,
  UpdateRecurringGroupTransactionDto,
} from './dto/recurring-group-transaction.dto';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class RecurringGroupTransactionsService {
  private readonly logger = new Logger(RecurringGroupTransactionsService.name);

  constructor(
    @InjectRepository(RecurrenceRule)
    private recurringRepository: Repository<RecurrenceRule>,
    @InjectRepository(LedgerEntry)
    private transactionRepository: Repository<LedgerEntry>,
    @InjectRepository(LedgerGroupMember)
    private memberRepository: Repository<LedgerGroupMember>,
  ) {}

  async create(groupId: string, userId: string, createDto: CreateRecurringGroupTransactionDto) {
    await this.checkMemberAccess(groupId, userId);

    // Validate splits
    const splitTotal = Object.values(createDto.splits).reduce((sum, amount) => sum + amount, 0);
    if (Math.abs(splitTotal - createDto.amount) > 0.01) {
      throw new BadRequestException('Split amounts must equal transaction amount');
    }

    // TODO: RecurrenceRule doesn't have groupId/paidBy/splits — full rewrite needed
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
    } as any);

    return this.recurringRepository.save(recurring);
  }

  async findAll(groupId: string, userId: string) {
    await this.checkMemberAccess(groupId, userId);
    // TODO: filter by groupId via metadata — not supported directly
    return this.recurringRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string, userId: string) {
    const recurring = await this.recurringRepository.findOne({ where: { id } });

    if (!recurring) {
      throw new NotFoundException('Recurring transaction not found');
    }

    const meta = (recurring.template as any) || {};
    await this.checkMemberAccess(meta.groupId, userId);

    return recurring;
  }

  async update(id: string, userId: string, updateDto: UpdateRecurringGroupTransactionDto) {
    const recurring = await this.findOne(id, userId);
    const meta = (recurring.template as any) || {};
    Object.assign(meta, { ...updateDto, updatedBy: userId });
    (recurring as any).template = meta;
    return this.recurringRepository.save(recurring);
  }

  async remove(id: string, userId: string) {
    const recurring = await this.findOne(id, userId);
    await this.recurringRepository.softDelete(recurring.id);
    return { success: true, message: 'Recurring transaction deleted successfully' };
  }

  async pause(id: string, userId: string) {
    const recurring = await this.findOne(id, userId);
    recurring.status = RecurrenceStatus.PAUSED;
    return this.recurringRepository.save(recurring);
  }

  async resume(id: string, userId: string) {
    const recurring = await this.findOne(id, userId);
    recurring.status = RecurrenceStatus.ACTIVE;
    return this.recurringRepository.save(recurring);
  }

  // Process recurring transactions every hour
  @Cron(CronExpression.EVERY_HOUR)
  async processRecurringTransactions() {
    const now = new Date();
    const dueRecurrings = await this.recurringRepository.find({
      where: { status: RecurrenceStatus.ACTIVE },
    });

    for (const recurring of dueRecurrings) {
      try {
        const meta = (recurring.template as any) || {};

        // Check if max occurrences reached
        if (
          recurring.maxOccurrences &&
          (meta.occurrencesCreated || 0) >= recurring.maxOccurrences
        ) {
          recurring.status = RecurrenceStatus.COMPLETED;
          await this.recurringRepository.save(recurring);
          continue;
        }

        // Check if end date passed
        if (recurring.endDate && new Date(recurring.endDate) < now) {
          recurring.status = RecurrenceStatus.COMPLETED;
          await this.recurringRepository.save(recurring);
          continue;
        }

        // TODO: create LedgerEntry when recurring fires
        this.logger.log(`Processed recurring rule ${recurring.id}`);

        // Update recurring record metadata
        meta.occurrencesCreated = (meta.occurrencesCreated || 0) + 1;
        meta.lastProcessedDate = now;
        (recurring as any).template = meta;
        recurring.occurrencesCompleted = (recurring.occurrencesCompleted || 0) + 1;
        await this.recurringRepository.save(recurring);
      } catch (error) {
        this.logger.error(
          `Failed to process recurring rule ${recurring.id}`,
          error instanceof Error ? error.stack : error,
        );
      }
    }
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
}
