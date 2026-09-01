import { Job } from 'bull';
import { Repository } from 'typeorm';
import { Transaction } from '@database/entities';
import { AuditService } from '../audit/audit.service';
import { TransactionPatternService } from './transaction-pattern.service';
import { AuditAction } from '@database/entities';
export declare const TRANSACTION_JOBS_QUEUE = "transaction-jobs";
export interface PatternLearningJob {
    transactionId: string;
}
export interface AuditLogJob {
    userId: string;
    action: AuditAction;
    transactionId: string;
    oldValues: Record<string, unknown> | null;
    newValues: Record<string, unknown> | null;
    description: string;
}
export declare class TransactionJobsProcessor {
    private transactionRepository;
    private patternService;
    private auditService;
    private readonly logger;
    constructor(transactionRepository: Repository<Transaction>, patternService: TransactionPatternService, auditService: AuditService);
    handlePatternLearning(job: Job<PatternLearningJob>): Promise<{
        success: boolean;
        reason: string;
        error?: undefined;
    } | {
        success: boolean;
        reason?: undefined;
        error?: undefined;
    } | {
        success: boolean;
        error: string;
        reason?: undefined;
    }>;
    handleAuditLog(job: Job<AuditLogJob>): Promise<{
        success: boolean;
    }>;
    handleBatchAuditLog(job: Job<{
        logs: AuditLogJob[];
    }>): Promise<{
        success: boolean;
        count: number;
    }>;
}
