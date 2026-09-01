import { Repository, DataSource } from 'typeorm';
import { Cache } from 'cache-manager';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TransactionPrivacyRule } from '../entities/transaction-privacy-rule.entity';
import { HouseholdMembership } from '../entities/household-membership.entity';
import { Transaction } from '@database/entities/transaction.entity';
import { CreatePrivacyRuleDto } from '../dto/create-privacy-rule.dto';
import { RedisLockService } from '@common/services/redis-lock.service';
import { AuditService } from '@modules/audit/services/audit.service';
export interface VisibleTransaction extends Transaction {
    isMasked: boolean;
    canEdit: boolean;
}
export interface PrivacyResolution {
    isHidden: boolean;
    isMasked: boolean;
    rule: TransactionPrivacyRule | null;
}
export declare class PrivacyService {
    private privacyRuleRepo;
    private membershipRepo;
    private transactionRepo;
    private dataSource;
    private cacheManager;
    private eventEmitter;
    private redisLockService;
    private auditService;
    private privacyRuleLoader;
    constructor(privacyRuleRepo: Repository<TransactionPrivacyRule>, membershipRepo: Repository<HouseholdMembership>, transactionRepo: Repository<Transaction>, dataSource: DataSource, cacheManager: Cache, eventEmitter: EventEmitter2, redisLockService: RedisLockService, auditService: AuditService);
    createOrUpdate(dto: CreatePrivacyRuleDto, userId: string, householdId: string): Promise<TransactionPrivacyRule>;
    remove(transactionId: string, userId: string, householdId: string): Promise<void>;
    resolvePrivacy(transactionId: string, userId: string, householdId: string): Promise<PrivacyResolution>;
    getVisibleTransactions(transactionIds: string[], userId: string, householdId: string): Promise<VisibleTransaction[]>;
    buildVisibilityQuery(householdId: string, userId: string): import("typeorm").SelectQueryBuilder<Transaction>;
    listHiddenTransactions(householdId: string, userId: string): Promise<TransactionPrivacyRule[]>;
    private invalidatePrivacyCache;
}
