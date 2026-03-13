import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, IsNull, In } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Household } from '../entities/household.entity';
import { HouseholdAccount } from '../entities/household-account.entity';
import {
  HouseholdMembership,
  HouseholdRole,
  MembershipStatus,
} from '../entities/household-membership.entity';
import { Transaction } from '@database/entities/transaction.entity';
import { CreateHouseholdDto } from '../dto/create-household.dto';
import { UpdateHouseholdDto } from '../dto/update-household.dto';
import { RedisLockService } from '@common/services/redis-lock.service';
import { AuditService } from '@modules/audit/services/audit.service';

import { AuditAction } from '@database/entities/audit-log.entity';

@Injectable()
export class HouseholdService {
  constructor(
    @InjectRepository(Household)
    private householdRepo: Repository<Household>,
    @InjectRepository(HouseholdMembership)
    private membershipRepo: Repository<HouseholdMembership>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    private dataSource: DataSource,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    private eventEmitter: EventEmitter2,
    private redisLockService: RedisLockService,
    private auditService: AuditService,
  ) {}

  /**
   * Create household with owner membership
   * Uses distributed lock to prevent race conditions
   */
  async create(dto: CreateHouseholdDto, userId: string): Promise<Household> {
    const lockKey = `household:create:${userId}`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Create household
        const household = manager.create(Household, {
          ...dto,
          createdBy: userId,
        });
        await manager.save(household);

        // Create owner membership
        const membership = manager.create(HouseholdMembership, {
          householdId: household.id,
          userId,
          role: HouseholdRole.OWNER,
          status: MembershipStatus.ACTIVE,
          displayName: null, // Will use user's display name
        });
        await manager.save(membership);

        // Emit event
        this.eventEmitter.emit('household.created', {
          householdId: household.id,
          userId,
        });

        // Audit log
        await this.auditService.log({
          householdId: household.id,
          userId,
          action: AuditAction.HOUSEHOLD_CREATED,
          entityType: 'household',
          entityId: household.id,
        });

        return household;
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Find household with membership check
   */
  async findOne(householdId: string, userId: string): Promise<Household> {
    // Check cache first
    const cacheKey = `household:${householdId}:${userId}`;
    const cached = await this.cacheManager.get<Household>(cacheKey);
    if (cached) return cached;

    // Verify membership
    const membership = await this.getMembership(householdId, userId);
    if (!membership) {
      throw new NotFoundException('Household not found');
    }

    const household = await this.householdRepo.findOne({
      where: { id: householdId, deletedAt: IsNull() },
      relations: ['owner'],
    });

    if (!household) {
      throw new NotFoundException('Household not found');
    }

    // Cache for 5 minutes
    await this.cacheManager.set(cacheKey, household, 300000);

    return household;
  }

  /**
   * List user's households
   */
  async findAll(userId: string): Promise<Household[]> {
    const cacheKey = `user:${userId}:households`;
    const cached = await this.cacheManager.get<Household[]>(cacheKey);
    if (cached) return cached;

    const memberships = await this.membershipRepo.find({
      where: { userId, status: MembershipStatus.ACTIVE },
      relations: ['household', 'household.owner'],
    });

    const households = memberships.map((m) => m.household).filter((h) => !h.deletedAt);

    // Cache for 10 minutes
    await this.cacheManager.set(cacheKey, households, 600000);

    return households;
  }

  /**
   * Update household with optimistic locking
   */
  async update(householdId: string, userId: string, dto: UpdateHouseholdDto): Promise<Household> {
    const membership = await this.getMembership(householdId, userId);
    if (!membership || !['OWNER', 'CO_ADMIN'].includes(membership.role)) {
      throw new ForbiddenException('Only admins can update household');
    }

    const lockKey = `household:update:${householdId}`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      return await this.dataSource.transaction(async (manager) => {
        const household = await manager.findOne(Household, {
          where: { id: householdId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!household) {
          throw new NotFoundException('Household not found');
        }

        // Optimistic locking check
        if (dto.version && household.version !== dto.version) {
          throw new BadRequestException('Household has been modified by another user');
        }

        // Update fields
        Object.assign(household, dto);
        household.version += 1;

        await manager.save(household);

        // Invalidate cache
        await this.invalidateHouseholdCache(householdId);

        // Emit event
        this.eventEmitter.emit('household.updated', {
          householdId,
          userId,
          changes: dto,
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId,
          action: AuditAction.HOUSEHOLD_UPDATED,
          entityType: 'household',
          entityId: householdId,
        });

        return household;
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Soft delete household (owner only)
   */
  async delete(householdId: string, userId: string): Promise<void> {
    const membership = await this.getMembership(householdId, userId);
    if (!membership || membership.role !== HouseholdRole.OWNER) {
      throw new ForbiddenException('Only owner can delete household');
    }

    const lockKey = `household:delete:${householdId}`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      await this.dataSource.transaction(async (manager) => {
        // Soft delete
        await manager.softDelete(Household, { id: householdId });

        // Mark all memberships as left
        await manager.update(
          HouseholdMembership,
          { householdId, status: MembershipStatus.ACTIVE },
          { status: MembershipStatus.LEFT, leftAt: new Date() },
        );

        // Invalidate cache
        await this.invalidateHouseholdCache(householdId);

        // Emit event
        this.eventEmitter.emit('household.deleted', {
          householdId,
          userId,
        });

        // Audit log
        await this.auditService.log({
          householdId,
          userId,
          action: AuditAction.HOUSEHOLD_DELETED,
          entityType: 'household',
          entityId: householdId,
        });
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Transfer ownership with two-phase commit
   */
  async transferOwnership(
    householdId: string,
    currentOwnerId: string,
    newOwnerId: string,
  ): Promise<void> {
    const lockKey = `household:transfer:${householdId}`;
    const lock = await this.redisLockService.acquire(lockKey, 10000);

    try {
      await this.dataSource.transaction(
        'SERIALIZABLE', // Highest isolation level
        async (manager) => {
          // Verify current owner
          const currentOwner = await manager.findOne(HouseholdMembership, {
            where: {
              householdId,
              userId: currentOwnerId,
              role: HouseholdRole.OWNER,
              status: MembershipStatus.ACTIVE,
            },
            lock: { mode: 'pessimistic_write' },
          });

          if (!currentOwner) {
            throw new ForbiddenException('Only owner can transfer ownership');
          }

          // Verify new owner is member
          const newOwner = await manager.findOne(HouseholdMembership, {
            where: {
              householdId,
              userId: newOwnerId,
              status: MembershipStatus.ACTIVE,
            },
            lock: { mode: 'pessimistic_write' },
          });

          if (!newOwner) {
            throw new BadRequestException('New owner must be an active member');
          }

          // Demote current owner to co-admin
          currentOwner.role = HouseholdRole.CO_ADMIN;
          currentOwner.version += 1;
          await manager.save(currentOwner);

          // Promote new owner
          newOwner.role = HouseholdRole.OWNER;
          newOwner.version += 1;
          await manager.save(newOwner);

          // Update household
          await manager.update(
            Household,
            { id: householdId },
            {
              createdBy: newOwnerId,
            },
          );

          // Invalidate cache
          await this.invalidateHouseholdCache(householdId);

          // Emit events
          this.eventEmitter.emit('household.ownership_transferred', {
            householdId,
            oldOwnerId: currentOwnerId,
            newOwnerId,
          });

          // Audit log
          await this.auditService.log({
            householdId,
            userId: currentOwnerId,
            action: AuditAction.OWNERSHIP_TRANSFERRED,
            entityType: 'household',
            entityId: householdId,
          });
        },
      );
    } finally {
      await lock.release();
    }
  }

  /**
   * Get membership with caching
   */
  async getMembership(householdId: string, userId: string): Promise<HouseholdMembership | null> {
    const cacheKey = `membership:${householdId}:${userId}`;
    const cached = await this.cacheManager.get<HouseholdMembership>(cacheKey);
    if (cached) return cached;

    const membership = await this.membershipRepo.findOne({
      where: {
        householdId,
        userId,
        status: MembershipStatus.ACTIVE,
      },
      relations: ['user'],
    });

    if (membership) {
      // Cache for 5 minutes
      await this.cacheManager.set(cacheKey, membership, 300000);
    }

    return membership;
  }

  /**
   * Invalidate all caches for a household
   */
  private async invalidateHouseholdCache(householdId: string): Promise<void> {
    // Get all members to invalidate their caches
    const memberships = await this.membershipRepo.find({
      where: { householdId },
      select: ['userId'],
    });

    const keys = [
      `household:${householdId}`,
      ...memberships.flatMap((m) => [
        `household:${householdId}:${m.userId}`,
        `membership:${householdId}:${m.userId}`,
        `user:${m.userId}:households`,
      ]),
    ];

    await Promise.all(keys.map((key) => this.cacheManager.del(key)));
  }

  /**
   * Check if user is admin
   */
  async isAdmin(householdId: string, userId: string): Promise<boolean> {
    const membership = await this.getMembership(householdId, userId);
    return membership && [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(membership.role);
  }

  /**
   * Get household financial summary
   */
  async getHouseholdSummary(
    householdId: string,
    userId: string,
  ): Promise<{
    household: Household;
    memberCount: number;
    accountCount: number;
    totalBalance: number;
    totalIncome: number;
    totalExpenses: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    recentTransactions: Transaction[];
  }> {
    const membership = await this.getMembership(householdId, userId);
    if (!membership) {
      throw new NotFoundException('Household not found');
    }

    const household = await this.householdRepo.findOne({
      where: { id: householdId, deletedAt: IsNull() },
    });

    if (!household) {
      throw new NotFoundException('Household not found');
    }

    const memberCount = await this.membershipRepo.count({
      where: { householdId, status: MembershipStatus.ACTIVE },
    });

    const accountCount = await this.householdRepo.manager.count(HouseholdAccount, {
      where: { householdId, removedAt: IsNull() },
    });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const householdAccountIds = await this.householdRepo.manager.find(HouseholdAccount, {
      where: { householdId, removedAt: IsNull(), includeInHouseholdTotals: true },
      select: ['accountId'],
    });

    const accountIds = householdAccountIds.map((ha) => ha.accountId);

    if (accountIds.length === 0) {
      return {
        household,
        memberCount,
        accountCount: 0,
        totalBalance: 0,
        totalIncome: 0,
        totalExpenses: 0,
        monthlyIncome: 0,
        monthlyExpenses: 0,
        recentTransactions: [],
      };
    }

    const [totals, monthlyTotals, recentTransactions] = await Promise.all([
      this.transactionRepository
        .createQueryBuilder('t')
        .select("SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END)", 'totalIncome')
        .addSelect("SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount ELSE 0 END)", 'totalExpenses')
        .addSelect('SUM(t.amount)', 'totalBalance')
        .where('t.accountId IN (:...accountIds)', { accountIds })
        .andWhere('t.status = :status', { status: 'COMPLETED' })
        .getRawOne(),
      this.transactionRepository
        .createQueryBuilder('t')
        .select("SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END)", 'monthlyIncome')
        .addSelect("SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount ELSE 0 END)", 'monthlyExpenses')
        .where('t.accountId IN (:...accountIds)', { accountIds })
        .andWhere('t.status = :status', { status: 'COMPLETED' })
        .andWhere('t.date >= :startOfMonth', { startOfMonth })
        .getRawOne(),
      this.transactionRepository.find({
        where: { accountId: In(accountIds) },
        relations: ['category', 'account'],
        order: { date: 'DESC', createdAt: 'DESC' },
        take: 10,
      }),
    ]);

    return {
      household,
      memberCount,
      accountCount,
      totalBalance: totals?.totalBalance ? parseFloat(totals.totalBalance) : 0,
      totalIncome: totals?.totalIncome ? parseFloat(totals.totalIncome) : 0,
      totalExpenses: totals?.totalExpenses ? parseFloat(totals.totalExpenses) : 0,
      monthlyIncome: monthlyTotals?.monthlyIncome ? parseFloat(monthlyTotals.monthlyIncome) : 0,
      monthlyExpenses: monthlyTotals?.monthlyExpenses
        ? parseFloat(monthlyTotals.monthlyExpenses)
        : 0,
      recentTransactions,
    };
  }
}
