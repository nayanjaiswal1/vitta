import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In, IsNull } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  TransactionPrivacyRule,
  PrivacyRuleType,
} from '../entities/transaction-privacy-rule.entity';
import { HouseholdMembership, HouseholdRole, MembershipStatus } from '../entities/household-membership.entity';
import { Transaction } from '@modules/transactions/entities/transaction.entity';
import { CreatePrivacyRuleDto } from '../dto/create-privacy-rule.dto';
import { RedisLockService } from '@common/services/redis-lock.service';
import { AuditService } from '@modules/audit/services/audit.service';
import DataLoader from 'dataloader';

export interface VisibleTransaction extends Transaction {
  isMasked: boolean;
  canEdit: boolean;
}

export interface PrivacyResolution {
  isHidden: boolean;
  isMasked: boolean;
  rule: TransactionPrivacyRule | null;
}

@Injectable()
export class PrivacyService {
  private privacyRuleLoader: DataLoader<string, TransactionPrivacyRule[]>;

  constructor(
    @InjectRepository(TransactionPrivacyRule)
    private privacyRuleRepo: Repository<TransactionPrivacyRule>,
    @InjectRepository(HouseholdMembership)
    private membershipRepo: Repository<HouseholdMembership>,
    @InjectRepository(Transaction)
    private transactionRepo: Repository<Transaction>,
    private dataSource: DataSource,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
    private eventEmitter: EventEmitter2,
    private redisLockService: RedisLockService,
    private auditService: AuditService,
  ) {
    // DataLoader for batch loading privacy rules
    this.privacyRuleLoader = new DataLoader(async (transactionIds: readonly string[]) => {
      const rules = await this.privacyRuleRepo.find({
        where: { transactionId: In([...transactionIds]) },
      });

      // Group by transaction ID
      const rulesByTransaction = new Map<string, TransactionPrivacyRule[]>();
      rules.forEach((rule) => {
        const existing = rulesByTransaction.get(rule.transactionId) || [];
        rulesByTransaction.set(rule.transactionId, [...existing, rule]);
      });

      // Return in same order as input
      return transactionIds.map((id) => rulesByTransaction.get(id) || []);
    });
  }

  /**
   * Create or update privacy rule for transaction
   */
  async createOrUpdate(
    dto: CreatePrivacyRuleDto,
    userId: string,
    householdId: string,
  ): Promise<TransactionPrivacyRule> {
    const lockKey = `transaction:${dto.transactionId}:privacy`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Verify user has permission
        const membership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId, status: MembershipStatus.ACTIVE },
        });

        if (!membership) {
          throw new ForbiddenException('Not a member of this household');
        }

        // Verify transaction exists and belongs to household
        const transaction = await manager.findOne(Transaction, {
          where: { id: dto.transactionId },
          relations: ['account'],
        });

        if (!transaction) {
          throw new NotFoundException('Transaction not found');
        }

        // Check if transaction is in household account
        const householdAccount = await manager.query(
          `
          SELECT 1 FROM household_accounts
          WHERE household_id = $1 AND account_id = $2
        `,
          [householdId, transaction.accountId],
        );

        if (!householdAccount.length) {
          throw new ForbiddenException('Transaction not in household');
        }

        // Check permission: owner of transaction or admin
        const isAdmin = [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(
          membership.role,
        );
        const isOwner = transaction.userId === userId;

        if (!isOwner && !isAdmin) {
          throw new ForbiddenException('Can only hide your own transactions');
        }

        // Check for existing rule
        const existingRule = await manager.findOne(TransactionPrivacyRule, {
          where: {
            transactionId: dto.transactionId,
            householdId,
          },
        });

        let rule: TransactionPrivacyRule;

        if (existingRule) {
          // Update existing
          Object.assign(existingRule, dto);
          rule = await manager.save(existingRule);
        } else {
          // Create new
          rule = manager.create(TransactionPrivacyRule, {
            ...dto,
            householdId,
            createdBy: userId,
          });
          rule = await manager.save(rule);
        }

        // Invalidate cache
        await this.invalidatePrivacyCache(householdId, dto.transactionId);

        // Emit event
        this.eventEmitter.emit('household.privacy_rule_created', {
          householdId,
          transactionId: dto.transactionId,
          userId,
        });

        // Audit log (without leaking transaction details)
        await this.auditService.log({
          householdId,
          actorId: userId,
          action: 'PRIVACY_RULE_CREATED',
          resourceType: 'transaction',
          resourceId: dto.transactionId,
          metadata: {
            type: dto.type,
            hiddenFromCount: dto.hiddenFrom.length,
          },
        });

        return rule;
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Remove privacy rule
   */
  async remove(
    transactionId: string,
    userId: string,
    householdId: string,
  ): Promise<void> {
    const lockKey = `transaction:${transactionId}:privacy`;
    const lock = await this.redisLockService.acquire(lockKey, 5000);

    try {
      await this.dataSource.transaction(async (manager) => {
        // Verify membership
        const membership = await manager.findOne(HouseholdMembership, {
          where: { householdId, userId, status: MembershipStatus.ACTIVE },
        });

        if (!membership) {
          throw new ForbiddenException('Not a member of this household');
        }

        // Find rule
        const rule = await manager.findOne(TransactionPrivacyRule, {
          where: { transactionId, householdId },
        });

        if (!rule) {
          throw new NotFoundException('Privacy rule not found');
        }

        // Check permission: creator or admin
        const isAdmin = [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(
          membership.role,
        );
        const isCreator = rule.createdBy === userId;

        if (!isCreator && !isAdmin) {
          throw new ForbiddenException('Can only remove rules you created');
        }

        // Delete rule
        await manager.remove(rule);

        // Invalidate cache
        await this.invalidatePrivacyCache(householdId, transactionId);

        // Emit event
        this.eventEmitter.emit('household.privacy_rule_removed', {
          householdId,
          transactionId,
          userId,
        });

        // Audit log
        await this.auditService.log({
          householdId,
          actorId: userId,
          action: 'PRIVACY_RULE_REMOVED',
          resourceType: 'transaction',
          resourceId: transactionId,
        });
      });
    } finally {
      await lock.release();
    }
  }

  /**
   * Resolve privacy for a transaction
   */
  async resolvePrivacy(
    transactionId: string,
    userId: string,
    householdId: string,
  ): Promise<PrivacyResolution> {
    const cacheKey = `privacy:${householdId}:${transactionId}:${userId}`;
    const cached = await this.cacheManager.get<PrivacyResolution>(cacheKey);
    if (cached) return cached;

    // Get user's membership
    const membership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (!membership) {
      return { isHidden: true, isMasked: false, rule: null };
    }

    // Get privacy rules (using DataLoader)
    const rules = await this.privacyRuleLoader.load(transactionId);

    // Check if expired
    const activeRules = rules.filter(
      (r) => !r.expiresAt || r.expiresAt > new Date(),
    );

    if (!activeRules.length) {
      const result = { isHidden: false, isMasked: false, rule: null };
      await this.cacheManager.set(cacheKey, result, 300000); // 5 min
      return result;
    }

    // Sort by precedence (transaction-level rules first)
    const sortedRules = activeRules.sort((a, b) => {
      // More restrictive types have higher precedence
      const precedence = {
        [PrivacyRuleType.FULLY_HIDDEN]: 3,
        [PrivacyRuleType.MASKED_DETAILS]: 2,
        [PrivacyRuleType.CATEGORY_ONLY]: 1,
        [PrivacyRuleType.TEMPORARY_HIDDEN]: 3,
      };
      return precedence[b.type] - precedence[a.type];
    });

    // Check if user is in hidden list
    for (const rule of sortedRules) {
      if (rule.hiddenFrom.includes(userId)) {
        // Admins can see through member-created rules (not their own)
        const isAdmin = [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(
          membership.role,
        );
        if (isAdmin && rule.createdBy !== userId) {
          continue; // Skip this rule
        }

        const result = {
          isHidden: rule.type === PrivacyRuleType.FULLY_HIDDEN,
          isMasked:
            rule.type === PrivacyRuleType.MASKED_DETAILS ||
            rule.type === PrivacyRuleType.CATEGORY_ONLY,
          rule,
        };

        await this.cacheManager.set(cacheKey, result, 300000);
        return result;
      }
    }

    const result = { isHidden: false, isMasked: false, rule: null };
    await this.cacheManager.set(cacheKey, result, 300000);
    return result;
  }

  /**
   * Get visible transactions for user with privacy applied
   */
  async getVisibleTransactions(
    transactionIds: string[],
    userId: string,
    householdId: string,
  ): Promise<VisibleTransaction[]> {
    if (!transactionIds.length) return [];

    // Get membership
    const membership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (!membership) {
      return [];
    }

    const isAdmin = [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(
      membership.role,
    );

    // Batch load transactions
    const transactions = await this.transactionRepo.find({
      where: { id: In(transactionIds) },
      relations: ['category', 'account'],
    });

    // Batch resolve privacy
    const privacyResolutions = await Promise.all(
      transactions.map((t) => this.resolvePrivacy(t.id, userId, householdId)),
    );

    // Filter and map
    const visibleTransactions: VisibleTransaction[] = [];

    for (let i = 0; i < transactions.length; i++) {
      const transaction = transactions[i];
      const privacy = privacyResolutions[i];

      if (privacy.isHidden) {
        continue; // Skip fully hidden transactions
      }

      const canEdit = transaction.userId === userId || isAdmin;

      if (privacy.isMasked && privacy.rule) {
        // Apply masking
        const masked = { ...transaction } as VisibleTransaction;

        if (privacy.rule.maskingOptions?.aliasDescription) {
          masked.description = privacy.rule.maskingOptions.aliasDescription;
        }

        if (privacy.rule.maskingOptions?.showPartialAmount) {
          masked.amount = Math.round(transaction.amount / 100) * 100;
        }

        if (!privacy.rule.maskingOptions?.showCategory) {
          masked.categoryId = null;
          masked.category = null;
        }

        masked.isMasked = true;
        masked.canEdit = canEdit;

        visibleTransactions.push(masked);
      } else {
        // No masking
        visibleTransactions.push({
          ...transaction,
          isMasked: false,
          canEdit,
        } as VisibleTransaction);
      }
    }

    return visibleTransactions;
  }

  /**
   * Build visibility query (for complex queries)
   */
  buildVisibilityQuery(householdId: string, userId: string) {
    return this.dataSource
      .createQueryBuilder(Transaction, 't')
      .innerJoin('household_accounts', 'ha', 't.accountId = ha.account_id')
      .where('ha.household_id = :householdId', { householdId })
      // Account visibility
      .andWhere(
        `(
        ha.sharing_type = 'FULLY_SHARED'
        OR :userId = ANY(ha.visible_to)
      )`,
        { userId },
      )
      .andWhere('NOT (:userId = ANY(ha.hidden_from))', { userId })
      // Transaction privacy
      .leftJoin(
        'transaction_privacy_rules',
        'tpr',
        't.id = tpr.transaction_id AND tpr.household_id = :householdId',
      )
      .andWhere(
        `(
        tpr.id IS NULL
        OR NOT (:userId = ANY(tpr.hidden_from))
        OR tpr.expires_at < NOW()
      )`,
        { userId },
      );
  }

  /**
   * List hidden transactions (for privacy settings page)
   */
  async listHiddenTransactions(
    householdId: string,
    userId: string,
  ): Promise<TransactionPrivacyRule[]> {
    // Verify user is admin or created the rule
    const membership = await this.membershipRepo.findOne({
      where: { householdId, userId, status: MembershipStatus.ACTIVE },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of this household');
    }

    const isAdmin = [HouseholdRole.OWNER, HouseholdRole.CO_ADMIN].includes(
      membership.role,
    );

    const query = this.privacyRuleRepo
      .createQueryBuilder('rule')
      .where('rule.householdId = :householdId', { householdId })
      .andWhere(':userId = ANY(rule.hidden_from)', { userId })
      .leftJoinAndSelect('rule.transaction', 'transaction');

    if (!isAdmin) {
      // Non-admins only see rules they created
      query.andWhere('rule.createdBy = :userId', { userId });
    }

    return query.getMany();
  }

  /**
   * Invalidate privacy cache
   */
  private async invalidatePrivacyCache(
    householdId: string,
    transactionId: string,
  ): Promise<void> {
    // Get all household members
    const members = await this.membershipRepo.find({
      where: { householdId, status: MembershipStatus.ACTIVE },
      select: ['userId'],
    });

    const keys = members.map(
      (m) => `privacy:${householdId}:${transactionId}:${m.userId}`,
    );

    await Promise.all(keys.map((key) => this.cacheManager.del(key)));

    // Clear DataLoader cache
    this.privacyRuleLoader.clear(transactionId);
  }
}
