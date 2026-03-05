import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SpendingLimit, LimitPeriod, LimitType } from '../entities/spending-limit.entity';
import {
  HouseholdMembership,
  HouseholdRole,
  MembershipStatus,
} from '../entities/household-membership.entity';
import { CreateSpendingLimitDto } from '../dto/create-spending-limit.dto';
import { UpdateSpendingLimitDto } from '../dto/update-spending-limit.dto';
import { RedisLockService } from '@common/services/redis-lock.service';
import { AuditService } from '@modules/audit/services/audit.service';
import { NotificationService } from '@modules/notifications/services/notification.service';
import { NotificationType } from '@database/entities/notification.entity';
import { AuditAction } from '@database/entities/audit-log.entity';
import {
  startOfDay,
  startOfWeek,
  startOfMonth,
  addMonths,
  endOfDay,
  endOfWeek,
  endOfMonth,
} from 'date-fns';

export interface ValidationResult {
  allowed: boolean;
  warning?: string;
  reason?: string;
  limitId?: string;
  currentSpend?: number;
  limitAmount?: number;
  percentageUsed?: number;
}

@Injectable()
export class SpendingLimitService {
  constructor(
    @InjectRepository(SpendingLimit)
    private limitRepo: Repository<SpendingLimit>,
    @InjectRepository(HouseholdMembership)
    private membershipRepo: Repository<HouseholdMembership>,
    private dataSource: DataSource,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    private eventEmitter: EventEmitter2,
    private redisLockService: RedisLockService,
    private auditService: AuditService,
    private notificationService: NotificationService,
  ) {}

  /**
   * Create spending limit
   */
  async create(
    dto: CreateSpendingLimitDto,
    userId: string,
    householdId: string,
  ): Promise<SpendingLimit> {
    const lockKey = `household:${householdId}:limit:create`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Verify user is admin
        const membership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId, status: MembershipStatus.ACTIVE },
        });

        if (
          !membership ||
          ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role)
        ) {
          throw new ForbiddenException('Only admins can create spending limits');
        }

        // Validate custom period
        if (dto.period === LimitPeriod.CUSTOM) {
          if (!dto.startDate || !dto.endDate) {
            throw new BadRequestException('Custom period requires start and end dates');
          }
          if (dto.startDate >= dto.endDate) {
            throw new BadRequestException('End date must be after start date');
          }
        }

        // Create limit
        const limit = manager.create(SpendingLimit, {
          ...dto,
          householdId,
          createdBy: userId,
          startDate: dto.startDate || new Date(),
        });

        await manager.save(limit);

        // Initialize cache with current spend
        if (dto.memberId) {
          await this.calculatePeriodSpend(limit, dto.memberId);
        }

        // Emit event
        this.eventEmitter.emit('household.spending_limit_created', {
          householdId,
          limitId: limit.id,
          memberId: dto.memberId,
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId,
          action: AuditAction.SPENDING_LIMIT_CREATED,
          entityType: 'spending_limit',
          entityId: limit.id,
        });

        return limit;
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Update spending limit
   */
  async update(
    limitId: string,
    dto: UpdateSpendingLimitDto,
    userId: string,
    householdId: string,
  ): Promise<SpendingLimit> {
    const lockKey = `household:${householdId}:limit:${limitId}`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Verify admin
        const membership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId, status: MembershipStatus.ACTIVE },
        });

        if (
          !membership ||
          ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role)
        ) {
          throw new ForbiddenException('Only admins can update spending limits');
        }

        // Get limit
        const limit = await manager.findOne(SpendingLimit, {
          where: { id: limitId, householdId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!limit) {
          throw new NotFoundException('Spending limit not found');
        }

        // Optimistic locking
        if (dto.version && limit.version !== dto.version) {
          throw new BadRequestException('Limit has been modified by another user');
        }

        // Update fields
        Object.assign(limit, dto);
        limit.version += 1;

        await manager.save(limit);

        // Invalidate cache
        await this.invalidateLimitCache(limit);

        // Emit event
        this.eventEmitter.emit('household.spending_limit_updated', {
          householdId,
          limitId,
          changes: dto,
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId,
          action: AuditAction.SPENDING_LIMIT_UPDATED,
          entityType: 'spending_limit',
          entityId: limitId,
        });

        return limit;
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Delete spending limit
   */
  async delete(limitId: string, userId: string, householdId: string): Promise<void> {
    const lockKey = `household:${householdId}:limit:${limitId}`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      await this.dataSource.transaction(async (manager) => {
        // Verify admin
        const membership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId, status: MembershipStatus.ACTIVE },
        });

        if (
          !membership ||
          ![HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role)
        ) {
          throw new ForbiddenException('Only admins can delete spending limits');
        }

        // Get limit
        const limit = await manager.findOne(SpendingLimit, {
          where: { id: limitId, householdId },
        });

        if (!limit) {
          throw new NotFoundException('Spending limit not found');
        }

        // Delete
        await manager.remove(limit);

        // Invalidate cache
        await this.invalidateLimitCache(limit);

        // Audit log
        await this.auditService.log({
          householdId,
          userId,
          action: AuditAction.SPENDING_LIMIT_DELETED,
          entityType: 'spending_limit',
          entityId: limitId,
        });
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Validate transaction against spending limits
   * CRITICAL: Called before transaction creation
   */
  async validateTransaction(
    amount: number,
    userId: string,
    householdId: string,
    categoryId?: string,
    accountId?: string,
  ): Promise<ValidationResult> {
    // Get applicable limits
    const limits = await this.limitRepo.find({
      where: [
        // Member-specific limits
        {
          householdId,
          memberId: userId,
          isActive: true,
          categoryId: categoryId || undefined,
          accountId: accountId || undefined,
        },
        // Household-wide limits
        {
          householdId,
          memberId: null,
          isActive: true,
          categoryId: categoryId || undefined,
          accountId: accountId || undefined,
        },
      ],
    });

    if (!limits.length) {
      return { allowed: true };
    }

    // Check each limit
    for (const limit of limits) {
      const currentSpend = await this.calculatePeriodSpend(limit, limit.memberId || userId);
      const newTotal = currentSpend + amount;
      const percentageUsed = (newTotal / limit.amount) * 100;

      if (newTotal > limit.amount) {
        // Exceeded limit
        if (limit.type === LimitType.HARD) {
          return {
            allowed: false,
            reason: `Would exceed ${limit.period.toLowerCase()} limit of $${limit.amount}`,
            limitId: limit.id,
            currentSpend,
            limitAmount: limit.amount,
            percentageUsed,
          };
        } else if (limit.type === LimitType.SOFT) {
          // Send warning notification
          await this.notificationService.send({
            userId: limit.memberId || userId,
            type: NotificationType.SPENDING_LIMIT_EXCEEDED,
            title: 'Spending limit exceeded',
            message: `You've exceeded your ${limit.period.toLowerCase()} limit of $${limit.amount}`,
          });

          return {
            allowed: true,
            warning: `Exceeds ${limit.period.toLowerCase()} limit of $${limit.amount}`,
            limitId: limit.id,
            currentSpend: newTotal,
            limitAmount: limit.amount,
            percentageUsed,
          };
        }
        // ALERT_ONLY: Just log, allow transaction
      }

      // Check notification thresholds
      const previousPercentage = (currentSpend / limit.amount) * 100;
      const nextThreshold = limit.notifyAt.find(
        (threshold) => threshold > previousPercentage && threshold <= percentageUsed,
      );

      if (nextThreshold) {
        await this.notificationService.send({
          userId: limit.memberId || userId,
          type: NotificationType.SPENDING_LIMIT_WARNING,
          title: `${nextThreshold}% of spending limit reached`,
          message: `You've used $${newTotal.toFixed(2)} of your $${limit.amount} ${limit.period.toLowerCase()} limit`,
        });
      }
    }

    return { allowed: true };
  }

  /**
   * Calculate period spend with caching
   */
  async calculatePeriodSpend(limit: SpendingLimit, userId: string): Promise<number> {
    const cacheKey = `limit:${limit.id}:${this.getCurrentPeriodKey(limit)}:${userId}`;

    // Try cache first
    const cached = await this.cacheManager.get<string>(cacheKey);
    if (cached !== undefined) {
      return parseFloat(cached);
    }

    // Calculate from database
    const { startDate, endDate } = this.getPeriodDates(limit);

    const query = `
      SELECT COALESCE(SUM(t.amount), 0) as total
      FROM transactions t
      JOIN household_accounts ha ON t.account_id = ha.account_id
      WHERE ha.household_id = $1
        AND t.user_id = $2
        AND t.date >= $3
        AND t.date <= $4
        AND t.type = 'expense'
        ${limit.categoryId ? 'AND t.category_id = $5' : ''}
        ${limit.accountId ? 'AND t.account_id = $6' : ''}
    `;

    const params = [
      limit.householdId,
      userId,
      startDate,
      endDate,
      limit.categoryId,
      limit.accountId,
    ].filter((p) => p !== undefined);

    const result = await this.dataSource.query(query, params);
    const total = parseFloat(result[0]?.total || '0');

    // Cache until end of period
    const ttl = Math.floor((endDate.getTime() - Date.now()) / 1000);
    if (ttl > 0) {
      await this.cacheManager.set(cacheKey, total.toString(), ttl * 1000);
    }

    return total;
  }

  /**
   * Get current limit status
   */
  async getLimitStatus(
    limitId: string,
    userId: string,
    householdId: string,
  ): Promise<{
    limit: SpendingLimit;
    currentSpend: number;
    remainingAmount: number;
    percentageUsed: number;
  }> {
    const limit = await this.limitRepo.findOne({
      where: { id: limitId, householdId },
    });

    if (!limit) {
      throw new NotFoundException('Spending limit not found');
    }

    const currentSpend = await this.calculatePeriodSpend(limit, limit.memberId || userId);
    const remainingAmount = Math.max(0, limit.amount - currentSpend);
    const percentageUsed = (currentSpend / limit.amount) * 100;

    return {
      limit,
      currentSpend,
      remainingAmount,
      percentageUsed,
    };
  }

  /**
   * List limits for household
   */
  async findAll(householdId: string, userId: string): Promise<SpendingLimit[]> {
    // Verify membership
    const membership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of this household');
    }

    const isAdmin = [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role);

    // Admins see all limits, members see only their own
    const where: any = { householdId, isActive: true };
    if (!isAdmin) {
      where.memberId = userId;
    }

    return this.limitRepo.find({
      where,
      relations: ['member', 'category', 'account'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Background job: Refresh limit caches
   */
  @Cron(CronExpression.EVERY_HOUR)
  async refreshLimitCaches(): Promise<void> {
    const activeLimits = await this.limitRepo.find({
      where: { isActive: true },
    });

    for (const limit of activeLimits) {
      try {
        if (limit.memberId) {
          await this.calculatePeriodSpend(limit, limit.memberId);
        }
      } catch (error) {
        // Log error but continue
        console.error(`Failed to refresh limit cache ${limit.id}:`, error);
      }
    }
  }

  /**
   * Get period dates based on limit configuration
   */
  private getPeriodDates(limit: SpendingLimit): { startDate: Date; endDate: Date } {
    const now = new Date();

    switch (limit.period) {
      case LimitPeriod.DAILY:
        return {
          startDate: startOfDay(now),
          endDate: endOfDay(now),
        };

      case LimitPeriod.WEEKLY:
        const weekStart = limit.resetDay
          ? startOfWeek(now, { weekStartsOn: limit.resetDay as any })
          : startOfWeek(now);
        return {
          startDate: weekStart,
          endDate: endOfWeek(weekStart),
        };

      case LimitPeriod.MONTHLY:
        if (limit.resetDay) {
          const day = Math.min(limit.resetDay, 28); // Handle month-end
          const monthStart = new Date(now.getFullYear(), now.getMonth(), day);
          if (monthStart > now) {
            monthStart.setMonth(monthStart.getMonth() - 1);
          }
          return {
            startDate: monthStart,
            endDate: addMonths(monthStart, 1),
          };
        } else {
          return {
            startDate: startOfMonth(now),
            endDate: endOfMonth(now),
          };
        }

      case LimitPeriod.CUSTOM:
        return {
          startDate: limit.startDate,
          endDate: limit.endDate || now,
        };
    }
  }

  /**
   * Get cache key for current period
   */
  private getCurrentPeriodKey(limit: SpendingLimit): string {
    const { startDate } = this.getPeriodDates(limit);
    return startDate.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  /**
   * Invalidate limit cache
   */
  private async invalidateLimitCache(limit: SpendingLimit): Promise<void> {
    const periodKey = this.getCurrentPeriodKey(limit);

    if (limit.memberId) {
      const cacheKey = `limit:${limit.id}:${periodKey}:${limit.memberId}`;
      await this.cacheManager.del(cacheKey);
    } else {
      // Household-wide limit - invalidate for all members
      const memberships = await this.membershipRepo.find({
        where: { householdId: limit.householdId, status: MembershipStatus.ACTIVE },
        select: ['userId'],
      });

      await Promise.all(
        memberships.map((m) => this.cacheManager.del(`limit:${limit.id}:${periodKey}:${m.userId}`)),
      );
    }
  }
}
