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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrivacyService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const cache_manager_1 = require("@nestjs/cache-manager");
const event_emitter_1 = require("@nestjs/event-emitter");
const transaction_privacy_rule_entity_1 = require("../entities/transaction-privacy-rule.entity");
const household_membership_entity_1 = require("../entities/household-membership.entity");
const transaction_entity_1 = require("../../../database/entities/transaction.entity");
const redis_lock_service_1 = require("../../../common/services/redis-lock.service");
const audit_service_1 = require("../../audit/services/audit.service");
const dataloader_1 = __importDefault(require("dataloader"));
const entities_1 = require("../../../database/entities");
let PrivacyService = class PrivacyService {
    constructor(privacyRuleRepo, membershipRepo, transactionRepo, dataSource, cacheManager, eventEmitter, redisLockService, auditService) {
        this.privacyRuleRepo = privacyRuleRepo;
        this.membershipRepo = membershipRepo;
        this.transactionRepo = transactionRepo;
        this.dataSource = dataSource;
        this.cacheManager = cacheManager;
        this.eventEmitter = eventEmitter;
        this.redisLockService = redisLockService;
        this.auditService = auditService;
        this.privacyRuleLoader = new dataloader_1.default(async (transactionIds) => {
            const rules = await this.privacyRuleRepo.find({
                where: { transactionId: (0, typeorm_2.In)([...transactionIds]) },
            });
            const rulesByTransaction = new Map();
            rules.forEach((rule) => {
                const existing = rulesByTransaction.get(rule.transactionId) || [];
                rulesByTransaction.set(rule.transactionId, [...existing, rule]);
            });
            return transactionIds.map((id) => rulesByTransaction.get(id) || []);
        });
    }
    async createOrUpdate(dto, userId, householdId) {
        const lockKey = `transaction:${dto.transactionId}:privacy`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            return await this.dataSource.transaction(async (manager) => {
                const membership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!membership) {
                    throw new common_1.ForbiddenException('Not a member of this household');
                }
                const transaction = await manager.findOne(transaction_entity_1.Transaction, {
                    where: { id: dto.transactionId },
                    relations: ['account'],
                });
                if (!transaction) {
                    throw new common_1.NotFoundException('Transaction not found');
                }
                const householdAccount = await manager.query(`
          SELECT 1 FROM household_accounts
          WHERE household_id = $1 AND account_id = $2
        `, [householdId, transaction.accountId]);
                if (!householdAccount.length) {
                    throw new common_1.ForbiddenException('Transaction not in household');
                }
                const isAdmin = [household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role);
                const isOwner = transaction.userId === userId;
                if (!isOwner && !isAdmin) {
                    throw new common_1.ForbiddenException('Can only hide your own transactions');
                }
                const existingRule = await manager.findOne(transaction_privacy_rule_entity_1.TransactionPrivacyRule, {
                    where: {
                        transactionId: dto.transactionId,
                        householdId,
                    },
                });
                let rule;
                if (existingRule) {
                    Object.assign(existingRule, dto);
                    rule = await manager.save(existingRule);
                }
                else {
                    rule = manager.create(transaction_privacy_rule_entity_1.TransactionPrivacyRule, {
                        ...dto,
                        householdId,
                        createdBy: userId,
                    });
                    rule = await manager.save(rule);
                }
                await this.invalidatePrivacyCache(householdId, dto.transactionId);
                this.eventEmitter.emit('household.privacy_rule_created', {
                    householdId,
                    transactionId: dto.transactionId,
                    userId,
                });
                await this.auditService.log({
                    householdId,
                    userId,
                    action: entities_1.AuditAction.CREATE,
                    entityType: 'transaction',
                    entityId: dto.transactionId,
                });
                return rule;
            });
        }
        finally {
            await lock.release();
        }
    }
    async remove(transactionId, userId, householdId) {
        const lockKey = `transaction:${transactionId}:privacy`;
        const lock = await this.redisLockService.acquire(lockKey, 5000);
        try {
            await this.dataSource.transaction(async (manager) => {
                const membership = await manager.findOne(household_membership_entity_1.HouseholdMembership, {
                    where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
                });
                if (!membership) {
                    throw new common_1.ForbiddenException('Not a member of this household');
                }
                const rule = await manager.findOne(transaction_privacy_rule_entity_1.TransactionPrivacyRule, {
                    where: { transactionId, householdId },
                });
                if (!rule) {
                    throw new common_1.NotFoundException('Privacy rule not found');
                }
                const isAdmin = [household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role);
                const isCreator = rule.createdBy === userId;
                if (!isCreator && !isAdmin) {
                    throw new common_1.ForbiddenException('Can only remove rules you created');
                }
                await manager.remove(rule);
                await this.invalidatePrivacyCache(householdId, transactionId);
                this.eventEmitter.emit('household.privacy_rule_removed', {
                    householdId,
                    transactionId,
                    userId,
                });
                await this.auditService.log({
                    householdId,
                    userId,
                    action: entities_1.AuditAction.DELETE,
                    entityType: 'transaction',
                    entityId: transactionId,
                });
            });
        }
        finally {
            await lock.release();
        }
    }
    async resolvePrivacy(transactionId, userId, householdId) {
        const cacheKey = `privacy:${householdId}:${transactionId}:${userId}`;
        const cached = await this.cacheManager.get(cacheKey);
        if (cached)
            return cached;
        const membership = await this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        if (!membership) {
            return { isHidden: true, isMasked: false, rule: null };
        }
        const rules = await this.privacyRuleLoader.load(transactionId);
        const activeRules = rules.filter((r) => !r.expiresAt || r.expiresAt > new Date());
        if (!activeRules.length) {
            const result = { isHidden: false, isMasked: false, rule: null };
            await this.cacheManager.set(cacheKey, result, 300000);
            return result;
        }
        const sortedRules = activeRules.sort((a, b) => {
            const precedence = {
                [transaction_privacy_rule_entity_1.PrivacyRuleType.FULLY_HIDDEN]: 3,
                [transaction_privacy_rule_entity_1.PrivacyRuleType.MASKED_DETAILS]: 2,
                [transaction_privacy_rule_entity_1.PrivacyRuleType.CATEGORY_ONLY]: 1,
                [transaction_privacy_rule_entity_1.PrivacyRuleType.TEMPORARY_HIDDEN]: 3,
            };
            return precedence[b.type] - precedence[a.type];
        });
        for (const rule of sortedRules) {
            if (rule.hiddenFrom.includes(userId)) {
                const isAdmin = [household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role);
                if (isAdmin && rule.createdBy !== userId) {
                    continue;
                }
                const result = {
                    isHidden: rule.type === transaction_privacy_rule_entity_1.PrivacyRuleType.FULLY_HIDDEN,
                    isMasked: rule.type === transaction_privacy_rule_entity_1.PrivacyRuleType.MASKED_DETAILS ||
                        rule.type === transaction_privacy_rule_entity_1.PrivacyRuleType.CATEGORY_ONLY,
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
    async getVisibleTransactions(transactionIds, userId, householdId) {
        if (!transactionIds.length)
            return [];
        const membership = await this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        if (!membership) {
            return [];
        }
        const isAdmin = [household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role);
        const transactions = await this.transactionRepo.find({
            where: { id: (0, typeorm_2.In)(transactionIds) },
            relations: ['category', 'account'],
        });
        const privacyResolutions = await Promise.all(transactions.map((t) => this.resolvePrivacy(t.id, userId, householdId)));
        const visibleTransactions = [];
        for (let i = 0; i < transactions.length; i++) {
            const transaction = transactions[i];
            const privacy = privacyResolutions[i];
            if (privacy.isHidden) {
                continue;
            }
            const canEdit = transaction.userId === userId || isAdmin;
            if (privacy.isMasked && privacy.rule) {
                const masked = { ...transaction };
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
            }
            else {
                visibleTransactions.push({
                    ...transaction,
                    isMasked: false,
                    canEdit,
                });
            }
        }
        return visibleTransactions;
    }
    buildVisibilityQuery(householdId, userId) {
        return (this.dataSource
            .createQueryBuilder(transaction_entity_1.Transaction, 't')
            .innerJoin('household_accounts', 'ha', 't.accountId = ha.account_id')
            .where('ha.household_id = :householdId', { householdId })
            .andWhere(`(
        ha.sharing_type = 'FULLY_SHARED'
        OR :userId = ANY(ha.visible_to)
      )`, { userId })
            .andWhere('NOT (:userId = ANY(ha.hidden_from))', { userId })
            .leftJoin('transaction_privacy_rules', 'tpr', 't.id = tpr.transaction_id AND tpr.household_id = :householdId')
            .andWhere(`(
        tpr.id IS NULL
        OR NOT (:userId = ANY(tpr.hidden_from))
        OR tpr.expires_at < NOW()
      )`, { userId }));
    }
    async listHiddenTransactions(householdId, userId) {
        const membership = await this.membershipRepo.findOne({
            where: { householdId, userId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
        });
        if (!membership) {
            throw new common_1.ForbiddenException('Not a member of this household');
        }
        const isAdmin = [household_membership_entity_1.HouseholdRole.OWNER, household_membership_entity_1.HouseholdRole.CO_ADMIN].includes(membership.role);
        const query = this.privacyRuleRepo
            .createQueryBuilder('rule')
            .where('rule.householdId = :householdId', { householdId })
            .andWhere(':userId = ANY(rule.hidden_from)', { userId })
            .leftJoinAndSelect('rule.transaction', 'transaction');
        if (!isAdmin) {
            query.andWhere('rule.createdBy = :userId', { userId });
        }
        return query.getMany();
    }
    async invalidatePrivacyCache(householdId, transactionId) {
        const members = await this.membershipRepo.find({
            where: { householdId, status: household_membership_entity_1.MembershipStatus.ACTIVE },
            select: ['userId'],
        });
        const keys = members.map((m) => `privacy:${householdId}:${transactionId}:${m.userId}`);
        await Promise.all(keys.map((key) => this.cacheManager.del(key)));
        this.privacyRuleLoader.clear(transactionId);
    }
};
exports.PrivacyService = PrivacyService;
exports.PrivacyService = PrivacyService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(transaction_privacy_rule_entity_1.TransactionPrivacyRule)),
    __param(1, (0, typeorm_1.InjectRepository)(household_membership_entity_1.HouseholdMembership)),
    __param(2, (0, typeorm_1.InjectRepository)(transaction_entity_1.Transaction)),
    __param(4, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource, Object, event_emitter_1.EventEmitter2,
        redis_lock_service_1.RedisLockService,
        audit_service_1.AuditService])
], PrivacyService);
//# sourceMappingURL=privacy.service.js.map