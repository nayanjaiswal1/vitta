import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '@database/entities';
import { AuditService } from '../audit/audit.service';
import { TransactionPatternService } from './transaction-pattern.service';
import { AuditAction } from '@database/entities/audit-log.entity';

export const TRANSACTION_JOBS_QUEUE = 'transaction-jobs';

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

/**
 * Processor for transaction-related background jobs
 * Handles pattern learning, audit logging, and notifications
 */
@Processor(TRANSACTION_JOBS_QUEUE)
export class TransactionJobsProcessor {
  private readonly logger = new Logger(TransactionJobsProcessor.name);

  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    private patternService: TransactionPatternService,
    private auditService: AuditService,
  ) {}

  /**
   * Process pattern learning jobs
   * Learns from transactions to improve auto-categorization
   */
  @Process('pattern-learning')
  async handlePatternLearning(job: Job<PatternLearningJob>) {
    const { transactionId } = job.data;

    try {
      this.logger.debug(`Learning pattern from transaction ${transactionId}`);

      const transaction = await this.transactionRepository.findOne({
        where: { id: transactionId },
        relations: ['tags', 'category', 'account'],
      });

      if (!transaction) {
        this.logger.warn(`Transaction ${transactionId} not found for pattern learning`);
        return { success: false, reason: 'Transaction not found' };
      }

      await this.patternService.learnFromTransaction(transaction);

      this.logger.debug(`Successfully learned pattern from transaction ${transactionId}`);
      return { success: true };
    } catch (error) {
      this.logger.error(
        `Failed to learn pattern from transaction ${transactionId}`,
        error instanceof Error ? error.stack : String(error),
      );

      // Don't throw - we don't want to retry pattern learning failures
      // as they're not critical to the application
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  /**
   * Process audit log jobs
   * Records transaction changes for compliance and history tracking
   */
  @Process('audit-log')
  async handleAuditLog(job: Job<AuditLogJob>) {
    const { userId, action, transactionId, oldValues, newValues, description } = job.data;

    try {
      this.logger.debug(`Creating audit log for transaction ${transactionId}`);

      await this.auditService.logTransactionChange(
        userId,
        action,
        transactionId,
        oldValues,
        newValues,
        description,
      );

      this.logger.debug(`Successfully created audit log for transaction ${transactionId}`);
      return { success: true };
    } catch (error) {
      this.logger.error(
        `Failed to create audit log for transaction ${transactionId}`,
        error instanceof Error ? error.stack : String(error),
      );

      // Throw error to trigger retry - audit logs are important for compliance
      throw error;
    }
  }

  /**
   * Process batch audit log jobs
   * Efficiently handles multiple audit logs (e.g., from merge operations)
   */
  @Process('batch-audit-log')
  async handleBatchAuditLog(job: Job<{ logs: AuditLogJob[] }>) {
    const { logs } = job.data;

    try {
      this.logger.debug(`Creating ${logs.length} audit logs in batch`);

      for (const log of logs) {
        await this.auditService.logTransactionChange(
          log.userId,
          log.action,
          log.transactionId,
          log.oldValues,
          log.newValues,
          log.description,
        );
      }

      this.logger.debug(`Successfully created ${logs.length} audit logs`);
      return { success: true, count: logs.length };
    } catch (error) {
      this.logger.error(
        `Failed to create batch audit logs`,
        error instanceof Error ? error.stack : String(error),
      );

      // Throw error to trigger retry
      throw error;
    }
  }
}
