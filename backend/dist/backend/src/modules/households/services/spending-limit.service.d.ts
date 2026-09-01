import { Repository, DataSource } from 'typeorm';
import { Cache } from 'cache-manager';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SpendingLimit } from '../entities/spending-limit.entity';
import { HouseholdMembership } from '../entities/household-membership.entity';
import { CreateSpendingLimitDto } from '../dto/create-spending-limit.dto';
import { UpdateSpendingLimitDto } from '../dto/update-spending-limit.dto';
import { RedisLockService } from '@common/services/redis-lock.service';
import { AuditService } from '@modules/audit/services/audit.service';
import { NotificationService } from '@modules/notifications/services/notification.service';
export interface ValidationResult {
    allowed: boolean;
    warning?: string;
    reason?: string;
    limitId?: string;
    currentSpend?: number;
    limitAmount?: number;
    percentageUsed?: number;
}
export declare class SpendingLimitService {
    private limitRepo;
    private membershipRepo;
    private dataSource;
    private cacheManager;
    private eventEmitter;
    private redisLockService;
    private auditService;
    private notificationService;
    constructor(limitRepo: Repository<SpendingLimit>, membershipRepo: Repository<HouseholdMembership>, dataSource: DataSource, cacheManager: Cache, eventEmitter: EventEmitter2, redisLockService: RedisLockService, auditService: AuditService, notificationService: NotificationService);
    create(dto: CreateSpendingLimitDto, userId: string, householdId: string): Promise<SpendingLimit>;
    update(limitId: string, dto: UpdateSpendingLimitDto, userId: string, householdId: string): Promise<SpendingLimit>;
    delete(limitId: string, userId: string, householdId: string): Promise<void>;
    validateTransaction(amount: number, userId: string, householdId: string, categoryId?: string, accountId?: string): Promise<ValidationResult>;
    calculatePeriodSpend(limit: SpendingLimit, userId: string): Promise<number>;
    getLimitStatus(limitId: string, userId: string, householdId: string): Promise<{
        limit: SpendingLimit;
        currentSpend: number;
        remainingAmount: number;
        percentageUsed: number;
    }>;
    findAll(householdId: string, userId: string): Promise<SpendingLimit[]>;
    refreshLimitCaches(): Promise<void>;
    private getPeriodDates;
    private getCurrentPeriodKey;
    private invalidateLimitCache;
}
