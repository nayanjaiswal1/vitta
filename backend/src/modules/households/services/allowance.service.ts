import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, LessThanOrEqual, In } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Allowance, AllowanceFrequency } from '../entities/allowance.entity';
import {
  HouseholdMembership,
  HouseholdRole,
  MembershipStatus,
} from '../entities/household-membership.entity';
import { CreateAllowanceDto } from '../dto/create-allowance.dto';
import { UpdateAllowanceDto } from '../dto/update-allowance.dto';
import { TransactionsService } from '@modules/transactions/transactions.service';
import { AuditService } from '@modules/audit/services/audit.service';
import { NotificationService } from '@modules/notifications/services/notification.service';
import { NotificationType } from '@database/entities/notification.entity';
import { AuditAction } from '@database/entities/audit-log.entity';
import { addDays, addWeeks, addMonths } from 'date-fns';

@Injectable()
export class AllowanceService {
  private readonly logger = new Logger(AllowanceService.name);

  constructor(
    @InjectRepository(Allowance)
    private allowanceRepo: Repository<Allowance>,
    @InjectRepository(HouseholdMembership)
    private membershipRepo: Repository<HouseholdMembership>,
    private dataSource: DataSource,
    private eventEmitter: EventEmitter2,
    private transactionService: TransactionsService,
    private auditService: AuditService,
    private notificationService: NotificationService,
  ) {}

  /**
   * Create allowance
   */
  async create(dto: CreateAllowanceDto, userId: string, householdId: string): Promise<Allowance> {
    return await this.dataSource.transaction(async (manager) => {
      // Verify user is admin
      const membership = await manager.findOne(HouseholdMembership, {
        where: { householdId, userId, status: MembershipStatus.ACTIVE },
      });

      if (!membership || ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role)) {
        throw new ForbiddenException('Only admins can create allowances');
      }

      // Verify recipient is member
      const recipientMembership = await manager.findOne(HouseholdMembership, {
        where: {
          householdId,
          userId: dto.memberId,
          status: MembershipStatus.ACTIVE,
        },
      });

      if (!recipientMembership) {
        throw new BadRequestException('Recipient must be a household member');
      }

      // Calculate first payment date
      const nextPaymentDate =
        dto.nextPaymentDate || this.calculateNextPaymentDate(new Date(), dto.frequency);

      // Create allowance
      const allowance = manager.create(Allowance, {
        ...dto,
        householdId,
        createdBy: userId,
        nextPaymentDate,
        startDate: dto.startDate || new Date(),
      });

      await manager.save(allowance);

      // Emit event
      this.eventEmitter.emit('household.allowance_created', {
        householdId,
        allowanceId: allowance.id,
        memberId: dto.memberId,
      });

      // Notify recipient
      await this.notificationService.send({
        userId: dto.memberId,
        type: NotificationType.ALLOWANCE_CREATED,
        title: 'New allowance set up',
        message: `You'll receive $${dto.amount} ${dto.frequency.toLowerCase()}`,
      });

      // Audit log
      await this.auditService.log({
        householdId,
        userId,
        action: AuditAction.ALLOWANCE_CREATED,
        entityType: 'allowance',
        entityId: allowance.id,
      });

      return allowance;
    });
  }

  /**
   * Update allowance
   */
  async update(
    allowanceId: string,
    dto: UpdateAllowanceDto,
    userId: string,
    householdId: string,
  ): Promise<Allowance> {
    return await this.dataSource.transaction(async (manager) => {
      // Verify admin
      const membership = await manager.findOne(HouseholdMembership, {
        where: { householdId, userId, status: MembershipStatus.ACTIVE },
      });

      if (!membership || ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role)) {
        throw new ForbiddenException('Only admins can update allowances');
      }

      // Get allowance
      const allowance = await manager.findOne(Allowance, {
        where: { id: allowanceId, householdId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!allowance) {
        throw new NotFoundException('Allowance not found');
      }

      // Update fields
      Object.assign(allowance, dto);

      // Recalculate next payment if frequency changed
      if (dto.frequency && dto.frequency !== allowance.frequency) {
        allowance.nextPaymentDate = this.calculateNextPaymentDate(new Date(), dto.frequency);
      }

      await manager.save(allowance);

      // Emit event
      this.eventEmitter.emit('household.allowance_updated', {
        householdId,
        allowanceId,
        changes: dto,
      });

      // Notify recipient
      await this.notificationService.send({
        userId: allowance.memberId,
        type: NotificationType.ALLOWANCE_UPDATED,
        title: 'Allowance updated',
        message: `Your allowance has been updated to $${allowance.amount} ${allowance.frequency.toLowerCase()}`,
      });

      // Audit log
      await this.auditService.log({
        householdId,
        userId,
        action: AuditAction.ALLOWANCE_UPDATED,
        entityType: 'allowance',
        entityId: allowanceId,
      });

      return allowance;
    });
  }

  /**
   * Delete allowance
   */
  async delete(allowanceId: string, userId: string, householdId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      // Verify admin
      const membership = await manager.findOne(HouseholdMembership, {
        where: { householdId, userId, status: MembershipStatus.ACTIVE },
      });

      if (!membership || ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role)) {
        throw new ForbiddenException('Only admins can delete allowances');
      }

      // Get allowance
      const allowance = await manager.findOne(Allowance, {
        where: { id: allowanceId, householdId },
      });

      if (!allowance) {
        throw new NotFoundException('Allowance not found');
      }

      // Delete
      await manager.remove(allowance);

      // Notify recipient
      await this.notificationService.send({
        userId: allowance.memberId,
        type: NotificationType.ALLOWANCE_DELETED,
        title: 'Allowance removed',
        message: 'Your allowance has been removed',
      });

      // Audit log
      await this.auditService.log({
        householdId,
        userId,
        action: AuditAction.ALLOWANCE_DELETED,
        entityType: 'allowance',
        entityId: allowanceId,
      });
    });
  }

  /**
   * List allowances for household
   */
  async findAll(householdId: string, userId: string): Promise<Allowance[]> {
    // Verify membership
    const membership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of this household');
    }

    const isAdmin = [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role);

    // Admins see all, members see only their own
    const where: any = { householdId, isActive: true };
    if (!isAdmin) {
      where.memberId = userId;
    }

    return this.allowanceRepo.find({
      where,
      relations: ['member', 'payoutAccount'],
      order: { nextPaymentDate: 'ASC' },
    });
  }

  /**
   * Get allowance payment history
   */
  async getPaymentHistory(
    allowanceId: string,
    userId: string,
    householdId: string,
  ): Promise<any[]> {
    // Verify access
    const membership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of this household');
    }

    const allowance = await this.allowanceRepo.findOne({
      where: { id: allowanceId, householdId },
    });

    if (!allowance) {
      throw new NotFoundException('Allowance not found');
    }

    // Check permission
    const isAdmin = [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role);
    if (!isAdmin && allowance.memberId !== userId) {
      throw new ForbiddenException('Can only view your own allowance');
    }

    // Query transactions created by this allowance
    // (You'll need to track this, perhaps with a metadata field)
    return [];
  }

  /**
   * Cron job: Process due allowances
   * Runs daily at midnight
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async processDueAllowances(): Promise<void> {
    const dueAllowances = await this.allowanceRepo.find({
      where: {
        isActive: true,
        nextPaymentDate: LessThanOrEqual(new Date()),
      },
      relations: ['member', 'household', 'payoutAccount'],
    });

    console.log(`Processing ${dueAllowances.length} due allowances`);

    for (const allowance of dueAllowances) {
      await this.processAllowance(allowance);
    }
  }

  /**
   * Process single allowance payment
   */
  private async processAllowance(allowance: Allowance): Promise<void> {
    try {
      await this.dataSource.transaction(async (manager) => {
        // Create transaction if auto-create enabled
        if (allowance.autoCreate && allowance.payoutAccountId) {
          await this.transactionService.create(
            allowance.memberId,
            {
              accountId: allowance.payoutAccountId,
              amount: allowance.amount,
              type: 'income',
              description: allowance.description || 'Allowance payment',
              date: new Date(),
              // You'll need an allowance category ID
            } as any, // TODO: Fix CreateTransactionDto type
          );
        }

        // Calculate next payment date
        const nextDate = this.calculateNextPaymentDate(
          allowance.nextPaymentDate,
          allowance.frequency,
        );

        // Update allowance
        await manager.update(Allowance, allowance.id, {
          lastPaymentDate: new Date(),
          nextPaymentDate: nextDate,
        });

        // Emit event
        this.eventEmitter.emit('household.allowance_paid', {
          householdId: allowance.householdId,
          allowanceId: allowance.id,
          memberId: allowance.memberId,
          amount: allowance.amount,
        });

        // Notify recipient
        await this.notificationService.send({
          userId: allowance.memberId,
          type: NotificationType.ALLOWANCE_PAID,
          title: 'Allowance received',
          message: `Your ${allowance.frequency.toLowerCase()} allowance of $${allowance.amount} has been credited`,
        });

        // Audit log
        await this.auditService.log({
          householdId: allowance.householdId,
          userId: 'SYSTEM',
          action: AuditAction.ALLOWANCE_PAID,
          entityType: 'allowance',
          entityId: allowance.id,
        });
      });

      this.logger.log(`Successfully processed allowance ${allowance.id}`);
    } catch (error) {
      this.logger.error(`Failed to process allowance ${allowance.id}:`, error);

      // Notify admins of failure
      const admins = await this.membershipRepo.find({
        where: {
          householdId: allowance.householdId,
          role: In([HouseholdRole.OWNER, HouseholdRole.CO_ADMIN]),
          status: MembershipStatus.ACTIVE,
        },
      });

      for (const admin of admins) {
        await this.notificationService.send({
          userId: admin.userId,
          type: NotificationType.ALLOWANCE_PAYMENT_FAILED,
          title: 'Allowance payment failed',
          message: `Failed to process allowance payment for ${allowance.member?.email || 'member'}`,
        });
      }
    }
  }

  /**
   * Calculate next payment date based on frequency
   */
  private calculateNextPaymentDate(current: Date, frequency: AllowanceFrequency): Date {
    switch (frequency) {
      case AllowanceFrequency.DAILY:
        return addDays(current, 1);
      case AllowanceFrequency.WEEKLY:
        return addWeeks(current, 1);
      case AllowanceFrequency.BIWEEKLY:
        return addWeeks(current, 2);
      case AllowanceFrequency.MONTHLY:
        return addMonths(current, 1);
    }
  }
}
