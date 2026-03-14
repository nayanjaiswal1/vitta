import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Repository, In, DataSource, EntityManager } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  Transaction,
  Account,
  TransactionLineItem,
  TransactionSource,
  TransactionSourceType,
  TransactionType,
  AuditLog,
  Tag,
} from '@database/entities';
import { TRANSACTION_CONSTANTS } from '@shared/constants/auth.constants';
import { AccountsService } from '../accounts/accounts.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@database/entities/audit-log.entity';
import { TransactionPatternService } from './transaction-pattern.service';
import {
  TRANSACTION_JOBS_QUEUE,
  PatternLearningJob,
  AuditLogJob,
} from './transaction-jobs.processor';
import {
  CreateTransactionDto,
  UpdateTransactionDto,
  TransactionFilters,
  TransactionScope,
  TransactionStatus,
  PaymentMode,
} from './dto/transaction.dto';
import { StorageService } from '@common/storage/storage.service';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { RecordTransactionSettlementDto } from './dto/record-transaction-settlement.dto';
import { TransactionCollaborationService } from './transaction-collaboration.service';

export interface CanonicalTransactionCreateInput {
  type: string;
  amount: number;
  description: string;
  date: Date;
  accountId: string;
  categoryId?: string | null;
  notes?: string;
  location?: string;
  tagIds?: string[];
  metadata?: Record<string, any>;
  status?: TransactionStatus;
  scope?: TransactionScope;
  paymentMode?: PaymentMode | null;
  reviewRequired?: boolean;
  reviewNotes?: string | null;
  lineItems?: { amount: number; categoryId?: string; description?: string }[];
  sourceType?: TransactionSourceType;
  sourceId?: string | null;
  source?: TransactionSource;
  statementId?: string | null;
  referenceNumber?: string | null;
  transferToAccountId?: string | null;
  isSelfTransfer?: boolean;
  linkedTransactionId?: string | null;
  lendBorrowId?: string | null;
  groupTransactionId?: string | null;
  idempotencyKey?: string;
}

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(TransactionLineItem)
    private lineItemRepository: Repository<TransactionLineItem>,
    @InjectRepository(DocumentProcessingResponse)
    private documentProcessingResponseRepository: Repository<DocumentProcessingResponse>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
    private accountsService: AccountsService,
    private auditService: AuditService,
    private dataSource: DataSource,
    private storageService: StorageService,
    private collaborationService: TransactionCollaborationService,
    @Inject(forwardRef(() => TransactionPatternService))
    private patternService: TransactionPatternService,
    @InjectQueue(TRANSACTION_JOBS_QUEUE)
    private transactionJobsQueue: Queue,
  ) {}

  async create(
    userId: string,
    createDto: CreateTransactionDto | CanonicalTransactionCreateInput,
  ): Promise<Transaction> {
    if (createDto.idempotencyKey) {
      const existing = await this.transactionRepository.findOne({
        where: {
          userId,
          metadata: { idempotencyKey: createDto.idempotencyKey } as any,
        },
      });
      if (existing) {
        return this.serializeTransactionView(existing) as unknown as Transaction;
      }
    }

    const createdIds = await this.dataSource.transaction(async (manager) => {
      const saved = await this.createCanonicalInManager(manager, userId, {
        ...createDto,
        source: TransactionSource.MANUAL,
        metadata: {
          ...createDto.metadata,
          idempotencyKey: createDto.idempotencyKey,
        },
      });
      return [saved.id];
    });

    const [created] = await this.loadTransactionsForSideEffects(userId, createdIds);
    await this.runPostCreateSideEffects(userId, [created]);
    return this.serializeTransactionView(created) as unknown as Transaction;
  }

  async createCanonicalInManager(
    manager: EntityManager,
    userId: string,
    input: CanonicalTransactionCreateInput,
    accountCache?: Map<string, Account>,
  ): Promise<Transaction> {
    const accountRepository = manager.getRepository(Account);
    const tagRepository = manager.getRepository(Tag);

    if (!Object.values(TransactionType).includes(input.type as TransactionType)) {
      throw new BadRequestException(`Invalid transaction type: ${input.type}`);
    }

    let account = accountCache?.get(input.accountId);

    if (!account) {
      account = await accountRepository.findOne({
        where: { id: input.accountId, userId },
      });
      if (accountCache && account) {
        accountCache.set(input.accountId, account);
      }
    }

    if (!account) {
      throw new BadRequestException('Account not found or access denied');
    }

    const totalAmount = input.lineItems?.length
      ? input.lineItems.reduce((sum: number, item) => sum + Number(item.amount), 0)
      : input.amount;

    const transaction = manager.create(Transaction, {
      description: input.description,
      amount: totalAmount,
      type: input.type as Transaction['type'],
      date: input.date,
      accountId: input.accountId,
      currency: account.currency || 'USD',
      categoryId: input.categoryId || null,
      notes: input.notes,
      location: input.location,
      userId,
      createdBy: userId,
      source: input.source || TransactionSource.MANUAL,
      sourceType: input.sourceType || TransactionSourceType.MANUAL,
      sourceId: input.sourceId || null,
      statementId: input.statementId || null,
      referenceNumber: input.referenceNumber || null,
      transferToAccountId: input.transferToAccountId || null,
      isSelfTransfer: input.isSelfTransfer || false,
      linkedTransactionId: input.linkedTransactionId || null,
      lendBorrowId: input.lendBorrowId || null,
      groupTransactionId: input.groupTransactionId || null,
      metadata: this.buildMetadataPatch(
        input as Partial<CreateTransactionDto & UpdateTransactionDto>,
        undefined,
        totalAmount,
        userId,
        input.type,
        account.currency,
      ),
    });

    const saved = await manager.save(transaction);

    if (input.tagIds?.length) {
      const tags = await tagRepository.find({
        where: {
          id: In(input.tagIds),
          userId,
        },
      });

      if (tags.length > 0) {
        saved.tags = tags;
        await manager.save(saved);
      }
    }

    if (input.lineItems?.length) {
      const lineItems = input.lineItems.map((item, index: number) =>
        manager.create(TransactionLineItem, {
          transactionId: saved.id,
          categoryId: item.categoryId,
          description: item.description,
          amount: item.amount,
          sortOrder: index,
        }),
      );
      await manager.save(lineItems);
    }

    const balanceChange = input.type === TransactionType.EXPENSE ? -totalAmount : totalAmount;
    await accountRepository.increment({ id: input.accountId }, 'balance', balanceChange);

    return saved;
  }

  async createBatchFromIngestion(
    userId: string,
    inputs: CanonicalTransactionCreateInput[],
  ): Promise<Transaction[]> {
    const createdIds = await this.dataSource.transaction(async (manager) => {
      const accountCache = new Map<string, Account>();
      const savedTransactions: Transaction[] = [];

      for (const input of inputs) {
        const saved = await this.createCanonicalInManager(manager, userId, input, accountCache);
        savedTransactions.push(saved);
      }

      return savedTransactions.map((transaction) => transaction.id);
    });

    const created = await this.loadTransactionsForSideEffects(userId, createdIds);
    await this.runPostCreateSideEffects(userId, created);
    return Promise.all(
      created.map((transaction) => this.serializeTransactionView(transaction)),
    ) as unknown as Transaction[];
  }

  async removeStatementTransactions(userId: string, statementId: string): Promise<number> {
    const removedTransactions = await this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);
      const accountRepo = manager.getRepository(Account);

      const transactions = await transactionRepo.find({
        where: { userId, statementId, isDeleted: false },
      });

      for (const transaction of transactions) {
        const balanceChange =
          transaction.type === TransactionType.EXPENSE
            ? -Number(transaction.amount)
            : Number(transaction.amount);
        await accountRepo.increment({ id: transaction.accountId }, 'balance', -balanceChange);
        transaction.isDeleted = true;
        transaction.updatedBy = userId;
      }

      if (transactions.length > 0) {
        await transactionRepo.save(transactions);
      }

      return transactions.map((transaction) => ({
        id: transaction.id,
        description: transaction.description,
      }));
    });

    await Promise.all(
      removedTransactions.map((transaction) =>
        this.auditService.logTransactionChange(
          userId,
          AuditAction.DELETE,
          transaction.id,
          null,
          null,
          `Deleted statement-linked transaction: ${transaction.description || 'Untitled'}`,
        ),
      ),
    );

    return removedTransactions.length;
  }

  async findAll(userId: string, filters?: TransactionFilters) {
    const { MAX_LIMIT, DEFAULT_LIMIT } = TRANSACTION_CONSTANTS;

    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.account', 'account')
      .leftJoinAndSelect('transaction.category', 'category')
      .leftJoinAndSelect('transaction.tags', 'tags')
      .leftJoinAndSelect('transaction.lineItems', 'lineItems')
      .leftJoinAndSelect('lineItems.category', 'lineItemCategory')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.isDeleted = :isDeleted', { isDeleted: false });

    if (filters?.startDate && filters?.endDate) {
      queryBuilder.andWhere('transaction.date BETWEEN :startDate AND :endDate', {
        startDate: new Date(filters.startDate),
        endDate: new Date(filters.endDate),
      });
    }

    if (filters?.type) {
      queryBuilder.andWhere('transaction.type = :type', { type: filters.type });
    }

    if (filters?.categoryId) {
      queryBuilder.andWhere('transaction.categoryId = :categoryId', {
        categoryId: filters.categoryId,
      });
    }

    if (filters?.accountId) {
      queryBuilder.andWhere('transaction.accountId = :accountId', { accountId: filters.accountId });
    }

    if (filters?.statementId) {
      queryBuilder.andWhere('transaction.statementId = :statementId', {
        statementId: filters.statementId,
      });
    }

    if (filters?.source) {
      queryBuilder.andWhere('transaction.source = :source', { source: filters.source });
    }

    if (filters?.hideSelfTransfers === 'true' || filters?.hideSelfTransfers === true) {
      queryBuilder.andWhere('transaction.isSelfTransfer = :isSelfTransfer', {
        isSelfTransfer: false,
      });
    }

    if (filters?.search) {
      queryBuilder.andWhere(
        '(transaction.description ILIKE :search OR category.name ILIKE :search OR account.name ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    const sortField = filters?.sortBy || 'date';
    const sortOrder = filters?.sortOrder || 'DESC';
    queryBuilder.orderBy(`transaction.${sortField}`, sortOrder as 'ASC' | 'DESC');

    queryBuilder
      .take(Math.min(filters?.limit || DEFAULT_LIMIT, MAX_LIMIT))
      .skip(filters?.offset || 0);

    const transactions = await queryBuilder.getMany();

    // Batch fetch related data to avoid N+1 queries
    const transactionIds = transactions.map((t) => t.id);
    const statementIds = transactions.map((t) => t.statementId).filter((id): id is string => !!id);

    // Fetch all audit logs for these transactions in one query
    const auditLogsMap = await this.batchFetchAuditLogs(transactionIds);

    // Fetch all document summaries for these transactions in one query
    const documentSummariesMap = await this.batchFetchDocumentSummaries(statementIds);

    // Serialize with pre-fetched data
    return Promise.all(
      transactions.map((transaction) =>
        this.serializeTransactionViewWithData(
          transaction,
          auditLogsMap.get(transaction.id) || [],
          documentSummariesMap.get(transaction.statementId) || null,
        ),
      ),
    );
  }

  /**
   * Batch fetch audit logs for multiple transactions to avoid N+1 queries
   */
  private async batchFetchAuditLogs(transactionIds: string[]): Promise<Map<string, AuditLog[]>> {
    if (transactionIds.length === 0) {
      return new Map();
    }

    const auditLogs = await this.auditLogRepository
      .createQueryBuilder('audit')
      .where('audit.entityType = :entityType', { entityType: 'Transaction' })
      .andWhere('audit.entityId IN (:...transactionIds)', { transactionIds })
      .orderBy('audit.createdAt', 'DESC')
      .getMany();

    // Group by entityId
    const map = new Map<string, AuditLog[]>();
    for (const log of auditLogs) {
      const existing = map.get(log.entityId) || [];
      existing.push(log);
      map.set(log.entityId, existing);
    }

    // Limit to configured audit log limit per transaction
    const { AUDIT_LOG_LIMIT } = TRANSACTION_CONSTANTS;
    for (const [id, logs] of map) {
      map.set(id, logs.slice(0, AUDIT_LOG_LIMIT));
    }

    return map;
  }

  /**
   * Batch fetch document summaries for multiple transactions to avoid N+1 queries
   */
  private async batchFetchDocumentSummaries(
    statementIds: string[],
  ): Promise<Map<string, DocumentProcessingResponse | null>> {
    if (statementIds.length === 0) {
      return new Map();
    }

    const responses = await this.documentProcessingResponseRepository
      .createQueryBuilder('response')
      .where('response.requestId IN (:...statementIds)', { statementIds })
      .orderBy('response.createdAt', 'DESC')
      .getMany();

    // Keep only the most recent response per statementId
    const latestResponses = new Map<string, DocumentProcessingResponse>();
    for (const response of responses) {
      if (response.requestId && !latestResponses.has(response.requestId)) {
        latestResponses.set(response.requestId, response);
      }
    }

    return latestResponses;
  }

  async findOne(id: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId, isDeleted: false },
      relations: ['account', 'category', 'tags', 'lineItems', 'lineItems.category'],
    });
    if (!transaction) throw new NotFoundException('Transaction not found');

    const auditLogsMap = await this.batchFetchAuditLogs([id]);

    return this.serializeTransactionViewWithData(
      transaction,
      auditLogsMap.get(transaction.id) || [],
      null,
    );
  }

  async getTransactionSource(id: string, userId: string) {
    const transaction = await this.findOne(id, userId);

    if (!transaction.sourceType || transaction.sourceType === TransactionSourceType.MANUAL) {
      return {
        sourceType: TransactionSourceType.MANUAL,
        sourceId: null,
        navigationUrl: null,
      };
    }

    const navigationMap = {
      [TransactionSourceType.INVESTMENT]: `/investments/${transaction.sourceId}`,
      [TransactionSourceType.SHARED_EXPENSE]: `/shared-expenses/${transaction.sourceId}`,
      [TransactionSourceType.RECURRING]: `/recurring/${transaction.sourceId}`,
    };

    return {
      sourceType: transaction.sourceType,
      sourceId: transaction.sourceId,
      navigationUrl: navigationMap[transaction.sourceType] || null,
    };
  }

  async update(id: string, userId: string, updateDto: UpdateTransactionDto) {
    return await this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);
      const accountRepo = manager.getRepository(Account);

      // Find transaction with pessimistic lock
      const transaction = await transactionRepo.findOne({
        where: { id, userId, isDeleted: false },
        relations: ['account', 'category', 'tags'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!transaction) {
        throw new NotFoundException('Transaction not found');
      }

      this.assertVersionCompatibility(transaction, updateDto.version);

      if (
        updateDto.type !== undefined &&
        !Object.values(TransactionType).includes(updateDto.type)
      ) {
        throw new BadRequestException(`Invalid transaction type: ${updateDto.type}`);
      }

      // Store old values for audit log
      const oldValues = this.serializeTransaction(transaction);

      // Calculate balance changes atomically
      const oldBalanceChange =
        transaction.type === TransactionType.EXPENSE ? -transaction.amount : transaction.amount;
      const newAmount = updateDto.amount !== undefined ? updateDto.amount : transaction.amount;
      const newType = updateDto.type !== undefined ? updateDto.type : transaction.type;
      const newBalanceChange = newType === TransactionType.EXPENSE ? -newAmount : newAmount;
      const balanceDelta = newBalanceChange - oldBalanceChange;

      // Handle account changes
      const newAccountId =
        updateDto.accountId !== undefined ? updateDto.accountId : transaction.accountId;

      if (newAccountId !== transaction.accountId) {
        // Moving to different account: reverse from old, apply to new
        await accountRepo.increment({ id: transaction.accountId }, 'balance', -oldBalanceChange);
        await accountRepo.increment({ id: newAccountId }, 'balance', newBalanceChange);
      } else {
        // Same account: apply delta
        if (balanceDelta !== 0) {
          await accountRepo.increment({ id: transaction.accountId }, 'balance', balanceDelta);
        }
      }

      // Update transaction (exclude version field - it's used for concurrency check but not stored)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { version: _unusedVersion, ...transactionPatch } = updateDto;

      Object.assign(transaction, {
        ...transactionPatch,
        updatedBy: userId,
        metadata: this.buildMetadataPatch(
          updateDto,
          transaction.metadata || {},
          newAmount,
          userId,
          newType,
          transaction.currency,
        ),
      });
      const updated = await transactionRepo.save(transaction);

      // Queue audit log job (outside transaction to avoid deadlocks)
      const newValues = this.serializeTransaction(updated);
      await this.transactionJobsQueue.add(
        'audit-log',
        {
          userId,
          action: AuditAction.UPDATE,
          transactionId: updated.id,
          oldValues,
          newValues,
          description: `Updated transaction: ${updated.description || 'Untitled'}`,
        } as AuditLogJob,
        {
          attempts: 3, // Audit logs are important, retry on failure
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      );

      return this.findOne(updated.id, userId) as unknown as Transaction;
    });
  }

  async remove(id: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId, isDeleted: false },
      relations: ['account', 'category', 'tags'],
      lock: { mode: 'pessimistic_write' },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    // Store old values for audit log
    const oldValues = this.serializeTransaction(transaction);

    // Reverse balance change
    const balanceChange =
      transaction.type === TransactionType.EXPENSE ? -transaction.amount : transaction.amount;
    await this.accountsService.updateBalance(transaction.accountId, -balanceChange, userId);

    transaction.isDeleted = true;
    const deleted = await this.transactionRepository.save(transaction);

    // Create audit log
    await this.auditService.logTransactionChange(
      userId,
      AuditAction.DELETE,
      deleted.id,
      oldValues,
      null,
      `Deleted transaction: ${transaction.description || 'Untitled'}`,
    );

    return this.serializeTransactionView(deleted);
  }

  async bulkRemove(userId: string, ids: string[]) {
    const uniqueIds = [...new Set(ids)];

    const results = [];
    const errors = [];

    for (const id of uniqueIds) {
      try {
        const result = await this.remove(id, userId);
        results.push(result);
      } catch (error) {
        errors.push({ id, error: error.message });
      }
    }

    return {
      deletedCount: results.length,
      ids: results.map((result: any) => result.id),
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  async addAttachments(id: string, userId: string, files: Express.Multer.File[]) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId, isDeleted: false },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const storedFiles = await Promise.all(
      files.map((file) => this.storageService.storeUploadedFile(file, { folder: 'transactions' })),
    );

    const existingAttachments = this.extractAttachments(transaction.metadata);
    const nextAttachments = [
      ...existingAttachments,
      ...storedFiles.map((storedFile) => ({
        id: storedFile.storageKey,
        fileName: storedFile.fileName,
        originalFileName: storedFile.originalFileName,
        mimeType: storedFile.mimeType,
        storageKey: storedFile.storageKey,
        url: storedFile.url,
      })),
    ];

    transaction.attachments = nextAttachments.map((attachment) => attachment.storageKey);
    transaction.metadata = {
      ...(transaction.metadata || {}),
      attachments: nextAttachments,
    };

    await this.transactionRepository.save(transaction);

    await this.auditService.logTransactionChange(
      userId,
      AuditAction.UPDATE,
      transaction.id,
      null,
      { attachmentsAdded: nextAttachments.length },
      `Added ${storedFiles.length} attachment(s) to transaction: ${transaction.description}`,
    );

    return this.findOne(transaction.id, userId);
  }

  async getAttachments(id: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId, isDeleted: false },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const attachments = this.extractAttachments(transaction.metadata);
    return attachments;
  }

  async getAttachment(id: string, fileId: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId, isDeleted: false },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const attachments = this.extractAttachments(transaction.metadata);
    const attachment = attachments.find((a) => a.id === fileId || a.storageKey === fileId);

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    return attachment;
  }

  async getAttachmentUrl(id: string, fileId: string, userId: string) {
    const attachment = await this.getAttachment(id, fileId, userId);

    // Get signed URL if available
    const url = await this.storageService.getFileUrl(attachment.storageKey, 3600);

    return {
      ...attachment,
      url,
    };
  }

  async deleteAttachment(id: string, fileId: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId, isDeleted: false },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const attachments = this.extractAttachments(transaction.metadata);
    const attachmentIndex = attachments.findIndex(
      (a) => a.id === fileId || a.storageKey === fileId,
    );

    if (attachmentIndex === -1) {
      throw new NotFoundException('Attachment not found');
    }

    const [removedAttachment] = attachments.splice(attachmentIndex, 1);

    // Delete from storage
    try {
      await this.storageService.deleteFile(removedAttachment.storageKey);
    } catch (error) {
      // Continue even if storage deletion fails
      Logger.warn(`Failed to delete file from storage: ${removedAttachment.storageKey}`);
    }

    // Update transaction
    transaction.attachments = attachments.map((a) => a.storageKey);
    transaction.metadata = {
      ...(transaction.metadata || {}),
      attachments,
    };

    await this.transactionRepository.save(transaction);

    await this.auditService.logTransactionChange(
      userId,
      AuditAction.UPDATE,
      transaction.id,
      null,
      { attachmentDeleted: removedAttachment.fileName },
      `Deleted attachment: ${removedAttachment.fileName} from transaction: ${transaction.description}`,
    );

    return { success: true, deleted: removedAttachment };
  }

  private extractAttachments(metadata: Record<string, any>): any[] {
    if (!metadata || !metadata.attachments) {
      return [];
    }
    return metadata.attachments;
  }

  async getStats(userId: string, startDate: Date, endDate: Date) {
    // Use SQL aggregation instead of fetching all records and filtering in JS
    const stats = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('transaction.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(transaction.amount), 0)', 'total')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.isDeleted = :isDeleted', { isDeleted: false })
      .andWhere('transaction.date BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .groupBy('transaction.type')
      .getRawMany();

    let income = 0;
    let expense = 0;
    let transactionCount = 0;

    for (const row of stats) {
      const amount = parseFloat(row.total) || 0;
      transactionCount += parseInt(row.count, 10) || 0;

      if (row.type === TransactionType.INCOME) {
        income = amount;
      } else if (row.type === TransactionType.EXPENSE) {
        expense = amount;
      }
    }

    return {
      income,
      expense,
      savings: income - expense,
      transactionCount,
    };
  }

  async recordSettlement(
    id: string,
    userId: string,
    settlementDto: RecordTransactionSettlementDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);
      const transaction = await transactionRepo.findOne({
        where: { id, userId, isDeleted: false },
        relations: ['account', 'category', 'tags'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!transaction) {
        throw new NotFoundException('Transaction not found');
      }

      const oldValues = this.serializeTransaction(transaction);
      const metadata = (transaction.metadata as Record<string, unknown>) || {};
      const scope = (metadata.scope as TransactionScope) || this.deriveScope(transaction);

      transaction.metadata = {
        ...metadata,
        collaboration: this.collaborationService.appendSettlementRecord(
          metadata.collaboration,
          {
            ...settlementDto,
            recordedAt: settlementDto.recordedAt || new Date().toISOString(),
            recordedByUserId: userId,
          },
          {
            amount: Number(transaction.amount),
            scope,
            ownerUserId: transaction.userId,
            currency: transaction.currency,
          },
        ),
      };

      const saved = await transactionRepo.save(transaction);
      const serialized = this.serializeTransaction(saved);

      await this.auditService.logTransactionChange(
        userId,
        AuditAction.UPDATE,
        saved.id,
        oldValues,
        serialized,
        `Recorded settlement for transaction: ${saved.description || 'Untitled'}`,
      );

      return this.findOne(saved.id, userId);
    });
  }

  /**
   * Merge duplicate transactions
   */
  async mergeTransactions(
    userId: string,
    primaryTransactionId: string,
    duplicateTransactionIds: string[],
  ) {
    return await this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);
      const accountRepo = manager.getRepository(Account);

      // Validate primary transaction
      const primaryTransaction = await transactionRepo.findOne({
        where: { id: primaryTransactionId, userId, isDeleted: false },
      });

      if (!primaryTransaction) {
        throw new NotFoundException('Primary transaction not found');
      }

      if (primaryTransaction.isMerged) {
        throw new BadRequestException('Cannot merge into an already merged transaction');
      }

      // Validate duplicate transactions
      const duplicateTransactions = await transactionRepo.find({
        where: {
          id: In(duplicateTransactionIds),
          userId,
          isDeleted: false,
        },
      });

      if (duplicateTransactions.length !== duplicateTransactionIds.length) {
        throw new BadRequestException(
          'Some duplicate transactions not found or do not belong to user',
        );
      }

      // Check if any duplicate is already merged
      const alreadyMerged = duplicateTransactions.find((t) => t.isMerged);
      if (alreadyMerged) {
        throw new BadRequestException('Cannot merge already merged transactions');
      }

      // Mark duplicates as merged and reverse balances atomically
      const now = new Date();
      for (const duplicate of duplicateTransactions) {
        duplicate.isMerged = true;
        duplicate.mergedIntoId = primaryTransactionId;
        duplicate.mergedAt = now;

        // Reverse balance change for merged transaction atomically
        const balanceChange =
          duplicate.type === TransactionType.EXPENSE ? -duplicate.amount : duplicate.amount;
        await accountRepo.increment({ id: duplicate.accountId }, 'balance', -balanceChange);
      }

      await transactionRepo.save(duplicateTransactions);

      // Queue batch audit logs (after transaction commits)
      const auditLogs: AuditLogJob[] = duplicateTransactions.map((duplicate) => ({
        userId,
        action: AuditAction.UPDATE,
        transactionId: duplicate.id,
        oldValues: this.serializeTransaction(duplicate),
        newValues: {
          ...this.serializeTransaction(duplicate),
          isMerged: true,
          mergedIntoId: primaryTransactionId,
        },
        description: `Merged transaction into ${primaryTransaction.description || primaryTransactionId}`,
      }));

      await this.transactionJobsQueue.add(
        'batch-audit-log',
        { logs: auditLogs },
        {
          attempts: 3, // Audit logs are important, retry on failure
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      );

      // Return the primary transaction with merge info
      return {
        ...primaryTransaction,
        mergedCount: duplicateTransactionIds.length,
        mergedTransactionIds: duplicateTransactionIds,
      };
    });
  }

  /**
   * Unmerge a previously merged transaction
   */
  async unmergeTransaction(userId: string, transactionId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, userId, isDeleted: false },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (!transaction.isMerged) {
      throw new BadRequestException('Transaction is not merged');
    }

    // Check if merge was within last 30 days (safety measure)
    const daysSinceMerge = Math.floor(
      (Date.now() - transaction.mergedAt.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysSinceMerge > 30) {
      throw new BadRequestException('Cannot unmerge transaction older than 30 days');
    }

    // Restore transaction
    transaction.isMerged = false;
    transaction.mergedIntoId = undefined;
    transaction.mergedAt = undefined;

    // Restore balance
    const balanceChange =
      transaction.type === TransactionType.EXPENSE ? -transaction.amount : transaction.amount;
    await this.accountsService.updateBalance(transaction.accountId, balanceChange, userId);

    const restored = await this.transactionRepository.save(transaction);

    // Create audit log
    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Transaction',
      entityId: restored.id,
      oldValues: { isMerged: true, mergedIntoId: transaction.mergedIntoId },
      newValues: { isMerged: false, mergedIntoId: null },
      description: `Unmerged transaction: ${transaction.description || 'Untitled'}`,
    });

    return restored;
  }

  /**
   * Mark two transactions as not duplicates (add to exclusion list)
   */
  async markAsNotDuplicate(userId: string, transactionId: string, comparedWithId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, userId, isDeleted: false },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const comparedWith = await this.transactionRepository.findOne({
      where: { id: comparedWithId, userId, isDeleted: false },
    });

    if (!comparedWith) {
      throw new NotFoundException('Compared transaction not found');
    }

    // Add to exclusion list for both transactions
    if (!transaction.duplicateExclusions) {
      transaction.duplicateExclusions = [];
    }
    if (!transaction.duplicateExclusions.includes(comparedWithId)) {
      transaction.duplicateExclusions.push(comparedWithId);
    }

    if (!comparedWith.duplicateExclusions) {
      comparedWith.duplicateExclusions = [];
    }
    if (!comparedWith.duplicateExclusions.includes(transactionId)) {
      comparedWith.duplicateExclusions.push(transactionId);
    }

    await this.transactionRepository.save([transaction, comparedWith]);

    return { success: true, message: 'Transactions marked as not duplicates' };
  }

  /**
   * Get merged transactions for a primary transaction
   */
  async getMergedTransactions(userId: string, primaryTransactionId: string) {
    const mergedTransactions = await this.transactionRepository.find({
      where: {
        userId,
        mergedIntoId: primaryTransactionId,
        isDeleted: false,
      },
      relations: ['account', 'category'],
    });

    return Promise.all(
      mergedTransactions.map((transaction) => this.serializeTransactionView(transaction)),
    );
  }

  /**
   * Convert transaction to group expense
   * Returns the transaction with a flag indicating it should be converted to a group expense
   */
  async convertToGroupExpense(transactionId: string, userId: string) {
    const transaction = await this.findOne(transactionId, userId);

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    // Check if transaction is already linked to a group
    if (transaction.groupTransactionId) {
      throw new BadRequestException('Transaction is already linked to a group expense');
    }

    // Return transaction data for group expense creation
    return {
      success: true,
      message: 'Transaction ready for group expense conversion',
      transaction: {
        id: transaction.id,
        amount: transaction.amount,
        description: transaction.description,
        date: transaction.date,
        categoryId: transaction.categoryId,
      },
      redirectTo: '/groups/new',
      prefilledData: {
        description: transaction.description,
        amount: transaction.amount,
        date: transaction.date,
        linkedTransactionId: transaction.id,
      },
    };
  }

  /**
   * Convert transaction to lend/borrow
   * Returns the transaction with a flag indicating it should be converted to lend/borrow
   */
  async convertToLendBorrow(transactionId: string, userId: string) {
    const transaction = await this.findOne(transactionId, userId);

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    // Check if transaction is already linked to lend/borrow
    if (transaction.lendBorrowId) {
      throw new BadRequestException('Transaction is already linked to a lend/borrow record');
    }

    // Determine if it's lend or borrow based on transaction type
    const isLend = transaction.type === TransactionType.EXPENSE; // Expense means money going out (lending)

    // Return transaction data for lend/borrow creation
    return {
      success: true,
      message: 'Transaction ready for lend/borrow conversion',
      transaction: {
        id: transaction.id,
        amount: transaction.amount,
        description: transaction.description,
        date: transaction.date,
        type: transaction.type,
      },
      redirectTo: '/lend-borrow',
      prefilledData: {
        description: transaction.description,
        amount: transaction.amount,
        date: transaction.date,
        type: isLend ? 'lend' : 'borrow',
        linkedTransactionId: transaction.id,
      },
    };
  }

  private buildMetadataPatch(
    dto: Partial<CreateTransactionDto & UpdateTransactionDto>,
    current: Record<string, any> = {},
    amount?: number,
    ownerUserId?: string,
    transactionType?: string,
    currency?: string | null,
  ) {
    const metadataPatch = { ...(dto.metadata || {}) };
    const reservedKeys = [
      'attachments',
      'ownerUserId',
      'reviewNotes',
      'reviewRequired',
      'scope',
      'sourceId',
      'sourceType',
      'status',
      'userId',
      'paymentMode',
      'version',
    ];

    reservedKeys.forEach((key) => {
      if (key in metadataPatch) {
        delete metadataPatch[key];
      }
    });

    const nextMetadata = {
      ...current,
      ...metadataPatch,
    };

    if (dto.scope !== undefined) nextMetadata.scope = dto.scope;
    if (dto.status !== undefined) nextMetadata.status = dto.status;
    if (dto.paymentMode !== undefined) nextMetadata.paymentMode = dto.paymentMode;
    if (dto.reviewRequired !== undefined) nextMetadata.reviewRequired = dto.reviewRequired;
    if (dto.reviewNotes !== undefined) nextMetadata.reviewNotes = dto.reviewNotes;

    if (metadataPatch.collaboration !== undefined || current?.collaboration) {
      const scope = (dto.scope || current?.scope || this.mapTypeToScope(transactionType)) as
        | TransactionScope
        | undefined;

      delete nextMetadata.collaboration;

      if (scope && ownerUserId && amount !== undefined) {
        nextMetadata.collaboration = this.collaborationService.normalizeCollaboration(
          (metadataPatch.collaboration || current?.collaboration) as Record<string, any>,
          {
            amount,
            scope,
            ownerUserId,
            currency,
          },
        );
      }
    }

    return nextMetadata;
  }

  private assertVersionCompatibility(transaction: Transaction, expectedVersion?: number) {
    if (expectedVersion === undefined || expectedVersion === null) {
      return;
    }

    if (transaction.version !== expectedVersion) {
      throw new ConflictException({
        message: 'Transaction has been updated since you last loaded it.',
        code: 'TRANSACTION_VERSION_CONFLICT',
        currentVersion: transaction.version,
        expectedVersion,
      });
    }
  }

  private async loadTransactionsForSideEffects(userId: string, ids: string[]) {
    const uniqueIds = [...new Set(ids)];
    const transactions = await this.transactionRepository.find({
      where: {
        id: In(uniqueIds),
        userId,
        isDeleted: false,
      },
      relations: ['account', 'category', 'tags', 'lineItems', 'lineItems.category'],
    });

    const byId = new Map(transactions.map((transaction) => [transaction.id, transaction]));
    return uniqueIds.map((id) => {
      const transaction = byId.get(id);
      if (!transaction) {
        throw new NotFoundException(`Transaction ${id} not found after creation`);
      }
      return transaction;
    });
  }

  private async runPostCreateSideEffects(
    userId: string,
    transactions: Transaction[],
    queuePatterns: boolean = true,
  ) {
    for (const transaction of transactions) {
      await this.auditService.logTransactionChange(
        userId,
        AuditAction.CREATE,
        transaction.id,
        null,
        this.serializeTransaction(transaction),
        `Created transaction: ${transaction.description || 'Untitled'}`,
      );

      if (queuePatterns) {
        await this.transactionJobsQueue.add(
          'pattern-learning',
          { transactionId: transaction.id } as PatternLearningJob,
          {
            attempts: 1,
            removeOnComplete: true,
            removeOnFail: true,
          },
        );
      }
    }
  }

  private async serializeTransactionView(transaction: Transaction) {
    const metadata = (transaction.metadata as Record<string, unknown>) || {};
    const documentSummary = await this.getDocumentSummary(transaction);
    const scope = (metadata.scope as TransactionScope) || this.deriveScope(transaction);
    const collaboration = metadata.collaboration
      ? this.collaborationService.normalizeCollaboration(
          metadata.collaboration as Record<string, unknown>,
          {
            amount: Number(transaction.amount),
            scope,
            ownerUserId: transaction.userId,
            currency: transaction.currency,
          },
        )
      : null;
    const { AUDIT_LOG_LIMIT } = TRANSACTION_CONSTANTS;
    const activity = await this.auditLogRepository.find({
      where: { entityType: 'Transaction', entityId: transaction.id },
      order: { createdAt: 'DESC' },
      take: AUDIT_LOG_LIMIT,
    });

    return {
      ...transaction,
      direction: transaction.type,
      scope,
      status: (metadata.status as TransactionStatus) || TransactionStatus.CONFIRMED,
      paymentMode: (metadata.paymentMode as string | null) || null,
      reviewRequired:
        (metadata.reviewRequired as boolean) ??
        metadata.status === TransactionStatus.PENDING_REVIEW,
      reviewNotes: (metadata.reviewNotes as string | null) || null,
      ownerUserId: transaction.userId,
      merchantName: documentSummary?.merchantName || (metadata.merchantName as string) || null,
      documentSummary,
      collaboration,
      attachments: this.extractAttachments(metadata),
      attachmentCount: this.extractAttachments(metadata).length,
      activity: activity.map((entry) => ({
        id: entry.id,
        action: entry.action,
        actorUserId: entry.userId,
        description: entry.description,
        createdAt: entry.createdAt?.toISOString?.() || String(entry.createdAt),
        changes: {
          oldValues: entry.oldValues || null,
          newValues: entry.newValues || null,
        },
      })),
    };
  }

  private deriveScope(transaction: Transaction) {
    if (transaction.type === 'lend') return TransactionScope.LEND;
    if (transaction.type === 'borrow') return TransactionScope.BORROW;
    if (transaction.groupTransactionId) return TransactionScope.GROUP;
    if (transaction.sourceType === TransactionSourceType.SHARED_EXPENSE) {
      return TransactionScope.SHARED;
    }
    return TransactionScope.PERSONAL;
  }

  private mapTypeToScope(type?: string) {
    if (type === 'lend') return TransactionScope.LEND;
    if (type === 'borrow') return TransactionScope.BORROW;
    return undefined;
  }

  private async getDocumentSummary(
    transaction: Transaction,
  ): Promise<Record<string, unknown> | null> {
    if (!transaction.statementId) {
      return (
        ((transaction.metadata as Record<string, unknown>)?.documentSummary as Record<
          string,
          unknown
        > | null) || null
      );
    }

    const response = await this.documentProcessingResponseRepository.findOne({
      where: { requestId: transaction.statementId },
      order: { createdAt: 'DESC' },
    });

    const extractedData = response?.userEditedData || response?.extractedData;
    if (!extractedData) {
      return (
        ((transaction.metadata as Record<string, unknown>)?.documentSummary as Record<
          string,
          unknown
        > | null) || null
      );
    }

    const extracted = extractedData as Record<string, unknown>;
    return {
      merchantName: (extracted.merchantName as string) || (extracted.vendorName as string) || null,
      invoiceNumber:
        (extracted.invoiceNumber as string) || (extracted.receiptNumber as string) || null,
      documentDate: (extracted.date as string) || null,
      subtotal: (extracted.subtotal as number) || null,
      tax: (extracted.tax as number) || null,
      tip: (extracted.tip as number) || null,
      discount: (extracted.discount as number) || null,
      total: (extracted.total as number) || (extracted.amount as number) || transaction.amount,
      currency: (extracted.currency as string) || transaction.currency,
      paymentMode:
        (extracted.paymentMethod as string) ||
        ((transaction.metadata as Record<string, unknown>)?.paymentMode as string) ||
        null,
      lineItems: (extracted.items as unknown[]) || [],
      provider: response?.provider || null,
      confidence: response?.confidence || null,
      requestId: transaction.statementId,
      responseId: response?.id || null,
    };
  }

  /**
   * Optimized serialize method that uses pre-fetched audit logs and document summaries
   * to avoid N+1 queries when loading multiple transactions
   */
  private async serializeTransactionViewWithData(
    transaction: Transaction,
    activity: AuditLog[],
    documentSummary: DocumentProcessingResponse | null,
  ) {
    const metadata = (transaction.metadata as Record<string, unknown>) || {};
    const scope = (metadata.scope as TransactionScope) || this.deriveScope(transaction);

    // Build document summary from pre-fetched data
    const resolvedDocumentSummary = documentSummary
      ? this.buildDocumentSummaryFromResponse(transaction, documentSummary)
      : (metadata.documentSummary as DocumentProcessingResponse | null) || null;

    const collaboration = metadata.collaboration
      ? this.collaborationService.normalizeCollaboration(
          metadata.collaboration as Record<string, unknown>,
          {
            amount: Number(transaction.amount),
            scope,
            ownerUserId: transaction.userId,
            currency: transaction.currency,
          },
        )
      : null;

    return {
      ...transaction,
      direction: transaction.type,
      scope,
      status: (metadata.status as TransactionStatus) || TransactionStatus.CONFIRMED,
      paymentMode: (metadata.paymentMode as string | null) || null,
      reviewRequired:
        (metadata.reviewRequired as boolean) ??
        metadata.status === TransactionStatus.PENDING_REVIEW,
      reviewNotes: (metadata.reviewNotes as string | null) || null,
      ownerUserId: transaction.userId,
      merchantName:
        (resolvedDocumentSummary as Record<string, unknown>)?.merchantName ||
        (metadata.merchantName as string) ||
        null,
      documentSummary: resolvedDocumentSummary,
      collaboration,
      attachments: this.extractAttachments(metadata),
      attachmentCount: this.extractAttachments(metadata).length,
      activity: activity.map((entry) => ({
        id: entry.id,
        action: entry.action,
        actorUserId: entry.userId,
        description: entry.description,
        createdAt: entry.createdAt?.toISOString?.() || String(entry.createdAt),
        changes: {
          oldValues: entry.oldValues || null,
          newValues: entry.newValues || null,
        },
      })),
    };
  }

  /**
   * Build document summary object from pre-fetched response
   */
  private buildDocumentSummaryFromResponse(
    transaction: Transaction,
    response: DocumentProcessingResponse,
  ): Record<string, any> | null {
    const extractedData = response.userEditedData || response.extractedData;
    if (!extractedData) {
      return transaction.metadata?.documentSummary || null;
    }

    return {
      merchantName: extractedData.merchantName || extractedData.vendorName || null,
      invoiceNumber: extractedData.invoiceNumber || extractedData.receiptNumber || null,
      documentDate: extractedData.date || null,
      subtotal: extractedData.subtotal || null,
      tax: extractedData.tax || null,
      tip: extractedData.tip || null,
      discount: extractedData.discount || null,
      total: extractedData.total || extractedData.amount || transaction.amount,
      currency: extractedData.currency || transaction.currency,
      paymentMode: extractedData.paymentMethod || transaction.metadata?.paymentMode || null,
      lineItems: extractedData.items || [],
      provider: response.provider || null,
      confidence: response.confidence || null,
      requestId: transaction.statementId,
      responseId: response.id || null,
    };
  }

  /**
   * Serialize transaction for audit logging
   * Extracts relevant fields and formats relations
   */
  private serializeTransaction(transaction: Transaction): Record<string, any> {
    return {
      id: transaction.id,
      amount: transaction.amount,
      description: transaction.description,
      type: transaction.type,
      date: transaction.date,
      category: transaction.category
        ? {
            id: transaction.categoryId,
            name: transaction.category.name,
          }
        : { id: transaction.categoryId },
      account: transaction.account
        ? {
            id: transaction.accountId,
            name: transaction.account.name,
          }
        : { id: transaction.accountId },
      tags:
        transaction.tags?.map((tag) => ({
          id: tag.id,
          name: tag.name,
        })) || [],
      notes: transaction.notes,
      location: transaction.location,
      status: transaction.metadata?.status || TransactionStatus.CONFIRMED,
      scope: transaction.metadata?.scope || this.deriveScope(transaction),
      version: transaction.version,
    };
  }

  // ==================== Scheduled Maintenance ====================

  /**
   * Clean orphaned storage files
   * Runs daily at 2 AM to find and delete files that exist in storage
   * but are no longer referenced in any transaction's metadata
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async cleanupOrphanedStorageFiles(): Promise<void> {
    this.logger.log('Starting orphaned storage files cleanup...');

    try {
      // Get all storage keys currently referenced in transactions
      const referencedKeys = await this.getAllReferencedStorageKeys();

      // Get all files in the transactions storage folder
      const storedFiles = (await this.storageService.listFiles?.('transactions')) || [];

      // Find orphaned files (in storage but not in database)
      const orphanedFiles = storedFiles.filter((file) => !referencedKeys.has(file));

      if (orphanedFiles.length === 0) {
        this.logger.log('No orphaned storage files found');
        return;
      }

      this.logger.log(`Found ${orphanedFiles.length} orphaned storage files, deleting...`);

      // Delete orphaned files
      let deletedCount = 0;
      for (const file of orphanedFiles) {
        try {
          await this.storageService.deleteFile(file);
          deletedCount++;
        } catch (error) {
          this.logger.warn(
            `Failed to delete orphaned file ${file}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }

      this.logger.log(`Successfully deleted ${deletedCount} orphaned storage files`);
    } catch (error) {
      this.logger.error(
        'Failed to cleanup orphaned storage files',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  /**
   * Get all storage keys currently referenced in transaction attachments
   */
  private async getAllReferencedStorageKeys(): Promise<Set<string>> {
    const transactions = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select(['transaction.metadata'])
      .where('transaction.metadata IS NOT NULL')
      .andWhere('transaction.metadata::text LIKE :pattern', { pattern: '%attachments%' })
      .getMany();

    const keys = new Set<string>();

    for (const transaction of transactions) {
      const metadata = (transaction.metadata as Record<string, unknown>) || {};
      const attachments = (metadata.attachments as Array<Record<string, string>>) || [];

      for (const attachment of attachments) {
        if (attachment.storageKey) {
          keys.add(attachment.storageKey);
        }
      }
    }

    return keys;
  }
}
